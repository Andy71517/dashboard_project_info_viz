"""Prepare public, view-specific files from the verified HPS and LAUS tables."""

import json

import numpy as np
import pandas as pd


PHASE42_LABEL = "Documented Phase 4.2 contact-frame change; effects on estimates uncertain."
PHASE42_NOTE = (
    PHASE42_LABEL + " Census added prepaid wireless numbers to the Cycle 8 contact frame "
    "and warned that response rates and sample composition may change. Item missingness fell, "
    "and the cause and size of the contribution from the frame change are unknown. "
    "Cycle shifts do not measure changes in service demand."
)
INTERVAL_NOTE = (
    "The 90% intervals describe sampling uncertainty under the replicate-weight method. "
    "They do not account for systematic nonresponse, coverage or measurement bias."
)
AGE_NOTE = (
    "National age patterns do not establish the same pattern in a given state. "
    "A suppressed state-age estimate tells us too little to assess need. "
    "Check patterns across selections before highlighting an apparent difference."
)
EVIDENCE_LEVELS = {
    "benchmark": "Direct descriptive comparison",
    "exploratory": "Exploratory context",
    "survey": "Descriptive, subject to survey limits",
    "state_age": "Caution: small samples in state-age comparisons",
}
GEO = ["state_fips", "state_name", "geography"]


def chart_evidence_level(filename):
    chart = int(filename.split("_", 1)[0])
    levels = {
        "benchmark": {2, 6, 8, 19},
        "exploratory": {5, 10, 11, 14, 22},
        "state_age": {7, 23},
    }
    return next((level for level, charts in levels.items() if chart in charts), "survey")


