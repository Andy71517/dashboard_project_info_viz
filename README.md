# Beyond the Rebound

Information Visualization, Group 6 · Anirudh Reddy Alledula, Shane Malamut, and Yuxing Zhou

What does labor-market recovery tell us about daily life, and what does it leave out? This project uses the **2024 Census Household Pulse Survey (HPS), Cycles 1–9**, and **2019–2024 BLS Local Area Unemployment Statistics (LAUS)** to look at state labor markets, difficulty paying household expenses, and self-reported social well-being. The comparisons are descriptive. [Data sources and methods](docs/DATA_AND_SOURCES.md)

## Project status

| Stage | Work and evidence |
|---|---|
| Part 1 · Source research | Evaluated HPS, LAUS, and a potential third source, CDC BRFSS. The core analysis uses HPS and LAUS. [Research reports](reports/phase1/) · [Source audit](audit/phase1/) |
| Part 2 · Analysis and requirements | Cleaned and joined the data, prepared exploratory charts, recorded the Maya and Jordan stakeholder rounds, and used a labeled AI simulation of Elena to challenge the analysis. [Round 1 closeout](personas/round1_completion.md) · [Round 2 synthesis](personas/round2_completion.md) · [Round 3 challenge log](personas/round3_challenge_log.md) · [Part 2 requirements](reports/step3_requirement.md) |
| Part 3 · Website and submission | The revised notebook supplies data for **Beyond the Rebound**, our six-view dashboard and retained state explorer. The site source and public JSON are in `site/`. [Executed notebook](notebooks/COVID_Recovery_Step0.ipynb) · [Website files](site/) · [Website requirements](docs/Dashboard_Requirements.md) · [Work plan](docs/PART_3_WORK_PLAN.md) |

The notebook passed all 20 automated case comparisons. On December 1, 2026, a teammate (SM) also compared those 20 original responses with their cleaned values and found no discrepancies. The detailed case file stays private. [Validation record](docs/LOCAL_VALIDATION.md)

## Open the website locally

