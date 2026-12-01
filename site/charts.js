const d3 = window.d3;
export const colors = { green: "#28594d", rust: "#9a432f", gray: "#818c7d", gold: "#8a661e" };
export const percent = value => Number.isFinite(value) ? value.toFixed(1) + "%" : "—";
export const integer = value => Number.isFinite(value) ? Math.round(value).toLocaleString("en-US") : "—";
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function canvas(node, width, height, title, onSelect) {
  const svg = d3.select(node).selectAll("svg").data([null]).join("svg")
    .attr("width", width).attr("height", height).attr("viewBox", [0, 0, width, height])
    .attr("data-library", "d3").attr("role", onSelect ? "group" : "img").attr("aria-label", title);
  svg.selectAll("*").remove();
  return svg;
}

function activate(selection, onSelect, description) {
  selection.append("title").text(description);
  if (!onSelect) return;
  selection.attr("class", "interactive-mark").attr("tabindex", 0).attr("role", "button")
    .attr("aria-label", description)
    .on("focus", (_, row) => onSelect(row))
    .on("click", (_, row) => onSelect(row))
    .on("keydown", (event, row) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(row);
      }
    });
}

export function responsive(node, draw) {
  let last = 0;
  const paint = () => {
    const width = Math.floor(node.clientWidth);
    if (width && width !== last) {
      last = width;
      draw(width);
    }
  };
  const observer = new ResizeObserver(paint);
  observer.observe(node);
  paint();
  return () => observer.disconnect();
}

function axes(svg, x, height, width, left, label, format) {
  const ticks = width < 450 ? 4 : 7;
  svg.append("g").attr("class", "grid").attr("transform", "translate(0," + (height - 49) + ")")
    .call(d3.axisBottom(x).ticks(ticks).tickSize(-(height - 60)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", "translate(0," + (height - 49) + ")")
    .call(d3.axisBottom(x).ticks(ticks).tickFormat(format).tickSizeOuter(0));
  svg.append("text").attr("class", "measure-label").attr("x", (left + width) / 2)
    .attr("y", height - 6).attr("text-anchor", "middle").text(label);
}

export function horizontal(node, width, rows, settings) {
  const { title, label, onSelect, count = false, bar = false, reference, domain } = settings;
  const left = Math.min(width * .47, settings.left ?? 181);
  const right = 15;
  const rowHeight = 32;
  const height = rows.length * rowHeight + 61;
  const svg = canvas(node, width, height, title, onSelect);
  const value = row => count ? row.weighted_adults : row.pct;
  const format = count ? number => compact.format(number) : number => number + "%";
  const y = d3.scalePoint().domain(rows.map(row => row.key)).range([11 + rowHeight / 2, height - 50 - rowHeight / 2]);
  const shown = rows.filter(row => Number.isFinite(value(row)));
  const maximum = d3.max(shown, row => Math.max(value(row), count ? 0 : row.ci90_upper ?? 0)) ?? 0;
  const x = d3.scaleLinear().domain([0, domain ?? Math.max(count ? 1 : 10, maximum, reference ?? 0) * 1.12])
    .nice().range([left, width - right]);
  axes(svg, x, height, width, left, label, format);
  if (Number.isFinite(reference)) {
    svg.append("line").attr("class", "reference").attr("x1", x(reference)).attr("x2", x(reference))
      .attr("y1", 8).attr("y2", height - 49);
  }
  const marks = svg.selectAll("g.row-mark").data(rows, row => row.key).join("g")
    .attr("transform", row => "translate(0," + y(row.key) + ")");
  marks.append("rect").attr("x", 0).attr("y", -rowHeight / 2)
    .attr("width", width).attr("height", rowHeight).attr("fill", "transparent");
  marks.append("text").attr("class", "chart-label")
    .attr("x", left - 7).attr("y", 4)
    .attr("text-anchor", "end").text(row => row.label);
  const valid = marks.filter(row => Number.isFinite(value(row)));
  if (bar) {
    valid.append("rect").attr("class", "focus-target").attr("x", x(0)).attr("y", -7)
      .attr("height", 14).attr("width", row => Math.max(1, x(value(row)) - x(0)))
      .attr("fill", row => row.color ?? colors.green);
  }
  valid.filter(row => !count && Number.isFinite(row.ci90_lower)).append("line")
    .attr("x1", row => x(row.ci90_lower)).attr("x2", row => x(row.ci90_upper))
    .attr("y1", 0).attr("y2", 0).attr("stroke", "#242b25").attr("stroke-width", 2);
  if (!bar) {
    valid.append("circle").attr("class", "focus-target").attr("cx", row => x(value(row))).attr("r", 5.4)
      .attr("fill", row => row.color ?? colors.green).attr("stroke", "#fffef9");
  }
  marks.filter(row => !Number.isFinite(value(row))).append("text").attr("class", "measure-label focus-target")
    .attr("x", left + 5).attr("y", 4).text(row => row.suppressed ? "Suppressed" : "Unavailable");
  activate(marks, onSelect, row => row.label + ", " +
    (row.suppressed ? "suppressed, " + row.suppression_reason : count ? integer(value(row)) + " adults" : percent(value(row))));
}

export function scatter(node, width, rows, settings) {
  const height = 312, left = 49, right = width - 16, bottom = height - 48;
  const svg = canvas(node, width, height, settings.title, settings.onSelect);
  const data = rows.filter(row => !row.suppressed && Number.isFinite(row.pct));
  const x = d3.scaleLinear().domain([0, d3.max(data, row => row.laus_aligned_unemployment_rate_pct) * 1.06])
    .nice().range([left, right]);
  const y = d3.scaleLinear().domain([0, d3.max(data, row => row.pct) * 1.07]).nice().range([bottom, 26]);
  svg.append("g").attr("class", "grid").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickSize(-(right - left)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickFormat(number => number + "%"));
  svg.append("g").attr("class", "axis").attr("transform", "translate(0," + bottom + ")")
    .call(d3.axisBottom(x).ticks(6).tickFormat(number => number + "%"));
  svg.append("text").attr("class", "measure-label").attr("x", left).attr("y", 14).text("Adults reporting hardship (%)");
  svg.append("text").attr("class", "measure-label").attr("x", (left + right) / 2).attr("y", height - 7)
    .attr("text-anchor", "middle").text("Aligned unemployment rate (%)");
  const dots = svg.selectAll("g.state-mark").data(data, row => row.state_fips).join("g")
    .attr("transform", row => "translate(" + x(row.laus_aligned_unemployment_rate_pct) + "," + y(row.pct) + ")");
  dots.append("circle").attr("r", 12).attr("fill", "transparent");
  dots.append("circle").attr("class", "focus-target").attr("r", row => row.state_fips === settings.state ? 7 : 4.1)
    .attr("fill", row => row.state_fips === settings.state ? colors.rust : colors.green)
    .attr("stroke", "#fffef9").attr("opacity", row => row.state_fips === settings.state ? 1 : .77);
  dots.filter(row => row.state_fips === settings.state).raise();
  activate(dots, settings.onSelect, row => row.state_name + ", hardship " + percent(row.pct) +
    ", unemployment " + percent(row.laus_aligned_unemployment_rate_pct));
}
