"""Build the website's static figures and browser-ready Python charts."""

import json
import shutil
from datetime import datetime
from importlib.metadata import distribution
from pathlib import Path

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import plotly.graph_objects as go
from bokeh.embed import json_item
from bokeh.models import ColumnDataSource, HoverTool, NumeralTickFormatter
from bokeh.plotting import figure


SITE = Path(__file__).resolve().parents[1] / "site"
FIGURES = SITE / "figures"
GREEN = "#28594d"
RUST = "#9a432f"
GRAY = "#818c7d"
GOLD = "#8a661e"
PAPER = "#fffef9"
INK = "#202820"
GRID = "#dce1d7"
LATEST = 9
VIRGINIA = "51"


def read(name):
    return json.loads((SITE / "data" / f"{name}.json").read_text(encoding="utf-8"))


def write(name, data):
    (FIGURES / name).write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n",
                                encoding="utf-8", newline="\n")


def save_story(fig, name):
    fig.savefig(FIGURES / f"{name}.png", dpi=170)
    fig.set_size_inches(4.2, fig.get_figheight() + .24)
    fig.savefig(FIGURES / f"{name}-narrow.png", dpi=170)
    plt.close(fig)


def article_chart(name, rows, top, percent_label, *, bars=False, labels=False):
    fig, ax = plt.subplots(figsize=(8.3, 1.1 + .39 * len(rows)), layout="constrained")
    fig.patch.set_facecolor(PAPER)
    ax.set_facecolor(PAPER)
    ax.set_axisbelow(True)
    ax.xaxis.grid(color=GRID)
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.spines["bottom"].set_color("#a7ada0")
    ax.tick_params(axis="both", length=0, color=INK, labelcolor=INK)
    for i, (label, value, low, high, color) in enumerate(rows):
        if bars:
            ax.barh(i, value, color=color, height=.34)
        else:
            ax.scatter(value, i, color=color, s=38, zorder=4, edgecolor=PAPER)
        ax.hlines(i, low, high, color=INK, linewidth=1.25, zorder=3)
        if labels:
            ax.annotate(f"{value:.1f}%", (high, i), xytext=(6, 0), textcoords="offset points",
                        va="center", color=INK, fontsize=10, fontweight="bold")
    ax.set(yticks=range(len(rows)), yticklabels=[row[0] for row in rows], xlim=(0, top), xlabel=percent_label)
    ax.xaxis.set_major_formatter(lambda x, _: f"{x:g}%")
    ax.invert_yaxis()
    save_story(fig, name)


def story_figures(hardship, labor):
    def row(record, label, color):
        return label, record["pct"], record["ci90_lower"], record["ci90_upper"], color

    overview = {entry["state_fips"]: entry for entry in hardship if entry["cycle"] == LATEST}
    article_chart("story-hardship",
                  [row(overview[code], overview[code]["state_name"], color)
                   for code, color in [("US", GREEN), (VIRGINIA, RUST)]],
                  55, "Adults having trouble paying (%)", bars=True, labels=True)
    work_rows = {entry["group"]: entry for entry in read("work_income")
                 if entry["cycle"] == LATEST and entry["state_fips"] == "US"}
    article_chart("story-work", [
        row(work_rows[f"{work} / {band}"], f"{band} · {label}", color)
        for band in ("Under $50k", "$50k-$99,999", "$100k+")
        for work, label, color in [("Worked in last 7 days", "Worked", GREEN),
                                   ("Did not work in last 7 days", "No work", GRAY)]
    ], 65, "Adults having trouble paying (%)")
    social_rows = [entry for entry in read("social_by_hardship")
                   if entry["cycle"] == LATEST and entry["state_fips"] == "US"]
    article_chart("story-social", [
        row(next(entry for entry in social_rows if entry["outcome"] == metric and entry["group"] == group),
            f"{label} · {short}", color)
        for metric, label in [("lonely", "Loneliness"), ("frequent_anxiety", "Anxiety")]
        for group, short, color in [("Somewhat/very difficult", "Trouble paying", RUST),
                                    ("Not at all/a little difficult", "Little or none", GREEN)]
    ], 34, "Adults reporting this experience (%)")
    fig, ax = plt.subplots(figsize=(8.3, 2.55), layout="constrained")
    fig.patch.set_facecolor(PAPER)
    ax.set_facecolor(PAPER)
    places = [{item["state_fips"]: item for item in labor}[code] for code in (VIRGINIA, "22", "24")]
    for i, place in enumerate(places):
        old, new = place["rate_2019_pct"], place["rate_2024_pct"]
        ax.hlines(i, min(old, new), max(old, new), color="#5c6559", linewidth=1.5)
        ax.scatter(old, i, color=GREEN, s=46, label="2019" if i == 0 else None, zorder=3)
        ax.scatter(new, i, color=RUST, marker="s", s=35, label="2024" if i == 0 else None, zorder=4)
    ax.set(yticks=range(len(places)), yticklabels=[place["state_name"] for place in places], xlim=(0, 5.5),
           xlabel="Full-year unemployment rate (%)")
    ax.xaxis.set_major_formatter(lambda x, _: f"{x:g}%")
    ax.invert_yaxis()
    ax.set_axisbelow(True)
    ax.xaxis.grid(color=GRID)
    ax.spines[["top", "right", "left"]].set_visible(False)
    ax.tick_params(length=0)
    ax.legend(loc="upper left", frameon=False, ncol=2)
    save_story(fig, "story-labor")


