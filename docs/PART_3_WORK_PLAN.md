# Part 3 work plan (everything except the notebook)

Ordered by priority. N-numbers refer to the [notebook revision plan](NOTEBOOK_REVISION_PLAN.md). Grading weights come from the [assignment requirements](PART_3_REQUIREMENTS.md). The [dashboard requirements](Dashboard_Requirements.md) contain the current website specification. The [Part 2 requirements report](../reports/step3_requirement.md) and [Round 3 challenge log](../personas/round3_challenge_log.md) record the decisions that informed it.

**Status, December 1, 2026.** The notebook run, public JSON exports, and first website build are complete. The [website source](../site/) contains the story, six explorer views, and the data and methods section. The team’s human case review remains pending. [Notebook validation](LOCAL_VALIDATION.md) · [Public site inputs](../site/data/)

## How the site will read

The page will read like a short reported story from our team. The title and opening chart introduce the contrast between Virginia and the U.S. in the last survey cycle. The next sections follow recent work and household income, the labor-market benchmarks, and the two separate social outcomes. Each chart sits beside the paragraph that explains what to look for. The reader then reaches an explorer with Virginia and Cycle 9 selected, followed by the sources, methods, and limits.

We will give the page a distinct editorial design with a serif headline, a readable article column, wider figures, and a small palette shared by the charts. We will write in our own voice and explain terms such as effective sample size where readers encounter them. The site will use static HTML, CSS, and JavaScript. D3 will draw the charts by binding data to SVG marks. The sortable labor table and the estimate details will use browser-native HTML controls and a small amount of JavaScript. There is no second chart library or build step.

We will publish the `site/` directory through GitHub Pages and package that same public site in a ZIP. The PDF will show the views, explain the choices and limits, and record the checks we actually ran.

---

## Priority 1: required

### W1. Complete the human 20-row review
- The full [local notebook run](LOCAL_VALIDATION.md) used the nine fingerprint-verified HPS ZIPs and the pinned BLS inputs. A teammate can run the notebook locally or in Colab to generate a private copy of the comparison table. [Run instructions](START_HERE.md)
- Open `private_checks/spotcheck_20_raw_vs_processed.csv`. A teammate compares at least 20 original and processed rows, then records initials, date and any discrepancies (the file starts as "Pending team review").
- Keep this file and all raw data out of the repository and the final zip.
- Then do notebook item N9. The About-the-data section, the PDF and the AI note must not claim the review before it is done.

