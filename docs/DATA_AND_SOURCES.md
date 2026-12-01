# Data and source notes

## Selected sources

- **Census HPS:** [2024 public-use files](https://www.census.gov/programs-surveys/household-pulse-survey/data/datasets.2024.html), Cycles 1–9. The original ZIPs include respondent data, dictionaries, and replicate weights. The notebook calculates percentages of adults using PWEIGHT and 80 person replicate weights, with 90% sampling intervals.
- **BLS LAUS:** [official bulk directory](https://download.bls.gov/pub/time.series/la/) and [file documentation](https://download.bls.gov/pub/time.series/la/la.txt). We retain statewide measures 03–06 for the 50 states and D.C., 2019–2024. Rates are percentages; counts are people, not thousands.
- **CDC BRFSS:** [official annual files](https://www.cdc.gov/brfss/annual_data/annual_data.htm). Evaluated as a candidate; not part of the core Step 0 notebook.

The Phase 1 report includes the full candidate evaluation and policy references. Original-source documentation is under `docs/source_documentation/`. Government materials remain attributable to their original publishers; no agency endorsement is implied. The BLS [copyright policy](https://www.bls.gov/bls/linksite.htm) and Census [DS027 policy](https://www2.census.gov/foia/ds_policies/ds027.pdf) support the factual public-display use documented in the report. This repository does not apply a new license to agency materials.

## Analytical units and join

HPS records represent individual adult responses within a collection cycle. The project aggregates those responses before attaching state-level BLS context. The main join yields 459 state-cycle rows with zero unmatched keys.

| Inputs | Key and grain |
|---|---|
| HPS responses and person replicate weights | `SCRAM` within each cycle, one-to-one. The nine cycles are stacked. HPS aggregates are identified by `state_fips`, `cycle`, `dimension`, and `group`. |
| LAUS observations and series dictionary | `series_id`, many-to-one. The two-digit FIPS is derived from the BLS area code and used to look up the state name. The wide LAUS table uses `state_fips`, `year`, `period`, and `seasonal`. |
| Statewide HPS aggregates and aligned LAUS | `state_fips` and `cycle`, one-to-one. HPS uses the two-digit form of `EST_ST`. Both input tables contain 50 states and D.C. across nine cycles. |
| HPS state subgroups and aligned LAUS | `state_fips` and `cycle`, many-to-one. Each subgroup receives the same state-level unemployment context. The directly weighted U.S. HPS estimates stay in their own rows. |
| Published annual LAUS benchmarks and 2020 monthly peaks | `state_fips`, one-to-one after both are reduced to one record per jurisdiction. |

Collection cycles can span two months. The [cycle-to-month bridge](../data/processed/period_month_bridge.csv) records the share of collection days in each month. The notebook weights the unadjusted monthly counts by these shares, then divides aligned unemployment by the aligned labor force. It uses the same month weights in 2019 for the baseline comparison and also checks alignment using the cycle's midpoint month. The result is approximate period context. The timeline uses seasonally adjusted monthly values, and the annual benchmarks use the published unadjusted `M13` records.

## Public dashboard inputs

The notebook's export cell writes nine view JSONs and a field dictionary to `results/site_data/`, including within the briefing ZIP as `site_data/`. The verified copies are in the repository under [`site/data/`](../site/data/).

| File | Grain |
|---|---|
| `hardship_overview.json` | Jurisdiction or U.S. × cycle |
| `work_income.json` | Jurisdiction or U.S. × cycle × work/income group |
| `social_by_hardship.json` | Jurisdiction or U.S. × cycle × hardship group × outcome |
| `age_social.json` | Jurisdiction or U.S. × cycle × age group × outcome |
| `unemployment_hardship_scatter.json` | Jurisdiction × cycle |
| `labor_market.json` | Jurisdiction |
| `monthly_unemployment.json` | Jurisdiction × month × adjustment status |
| `cycles.json` | HPS cycle, with dates and the Cycle 8 marker |
| `missingness.json` | HPS cycle × survey variable, national |

Geography codes are strings. `US` is the national estimate. Suppressed values use JSON `null` with a reason, and affected-adult totals are weighted point estimates. The field dictionary supplies units, labels, and evidence categories. [Field dictionary](../site/data/site_data_dictionary.json)

## Missingness, reliability, and privacy

Invalid single-choice responses are removed from the relevant denominator, not replaced with zero. Percentages are on a 0–100 scale; standard errors are in percentage points. Estimates below valid n=100 or Kish effective n=30 are hidden. This is a project rule, not official CDC certification. The aggregate group dimensions overlap and cannot be summed into independent population totals.

No raw respondent rows, respondent IDs, birth years, exact interview dates, or private 20-case comparison are committed. The notebook uses same-survey IDs internally to align weights, then exports aggregates. Its detailed row-comparison file is private and excluded from the briefing export. The committed 20-case summary reports case numbers and pass/fail information only.

## Files and dates

`audit/step0/input_manifest.json` identifies the selected core source snapshot. `audit/step0/input_provenance.csv` records the inputs checked by the executed notebook. The broader Phase 1 manifest is under `scripts/phase1/`. These manifests preserve source dates and successful original URLs, including the official BLS download host that served the audited snapshot.

The core scope ends in 2024. The earlier Phase 1 audit retains evidence about 2025 LAUS missing October and incomplete annual figures; those observations do not enter the main Step 0 outputs. HPS's redesigned successor is also excluded from the core. Historical HPS and BRFSS audit metadata are documentation of candidate inspection, not extra pooled observations in the notebook.