def plotly_options(hardship, labor):
    def spec(data=(), **layout):
        chart = go.Figure(data=data)
        chart.update_layout(template=None, paper_bgcolor=PAPER, plot_bgcolor=PAPER, font_color=INK,
                            showlegend=False, margin=dict(l=44, r=16, t=14, b=45), **layout)
        return chart.to_plotly_json()

    history = {}
    for code in sorted({item["state_fips"] for item in hardship}):
        series = []
        for selected in dict.fromkeys((code, "US")):
            rows = sorted((item for item in hardship if item["state_fips"] == selected),
                          key=lambda item: item["cycle"])
            for group in (rows[:7], rows[7:]):
                series.append(go.Scatter(x=[item["cycle"] for item in group], y=[item["pct"] for item in group],
                                         mode="lines+markers", name=group[0]["state_name"],
                                         line_color=GREEN if selected == "US" else RUST,
                                         hovertemplate="Round %{x} · %{y:.1f}%<extra>%{fullData.name}</extra>"))
        history[code] = spec(series, height=265, xaxis=dict(title="2024 survey round", dtick=1, range=[.7, 9.3]),
                             yaxis=dict(title="Adults having trouble paying (%)", ticksuffix="%", range=[0, 60], gridcolor=GRID),
                             shapes=[dict(type="line", x0=7.5, x1=7.5, y0=0, y1=1, yref="paper",
                                          line=dict(color=GRAY, dash="dot"))])
    fields = [
        ("rate_2019_pct", GREEN, "2019 full year", "circle"),
        ("rate_2024_pct", RUST, "2024 full year", "square"),
        ("rate_2020_annual_pct", GRAY, "2020 full year", "circle"),
        ("peak_2020_monthly_sa_pct", GOLD, "Highest month of 2020", "circle"),
    ]
    by_code = {row["state_fips"]: row for row in labor}
    benchmarks = {}
    for code in [*sorted(by_code), "US"]:
        rows = [by_code[code]] if code != "US" else [by_code[key] for key in (VIRGINIA, "22", "24")]
        series = [go.Scatter(x=[row["rate_2019_pct"], row["rate_2024_pct"]], y=[row["state_name"]]*2,
                             mode="lines", line=dict(color=GRAY), hoverinfo="skip") for row in rows]
        series.extend(go.Scatter(x=[row[key] for row in rows], y=[row["state_name"] for row in rows],
                                 mode="markers", name=label, marker=dict(color=color, symbol=mark, size=10),
                                 hovertemplate="%{x:.1f}%<extra>%{fullData.name}</extra>")
                      for key, color, label, mark in fields)
        benchmarks[code] = spec(series, height=65 + len(rows)*44,
                                xaxis=dict(title="Unemployment rate (%)", ticksuffix="%", rangemode="tozero", gridcolor=GRID),
                                yaxis=dict(autorange="reversed", automargin=True))
    write("plotly.json", {"history": history, "benchmarks": benchmarks, "group": spec()})


def monthly_bokeh(monthly):
    by_code = {}
    for row in monthly:
        if row["seasonal"] == "S":
            by_code.setdefault(row["state_fips"], []).append(row)
    specs = {}
    for code in [*sorted(by_code), "US"]:
        keys = [code] if code != "US" else [VIRGINIA, "22", "24"]
        chart = figure(x_axis_type="datetime", height=265, sizing_mode="stretch_width",
                       toolbar_location="above", tools="xpan,xwheel_zoom,reset", active_scroll=None, x_axis_label="Month, 2019–2024",
                       y_axis_label="Unemployment rate (%)", background_fill_color=PAPER,
                       border_fill_color=PAPER, outline_line_color=None, y_range=(0, max(
                           row["unemployment_rate_pct"] for key in keys for row in by_code[key]) * 1.12))
        chart.yaxis.formatter = NumeralTickFormatter(format="0")
        chart.grid.grid_line_color = GRID
        for key, color in zip(keys, (GREEN, RUST, GOLD)):
            rows = sorted(by_code[key], key=lambda row: row["date"])
            source = ColumnDataSource(data=dict(
                date=[datetime.fromisoformat(row["date"]) for row in rows],
                rate=[row["unemployment_rate_pct"] for row in rows],
                state=[row["state_name"] for row in rows]))
            line = chart.line("date", "rate", source=source, line_width=2, line_color=color)
            chart.add_tools(HoverTool(renderers=[line], tooltips=[("Place", "@state"), ("Month", "@date{%b %Y}"),
                                                                  ("Unemployment", "@rate{0.0}%")],
                                      formatters={"@date": "datetime"}, mode="vline"))
        specs[code] = json_item(chart)
    write("monthly-bokeh.json", specs)


def vendor(package, runtime, target):
    dist = distribution(package)
    shutil.copyfile(dist.locate_file(runtime), SITE / "vendor" / target)
    license_path = next(path for path in dist.files if str(path).endswith(".dist-info/licenses/LICENSE.txt"))
    shutil.copyfile(dist.locate_file(license_path), SITE / "vendor" / f"LICENSE-{package}.txt")


def main():
    FIGURES.mkdir(exist_ok=True)
    hardship, labor = read("hardship_overview"), read("labor_market")
    story_figures(hardship, labor)
    plotly_options(hardship, labor)
    monthly_bokeh(read("monthly_unemployment"))
    vendor("plotly", "plotly/package_data/plotly.min.js", "plotly.min.js")
    vendor("bokeh", "bokeh/server/static/js/bokeh.min.js", "bokeh.min.js")


if __name__ == "__main__":
    main()