The public site is available at [Beyond the Rebound](https://andy71517.github.io/dashboard_project_info_viz/).

From the repository root, run the command below. Open [the local story](http://localhost:8000/) in a browser and use the **Explore** link to try a state or cycle.

```bash
python -m http.server 8000 --directory site
```

D3 draws the new labor timeline and historical snapshot bars, as well as the retained hardship and scatter views. Plotly draws the new social/health bars and the remaining explorer charts, including the monthly timeline previously drawn with Bokeh. The notebook's Matplotlib figures remain available as analysis artifacts. The browser libraries and licenses are included. [Requirements addendum](docs/REQUIREMENTS_ADDENDUM.md) · [Figure inventory](docs/FIGURE_INVENTORY.md)

The main dashboard uses 2019–2024 BLS data, selected 2020–2024 food/expense survey periods, and 2024 national social/health comparisons. Historical bars are dated snapshots, not yearly averages or a continuous trend. Transportation begins in round 8. New studies are reproducible with the scripts and fingerprints in `audit/extended/`; no respondent rows are published.

The checked-in site runs as-is. To rebuild the figures after changing the source data, run `python -m pip install -r scripts/site-requirements.txt` and `python scripts/build_site_figures.py` from the repository root. To publish, select **GitHub Actions** in Pages settings and run **Publish data story** from `main`. [Pages setup](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## What the analysis found

- In the last 2024 HPS cycle, **37.1%** of U.S. adults with valid answers reported that paying usual household expenses was somewhat or very difficult. The estimate was **55.8%** for adults who worked in the prior seven days and had 2023 household income below $50,000. [Hardship data](site/data/hardship_overview.json) · [Work and income data](site/data/work_income.json)
- **21 of 51** jurisdictions had a published 2024 annual unemployment rate at or below their 2019 rate. The labor-market table also tracks employment and labor-force counts. Virginia's unemployment rate went from **2.8% to 2.9%** while both counts rose. [Labor-market data](site/data/labor_market.json)
- In the last cycle, U.S. adults reporting expense difficulty reported frequent loneliness (**21.0% versus 8.2%**) and frequent anxiety symptoms (**26.9% versus 9.7%**) more often than adults reporting little or no difficulty. These are descriptive comparisons of self-reported outcomes. [Social-outcomes data](site/data/social_by_hardship.json)

## Start with the notebook

[![Open in Colab](https://colab.research.google.com/assets/colab-badge.svg)](https://colab.research.google.com/github/Andy71517/dashboard_project_info_viz/blob/main/notebooks/COVID_Recovery_Step0.ipynb)

Open the executed notebook for the code, tables, charts, and validation logs. For an offline read, download and open the self-contained HTML briefing in a browser. [Executed notebook](notebooks/COVID_Recovery_Step0.ipynb) · [HTML briefing](reports/step0/briefing_pack.html) · [Colab walkthrough](docs/START_HERE.md)

1. Save your own copy of the notebook and use a standard CPU runtime.
2. Run setup and acquisition. The nine original HPS ZIPs download from Census if absent and require about 660 MB. The BLS inputs can be restored from the pinned support archive. If that download is blocked, upload the zipped copy to `/content` and rerun the acquisition cell. [BLS support archive](downloads/Step0_Colab_Support.zip)
3. Run the remaining cells in order. The notebook writes the public briefing ZIP and dashboard JSONs, and writes the detailed 20-case review file to the private workspace.

For local execution, use Python 3.12 and install the listed dependencies. The Phase 1 acquisition scripts have separate instructions. [Notebook dependencies](requirements.txt) · [Phase 1 scripts](scripts/phase1/README.md)

## Data pipeline and validation

Within each HPS cycle we match responses to their replicate weights on `SCRAM`. For BLS we match observations to series metadata on `series_id`. We then aggregate HPS and attach aligned BLS unemployment context by **`state_fips` + `cycle`**. Each cycle's unemployment rate comes from monthly counts weighted by collection-day overlap. The row-level survey files and private review table are kept outside Git. [Join keys and published files](docs/DATA_AND_SOURCES.md)

The December 1 run reproduced **610,755 HPS responses**, **8,892 weighted aggregate rows**, and **459 joined state-cycle rows with zero unmatched keys**. All **229 notebook checks** passed, including two standard-error self-checks. All **20 automated case comparisons** passed. The published data include 7,344 BLS monthly rows and 306 annual rows. [Run summary](audit/step0/run_summary.json) · [Validation notes](docs/LOCAL_VALIDATION.md)

Run the repository checks on committed outputs without downloading survey microdata:

```bash
python scripts/check_repository.py
python scripts/check_round1.py
python scripts/test_bls_snapshot.py
```

HPS uses repeated cross-sections and outcome-specific valid responses. Suppression uses valid and effective sample sizes, and the public JSON represents a suppressed estimate as `null`. Cycle 8 marks a documented survey contact-frame change. HPS intervals reflect sampling uncertainty, while missing responses and coverage can still affect estimates. State-level associations support descriptive comparisons. [Data dictionary](site/data/site_data_dictionary.json) · [Interpretation limits](docs/DATA_AND_SOURCES.md)

## Repository map

| Location | Contents |
|---|---|
| [notebooks/](notebooks/) | Executed preparation and analysis notebook |
| [data/processed/](data/processed/) | HPS aggregates, BLS monthly and annual series, bridge and joined analysis tables |
| [site/](site/) | Story, interactive explorer, charts, and public data |
| [audit/](audit/) | Phase 1 source research and Step 0 fingerprints, cleaning logs, and validation |
| [reports/](reports/) | Research reports, Part 2 requirements, HTML briefings, and chart exports |
| [personas/](personas/) | Stakeholder transcripts, review evidence, and decisions |
| [docs/](docs/) | Reproduction guide, methods, source documentation, and Part 3 plans |
| [downloads/](downloads/) | Fingerprint-verified archive of the November 2, 2026 BLS snapshot |
| [scripts/](scripts/) | Repository checks, notebook helper code, and Phase 1 acquisition and preparation tools |

## AI use and review

AI assisted with source research, code, notebook execution, visualization, the website, and documentation. Maya and Jordan's recorded role-play used GPT-5.6 Terra in HOKIEAI ONEchat. Elena's GPT-6 ChatGPT dialogue was a simulated skeptical review. The validation record lists the automated tests and the teammate's manual review of 20 cases. An independent statistical review remains open. [Stakeholder records](personas/) · [Validation record](docs/LOCAL_VALIDATION.md)


## December 3 expansion

The original state/group explorer remains available. Six main views add labor history, selected household snapshots, living arrangements, social contact, transportation, and a national comparison of difficulty paying bills and frequent anxiety symptoms. See the [addendum](docs/REQUIREMENTS_ADDENDUM.md), [extended-study checks](audit/extended/validation_summary.json), and [website verification record](docs/WEBSITE_CHECKS.md). Run `python scripts/check_extended.py` for aggregate invariants and baseline reproduction. Pages publication now waits for the Chromium/Firefox website checks to pass.
