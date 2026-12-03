# Website checks

## December 3 dashboard update

The page has six chart-led questions in two columns at desktop widths and one below 850 pixels. Two new D3 SVG views show labor history and dated household snapshots. Four Plotly bar views show the new national social/health comparisons. The original explorer and its tasks remain below.

Observed locally through the browser:

- Six charts rendered. The 1280-pixel view used two columns; the 390-pixel view stacked them without horizontal page overflow.
- The age selector updated the new studies. Selecting ages 18–34 retained suppressed long-COVID cells as 'Too little data'.
- Selecting round 1 displayed an unavailable-question message for transportation, rather than an invented value.
- Switching loneliness/support updated the study coverage and values.
- Clicking D3 and Plotly marks updated their persistent detail panels with values, intervals and sample information.
- The original explorer's Virginia recent-worker/under-$50k cell remained suppressed at 98 valid answers.
- No JavaScript page errors were recorded in these checks.

Automated source/data checks: 768 existing repository checks and 3,632 Round 1 checks passed after documentation updates. The extended-study checks separately validate suppression, intervals, coverage, privacy and reproduction of nine national hardship baselines. Browser regression checks are run in Chromium at 1280/390 pixels and Firefox at 1280 pixels by the publication workflow. Their final status must be read from the workflow run; this document does not predeclare that result.

The original two-image article and Bokeh timeline have been replaced. Browser tests now check the six-card structure and new controls while retaining the original state/cycle/count, suppression, labor-table and scatter regressions. Pages publication waits for those checks. The documented manual 20-case review concerns the original preparation, not an independent review of every newly analyzed variable.

The history bars are selected survey periods, not annual averages. The health/connection studies are national or broad age groups, not new state-level estimates. Chart durations alone are not a performance benchmark; the local checks confirmed responsive selection but did not measure a frame-rate target.
