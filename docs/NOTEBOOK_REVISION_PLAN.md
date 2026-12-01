# Notebook revision plan (Part 3 preparation)

Changes to [COVID_Recovery_Step0.ipynb](../notebooks/COVID_Recovery_Step0.ipynb), ordered by priority. They come from the Maya, Jordan and Elena conversations ([Persona1](../personas/Persona1/conversation.txt), [Persona2](../personas/Persona2/conversation.txt), [Persona3](../personas/Persona3/conversation.txt)), the [challenge log](../personas/round3_challenge_log.md) and the [Part 3 requirements](PART_3_REQUIREMENTS.md).

Line numbers refer to the notebook file as of this writing and will shift after edits; search for the quoted text instead. Work not in the notebook is in [PART_3_WORK_PLAN.md](PART_3_WORK_PLAN.md).

**Implementation status, December 1, 2026.** N1–N8 are in the executed notebook on `main`. The public export lives in [`site/data/`](../site/data/). [LOCAL_VALIDATION.md](LOCAL_VALIDATION.md) records the local rerun and the teammate’s later manual review of 20 cases, which supersedes the pending status in the saved notebook run. The optional analyses remain proposals. The task descriptions below record the original revision plan.

**Ground rules for every change**

- Rerun the notebook afterwards (see N4) so saved outputs, charts, captions and exports agree.
- Do not change the statistics, the suppression rule (valid n < 100 or effective n < 30) or the join. Changes are to wording, exports and checks.
- Do not turn automated checks into claims of human review.

---

## Priority 1: required before building the site

### N1. Add a website-ready export section

The site must load data from where it is hosted, and the current outputs are analysis files. [hps_2024_aggregates.csv](../data/processed/hps_2024_aggregates.csv) is about 5 MB with 47 columns and 8,892 rows. Add cells after the existing export cell that write a `site_data/` folder:

1. **State names and national row.** HPS files use `state_fips` (two-digit text) and `US`. Attach state names and a `geography` label. Keep FIPS as text.
2. **Split into one file per view**, in a compact format (JSON or slim CSV) with only the columns that view needs:
   - hardship overview: state × cycle, all adults only, with percent, 90% CI, valid n, effective n, missing n, weighted adult count (point estimate), and suppression flag
   - work × income: six groups, by state and cycle
   - hardship group → loneliness and anxiety: the `hardship` dimension, outcomes `lonely` and `frequent_anxiety` only
   - age: loneliness and lack of support by age group, by state and cycle
   - labor market: one row per state from `state_recovery_table_with_flags.csv`, with 2019, 2020 and 2024 annual rates, 2020 monthly peak, employment and labor-force changes, the strict at-or-below flag, the ±0.1-point band and the two "rate down but count down" flags
   - monthly unemployment timelines from `laus_state_month_2019_2024.csv`
   - scatter: state × cycle hardship and aligned LAUS rate from `joined_state_cycle_2024.csv`
   - cycle dates and Cycle 8 marker
   - missingness by cycle from `hps_missingness.csv`
3. **Drop columns that are 0% or 100% by construction.** In the `hardship` dimension, `hardship_pct` is always 0 or 100; in the `support` dimension, `lack_support_pct` is always 0 or 100 ([START_HERE](START_HERE.md) says not to treat these as findings).
4. **Suppressed values become `null`, never 0.** The current CSV already stores NaN for suppressed rows (858 rows in the hardship columns). Keep the suppression flag and add a plain-language `suppression_reason` ("valid n below 100", "effective n below 30", or both) so the site can explain it.
5. **Add a `site_data_dictionary` file** with plain-language labels and definitions for every field: unit (percent, adults, people), population, 2023 household income, "worked in last 7 days", weighted point estimate.
6. **Add assertions** that: no suppressed row has a non-null estimate; no estimate is exactly 0 where the group is suppressed; the 21-of-51 count, the Virginia 2.8 → 2.9 values and the Virginia Cycle 9 worked/under-$50k cell (valid n = 98, effective n ≈ 49.2) match; total file size is reported.
7. Include the new folder in the briefing ZIP export. Exclude `private_checks/` and any raw respondent data.

Also copy the resulting files into the repository (for example `site/data/`), because the site hosts them (see the work plan).

### N2. Remove "recovered" wording

Elena and Maya both asked for "2024 unemployment rate at or below 2019" and "employment change since 2019" instead of "recovered / not recovered". Fix:

- Chart 8 caption and observation: "A recovered rate does not mean every household recovered" (about lines 2865 and 2890).
- The variable `recovered_n` (about lines 2879 and 2888); rename to something like `at_or_below_2019_n`.
- Chart 11 title: "Do states that recovered less also report more hardship?" (about line 3582). Reword, for example "Do states with a smaller change in unemployment since 2019 also report more hardship?"
- Search the whole notebook for `recover` and fix any other chart titles, axis labels, legends, quadrant labels (Chart 22) and markdown. Keep "recovery" only where it names the topic (for example a section title), never as a verdict on a state.
- Check [scripts/round1_followup.py](../scripts/round1_followup.py) and the Round 1 request table (about line 4652) for the same wording; they feed the briefing exports.