### W2. Use the documented claim and acceptance criteria
The current [dashboard requirements](Dashboard_Requirements.md#7-website-acceptance-checklist) record the claim, default explorer view, and test checklist. Part 3 grades the site against those requirements. Record any deviations and their reasons during implementation for the final PDF.

### W3. Confirm assignment details with the instructor
- The Elena interview was an AI-simulated review. The challenge log says any instructor-specific transcript requirement is a separate responsibility, so confirm it is acceptable and label it as simulated everywhere.
- Confirm the presentation date and what "live on the day" means for hosting.

### W4. Choose hosting and repository layout
- Put the site in its own folder (for example `site/` with `index.html`, `css/`, `js/`, `data/`), not in `docs/`, which holds project documents.
- Use GitHub Pages (Actions workflow or a `gh-pages` branch). Check that the repository can publish Pages and that visitors can open it.
- Load data with relative URLs only; nothing may point to your computer. Test locally with `python -m http.server` because `fetch` does not work from `file://`.

### W5. Wire the verified notebook exports into the site
- The nine view files and dictionary are already in [`site/data/`](../site/data/). Load the opening chart's data first and load the other view files as readers reach those sections. [Data layout](DATA_AND_SOURCES.md#public-dashboard-inputs)
- Repeat the source spot checks in the rendered views. For Cycle 9, check U.S. hardship 37.1%, recent workers under $50,000 55.8%, loneliness 21.0% vs. 8.2%, and frequent anxiety symptoms 26.9% vs. 9.7%. Check Virginia's suppressed work/income cell (valid n 98, effective n about 49.2), Virginia's annual rates of 2.8% and 2.9%, and the annual benchmark count of 21 out of 51.

### W6. Build the story (20%)
An opening sequence of three or four short text-plus-chart steps, understandable without touching controls. Suggested order:
1. Start with the national Cycle 9 hardship estimate (37.1%) and define the measure as somewhat or very difficult to pay usual household expenses.
2. Recent work does not rule it out: national work × income chart (about 55.8% for recent workers under $50,000).
3. Unemployment alone is not enough: the weak state-level association and the labor-market table (Virginia 2.8 → 2.9; states with lower rates but fewer people employed, for example Louisiana and Maryland).
4. Hardship goes with higher self-reported loneliness and anxiety symptoms, with the not-causal note.
Then hand off to the interactive section.

### W7. Build the interactive views (20% interactivity, 20% visualization)
Map each view to the requirements; at least two must be D3 with data bound to SVG through selections.
| View | Requirement | Interaction |
|---|---|---|
| State hardship overview (bars with 90% interval and national reference line) | Q2, task 1, 3 | state and cycle selectors; percent versus adults toggle; sort by point estimate with a "not a significance ranking" note |
| Work × income grouped chart | Q3, task 4 | state and cycle; suppressed groups shown as suppressed |
| Loneliness/anxiety by hardship group (paired) | Q4, task 4 | outcome switch; separate intervals; no significance claim |
| Age and social support | Q5, task 4 | national by default; state only when reliable; national versus state visually distinct |
| Labor-market table and connected-dot chart | Q1, task 2 | sort, filter, rate-down/count-down filter; strict benchmark separate from ±0.1 band; adjusted peak versus unadjusted annual labeled separately |
| Unemployment versus hardship scatter | Q2, context | cycle selector; labeled exploratory |
| Reliability panel and tooltips | task 5 | valid n, effective n, 90% interval, missingness, suppression reason, Cycle 8 marker, LAUS context note |

Every chart needs a title, labeled axes with units, a legend where needed, a clear statement of what is currently shown (state, cycle, measure, population), and a response to every control change.

### W8. Write the content (15% data and analysis, plus 10% polish)
- **About the data** in plain language: sources and why they matter, how they were combined (state × cycle, approximate time alignment, 459 rows, not a match of individuals), how they were cleaned (invalid answers excluded per outcome, 80 replicate weights, suppression rule), and the main limitations (self-reports, 14–19% income and 5–11% expense missingness, Cycle 8 frame change, no pre-2024 hardship baseline, state-level only, coarse variables). Draw on [datasheet_summary.md](../personas/datasheet_summary.md) and [DATA_AND_SOURCES.md](DATA_AND_SOURCES.md).
- **What to notice** text for each view.
- **Conclusions and what the data cannot tell us:** no causation, no diagnoses, not client demand or eligibility, no county-level or staffing decisions, no statistically established state ranking.
- Use Elena's wording rules throughout: "2024 unemployment rate at or below 2019", "worked in last 7 days", "2023 household income", "self-reported symptoms", "weighted point estimate of adults", "Documented Phase 4.2 contact-frame change; effects on estimates uncertain".
- Spell-check every page.

### W9. Test against the acceptance checklist
- The first build has passed the automated interaction checks. [Website checks](WEBSITE_CHECKS.md)
- Run every item in W2 and note pass/fail (this becomes the requirements-check section of the report).
- Verify suppressed cells are never shown as 0 in charts, tooltips, sort order and exported text.
- Test default state, switching states and cycles, empty or suppressed selections, and sorting ties.
- Test in at least two browsers and at laptop and narrower widths.

### W10. Deploy and verify the live site
- Publish and open the public URL from a different device or account, with caches cleared.
- Confirm all data loads from the host and nothing references local paths.
- Do this well before presentation day and keep the URL in the report.

### W11. Final submission package
- **Zip** (not RAR or another Windows-only format) with HTML, JS, CSS and processed data. Exclude raw HPS files, `private_checks/` and the Colab support ZIP.
- **PDF report:** project overview; the questions; how data was found and cleaned (reuse the Phase 1 report and the datasheet); a description and screenshot of each chart and sample views; the requirements-check results and deviation log; limitations.
- **AI-use note** at the end of the PDF. Use the existing README paragraph as a starting point and cover: LLM-assisted research, code, notebook, documentation and site code; the LLM persona interviews (Maya and Jordan via HOKIEAI ONEchat, Elena simulated); what the team verified itself and what was only checked by automated tests.

### W12. Update repository documentation
- The [README](../README.md) links to the build and explains how to open it locally. The [notebook walkthrough](START_HERE.md), [data guide](DATA_AND_SOURCES.md), and [validation notes](LOCAL_VALIDATION.md) cover the data pipeline.
- Add the live URL once it is verified. Record the human-review status when the team completes W1.
- Rerun the repository checks and link the website test results from the documentation.

---

## Priority 2: recommended

- **W13. Accessibility and design.** Colour-blind-safe palette, sufficient contrast, keyboard-reachable controls, consistent typography and spacing, and a short glossary of terms (hardship, frequent loneliness, effective sample size, suppression, LAUS, HPS).
- **W14. Source and citation notes** on each view that staff can quote, with links to Census HPS and BLS LAUS and the data download for the aggregates.
- **W15. Presentation rehearsal.** A short walk-through that follows the story, then one interaction per exploration task, and the main limitation.
- **W16. Reproducibility note** in the report: exact data snapshot dates, the BLS support archive, and how to regenerate the site data from the notebook.

---

## Priority 3: optional

Mark these as optional, or as "future work", in the site and report. Do not let them delay the required items.

- **Optional A. Nice-to-have features from the requirements:** state map, small-multiple unemployment timelines, download of filtered data, and a toggle between the strict benchmark and the ±0.1-point display band.
- **Optional B. Independent review of the variance code** by a teammate who did not write it, using the Census replicate-weight documentation (pairs with notebook N8). Report it as a team self-review unless the reviewer is truly independent.
- **Optional C. Additional analysis** from the notebook plan (O1–O4). Include results on the site only if completed, and label them as additional analysis; otherwise keep the limitation wording.
- **Optional D. Peer test:** ask a classmate unfamiliar with the project to read the opening story and say what the main point is, then fix confusion.