def export_site_data(hps, joined, monthly, benchmarks, missingness, periods, output,
                     valid_min=100, effective_min=30):
    """Write only aggregate data and return a byte count for each exported file."""
    names = benchmarks.set_index("state_fips").state_name.to_dict()
    names["US"] = "United States"

    def geography(frame):
        frame = frame.copy()
        frame["state_fips"] = frame.state_fips.astype(str).str.zfill(2)
        frame["state_name"] = frame.state_fips.map(names)
        assert frame.state_name.notna().all(), "Missing geography name"
        frame["geography"] = np.where(frame.state_fips.eq("US"), "national", "state")
        return frame

    def outcomes(frame, metric, *, group=False, count=False, extras=()):
        fields = ["pct", "ci90_lower", "ci90_upper", "valid_n", "effective_n",
                  "missing_n", "suppressed"]
        columns = {f"{metric}_{field}": field for field in fields}
        if count:
            columns[f"{metric}_weighted_numerator"] = "weighted_adults"
        result = geography(frame)[GEO + ["cycle"] + (["group"] if group else [])
                                  + list(extras) + list(columns)].rename(columns=columns)
        if group:
            result["outcome"] = metric
        estimates = ["pct", "ci90_lower", "ci90_upper"]
        if count:
            estimates.append("weighted_adults")
        suppressed = result.suppressed.astype(bool)
        assert result.loc[suppressed, estimates].isna().all().all(), (
            f"A suppressed {metric} estimate must be null, including a zero estimate")
        assert result.loc[~suppressed, estimates].notna().all().all(), (
            f"A reported {metric} estimate is missing")
        low_valid = result.valid_n.lt(valid_min)
        low_effective = result.effective_n.lt(effective_min)
        assert suppressed[low_valid | low_effective].all(), "A small sample was reported"
        result["suppression_reason"] = np.select(
            [~suppressed, low_valid & low_effective, low_valid, low_effective],
            [None, f"valid n below {valid_min} and effective n below {effective_min}",
             f"valid n below {valid_min}", f"effective n below {effective_min}"],
            default="replicate-weight uncertainty unavailable",
        )
        return result

    def grouped(dimension, metrics):
        subset = hps.loc[hps.dimension.eq(dimension)]
        return pd.concat([outcomes(subset, metric, group=True) for metric in metrics],
                         ignore_index=True)

    hardship = outcomes(hps.loc[hps.dimension.eq("all")], "hardship", count=True)
    work_income = grouped("work_income", ("hardship",))
    social = grouped("hardship", ("lonely", "frequent_anxiety"))
    age = grouped("age", ("lonely", "lack_support"))
    labor = geography(benchmarks)[GEO + [
        "rate_2019_pct", "rate_2020_annual_pct", "rate_2024_pct", "change_2019_2024_pp",
        "published_rate_at_or_below_2019", "exact_published_tie", "rounding_band",
        "employment_2019_persons", "employment_2024_persons", "employment_change_persons",
        "employment_change_pct", "rate_down_but_employment_down",
        "labor_force_2019_persons", "labor_force_2024_persons", "labor_force_change_persons",
        "labor_force_change_pct", "rate_down_but_labor_force_down",
        "peak_2020_monthly_sa_pct", "peak_2020_months",
    ]]
    timeline = geography(monthly)[GEO + ["date", "seasonal", "unemployment_rate_pct"]]
    timeline["date"] = pd.to_datetime(timeline["date"]).dt.strftime("%Y-%m-%d")
    scatter = outcomes(joined, "hardship", extras=(
        "laus_aligned_unemployment_rate_pct", "laus_midpoint_unemployment_rate_pct"))
    cycles = pd.DataFrame([
        {"cycle": cycle, "start_date": start, "end_date": end,
         "contact_frame_change": cycle == 8, "annotation": PHASE42_LABEL if cycle == 8 else None}
        for cycle, (start, end) in sorted(periods.items())
    ])
    missing = missingness[["cycle", "variable", "raw_rows", "invalid_n", "invalid_pct"]]

    assert len(labor) == 51 and labor.published_rate_at_or_below_2019.sum() == 21
    va_labor = labor.loc[labor.state_fips.eq("51")].iloc[0]
    assert (va_labor.rate_2019_pct, va_labor.rate_2024_pct) == (2.8, 2.9)
    assert not va_labor.published_rate_at_or_below_2019
    assert va_labor.rounding_band == "Within +/-0.1 pp"
    va_work = work_income.loc[
        work_income.state_fips.eq("51") & work_income.cycle.eq(9)
        & work_income.group.str.startswith("Worked") & work_income.group.str.contains("Under", regex=False)
    ]
    assert len(va_work) == 1
    va_work = va_work.iloc[0]
    assert va_work.suppressed and va_work.valid_n == 98 and round(va_work.effective_n, 1) == 49.2
    assert va_work.suppression_reason == "valid n below 100" and pd.isna(va_work.pct)
    assert len(hardship) == 468 and len(scatter) == 459 and len(timeline) == 7344
    assert len(work_income) == 468 * 6 and len(social) == 468 * 4 and len(age) == 468 * 6

    views = {
        "hardship_overview": hardship,
        "work_income": work_income,
        "social_by_hardship": social,
        "age_social": age,
        "labor_market": labor,
        "monthly_unemployment": timeline,
        "unemployment_hardship_scatter": scatter,
        "cycles": cycles,
        "missingness": missing,
    }
    field_docs = {
        "state_fips": "Two-digit state or DC FIPS identifier stored as text. US identifies the national estimate.",
        "state_name": "Name of the state, DC or United States.",
        "geography": "National estimate or one state or DC jurisdiction.",
        "cycle": "2024 Household Pulse Survey collection cycle, 1 through 9.",
        "group": "HPS analysis subgroup. Work means paid or profit work in the last 7 days. Income is 2023 household income.",
        "outcome": "HPS measure identifier. See the outcomes definitions.",
        "pct": "Weighted percent (0–100) of adults with a valid answer to this outcome within the group.",
        "ci90_lower": "Lower end of the marginal 90% interval for pct, in percent units.",
        "ci90_upper": "Upper end of the marginal 90% interval for pct, in percent units.",
        "valid_n": "Number of survey records with a valid answer to this outcome.",
        "effective_n": "Kish effective sample size among valid answers, reflecting concentration of person weights.",
        "missing_n": "Number of group records with no valid answer to this outcome.",
        "suppressed": "True when the estimate cannot be reported under the project rule.",
        "suppression_reason": "Reason an estimate is suppressed. Null when the estimate is available.",
        "weighted_adults": "Weighted point estimate of adults who reported hardship. No count interval is available.",
        "rate_2019_pct": "Published 2019 annual unemployment rate (%, not seasonally adjusted).",
        "rate_2020_annual_pct": "Published 2020 annual unemployment rate (%, not seasonally adjusted).",
        "rate_2024_pct": "Published 2024 annual unemployment rate (%, not seasonally adjusted).",
        "change_2019_2024_pp": "Published 2024 minus 2019 annual unemployment rate, in percentage points.",
        "published_rate_at_or_below_2019": "True when the published 2024 rate is at or below 2019 using integer tenths.",
        "exact_published_tie": "True when the two published annual rates are identical.",
        "rounding_band": "Descriptive category relative to ±0.1 percentage points. Separate from the strict benchmark.",
        "employment_2019_persons": "2019 annual average employed residents, in people.",
        "employment_2024_persons": "2024 annual average employed residents, in people.",
        "employment_change_persons": "2024 minus 2019 annual average employment, in people.",
        "employment_change_pct": "Employment change as a percent of 2019 annual average employment.",
        "rate_down_but_employment_down": "True when the published rate fell and annual average employment fell.",
        "labor_force_2019_persons": "2019 annual average labor force (employed plus unemployed residents), in people.",
        "labor_force_2024_persons": "2024 annual average labor force, in people.",
        "labor_force_change_persons": "2024 minus 2019 annual average labor force, in people.",
        "labor_force_change_pct": "Labor-force change as a percent of 2019 annual average labor force.",
        "rate_down_but_labor_force_down": "True when the published rate fell and the annual average labor force fell.",
        "peak_2020_monthly_sa_pct": "Highest 2020 monthly unemployment rate (%, seasonally adjusted).",
        "peak_2020_months": "All 2020 months tied at the seasonally adjusted peak.",
        "date": "Month of the LAUS observation, represented by the first day.",
        "seasonal": "S for seasonally adjusted and U for unadjusted monthly series.",
        "unemployment_rate_pct": "Monthly unemployed share of the labor force, in percent.",
        "laus_aligned_unemployment_rate_pct": "Unemployment rate (%) from unadjusted monthly counts weighted by overlap with the HPS cycle.",
        "laus_midpoint_unemployment_rate_pct": "Published unadjusted unemployment rate (%) for the cycle midpoint month.",
        "start_date": "First day of an HPS collection cycle, inclusive.",
        "end_date": "Last day of an HPS collection cycle, inclusive.",
        "contact_frame_change": "True for Cycle 8, when Phase 4.2 began.",
        "annotation": "Text for the documented Cycle 8 contact-frame change.",
        "variable": "Census variable code. See the variables definitions.",
        "raw_rows": "Number of U.S. survey records in the cycle before outcome exclusions.",
        "invalid_n": "Number of cycle records with a blank, missing or invalid answer to the variable.",
        "invalid_pct": "Unweighted percent of all cycle records with a blank, missing or invalid answer.",
        "evidence_level": "Interpretive label used in the chart captions. See evidence_levels.",
    }
    dictionary = {
        "population": "Adults in the 2024 Census Household Pulse Survey for HPS estimates. For LAUS, the civilian noninstitutional population age 16 and older is the basis of labor force measures.",
        "suppression": {"valid_n_min": valid_min, "effective_n_min": effective_min},
        "cycle8_note": PHASE42_NOTE,
        "interval_note": INTERVAL_NOTE,
        "evidence_levels": EVIDENCE_LEVELS,
        "outcomes": {
            "hardship": "Paying usual household expenses in the last 7 days was somewhat or very difficult.",
            "lonely": "Usually or always felt lonely.",
            "frequent_anxiety": "Felt nervous, anxious or on edge more than half the days or nearly every day in the last 2 weeks.",
            "lack_support": "Sometimes, rarely or never received the social and emotional support needed.",
        },
        "variables": {"EXPNS_DIF": "Expense difficulty", "SOCIAL2": "Loneliness",
                      "SOCIAL1": "Social and emotional support", "ANXIOUS": "Anxiety symptoms",
                      "ANYWORK": "Worked in last 7 days", "INCOME": "2023 household income"},
        "fields": field_docs,
        "files": {f"{name}.json": list(rows.columns) for name, rows in views.items()},
    }
    assert set().union(*(set(rows.columns) for rows in views.values())) <= field_docs.keys()
    output.mkdir(parents=True, exist_ok=True)
    files = {}
    for name, rows in views.items():
        path = output / f"{name}.json"
        path.write_text(rows.to_json(orient="records", force_ascii=False, double_precision=10) + "\n",
                        encoding="utf-8", newline="\n")
        files[path.name] = path.stat().st_size
    path = output / "site_data_dictionary.json"
    path.write_text(json.dumps(dictionary, ensure_ascii=False, indent=2) + "\n",
                    encoding="utf-8", newline="\n")
    files[path.name] = path.stat().st_size
    return files