### N3. Use Elena's Cycle 8 annotation

Replace the text of `PHASE42_NOTE` (about line 2185) and the repeated copies (about lines 3622, 3667, 4039, 4211) so each starts with:

> Documented Phase 4.2 contact-frame change; effects on estimates uncertain.

Keep the existing detail after it (Census added prepaid wireless numbers; response rates and sample composition may change; the cause and size of the missingness drop are not identified; cycle shifts are not service-demand changes). Elena's three-way distinction should stay visible: the frame change is documented, the missingness drop is observed, and a causal link is not established. Make the Cycle 8 marker on time-series charts use the same label.

### N4. Rerun, validate and refresh the outputs

After N1–N3 (and any Priority 2 items you choose):

1. Run all cells in order (Colab, or locally on Python 3.12 with the nine original HPS ZIPs).
2. Confirm the headline checkpoints still hold: 610,755 raw records, 8,892 aggregate rows, 459 joined rows with zero unmatched keys, 20/20 automated spot checks, all notebook checks passing.
3. Run `python scripts/check_repository.py`, `python scripts/check_round1.py` and `python scripts/test_bls_snapshot.py`; update any check that expects the old wording.
4. Commit the refreshed notebook outputs, [reports/step0/](../reports/step0/) and the new site data together.

---

## Priority 2: recommended

### N5. Finish wording alignment in the remaining captions

The notebook is already careful in most places (no-causation and "not diagnoses" notes exist). Remaining items from Elena's review:

- Chart 16 caption (about lines 3960 and 3996): "The gap between the two groups is at least 12.9 points in every cycle" reads like a tested difference. Say "point estimates differ by at least 12.9 percentage points" and keep "separate marginal 90% intervals; difference not tested".
- Findings 4 and 5: describe loneliness and anxiety as separate outcomes (Elena asked that they not be treated as interchangeable) and as associations, not effects.
- State hardship comparisons (Charts 9 and 18): confirm each caption says the order is by point estimate, that overlap of intervals is not a test, and that the national estimate includes the state's own respondents. Confirm the affected-adult count is labeled "weighted point estimate of adults, not clients or demand".
- Age chart (Chart 7 and 23): add that national patterns do not establish the same pattern in each state, that suppressed state-age cells do not mean no need, and that many state × age × cycle combinations are available, so striking differences should not be cherry-picked.
- Add one standard note to captions: confidence intervals describe sampling uncertainty under the variance method; they do not capture nonresponse, coverage or measurement bias.

### N6. Add evidence-strength labels

Elena wants the visual hierarchy to reflect evidence strength. Add an `evidence_level` field to the chart captions export and to the site data dictionary:

- direct descriptive comparison (LAUS benchmarks)
- exploratory context (unemployment versus hardship)
- descriptive, subject to survey limits (work/income, loneliness/anxiety)
- caution: small samples (state-age)

The website can show these as small tags next to each view.

### N7. Show the alignment sensitivity for every cycle

Elena noted that the Cycle 9 comparison (primary 0.0956 versus midpoint 0.1298) does not establish robustness. [alignment_sensitivity.csv](../audit/step0/alignment_sensitivity.csv) already holds both alignments, so add a table or small chart with the primary-versus-midpoint Spearman correlation for all nine cycles, and state that it is a sensitivity check, not a proof of robustness.

### N8. Make the variance method easy to audit

Elena could not certify the intervals without seeing the implementation. The notebook already documents the formula (`sqrt((4/80) × Σ(replicate − full)²)`, 90% interval = 1.645 × SE). Add:

- a short markdown cell that quotes the relevant Census replicate-weight documentation (from [docs/source_documentation/](source_documentation/) or the Census source) next to the formula;
- a small independent re-implementation of the standard error on one or two groups (for example national Cycle 9 hardship) that is compared with the production function and passes or fails visibly.

State plainly that this is a self-check and not an independent audit.

### N9. Update the review-status text after the human spot-check

When the team finishes the 20-row review (see the work plan), update the notebook's status text, the README line "human review pending" and the validation summary to record reviewer initials, date and outcome. Keep the automated and human checks as two separate lines.

---

## Priority 3: optional (not required for a descriptive site)

Label these clearly on the site and in the report as additional analysis if you do them. If you skip them, keep the existing limitation wording.

- **O1. Replicate-based uncertainty for adult counts.** Compute weighted totals with each replicate weight to get intervals. Do not scale percentage intervals. Needs the original HPS files.
- **O2. Covariance-aware group contrasts.** For hardship versus little/no hardship (loneliness and anxiety), compute the difference with each replicate weight and report its interval. Until this exists, no significance language.
- **O3. Missingness sensitivity.** Compare available-case estimates with simple bounds or alternative exclusions for income and expense-difficulty missingness. This cannot identify the missingness mechanism.
- **O4. Population-weighted correlation.** Repeat the state-level correlation with states weighted by population, as a sensitivity alongside the equal-weight version Elena asked about.
- **O5. Export extras for nice-to-have features.** Add state geometry-ready codes (for a map), per-state monthly series for small multiples, and an export of the filtered table.
