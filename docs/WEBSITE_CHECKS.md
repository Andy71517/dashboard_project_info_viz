# Website checks

The site uses the JSON files exported from the revised notebook. The browser reads those files from the same site directory as the HTML, CSS, JavaScript, and D3 bundle.

| Check | Result |
|---|---|
| Story figures and default explorer | The default is Virginia, Cycle 9. All four story charts and the default explorer rendered in the DOM test at 820 px and 320 px chart widths. |
| Hardship units, sorting, and trends | The count toggle changed the value and removed percentage intervals from the count chart. Alphabetical sorting began with Alabama. The hardship trend marked Cycle 8 and broke the lines at the boundary. |
| State and cycle controls | Changing to the U.S. changed the recent-worker under-$50,000 estimate from suppressed to 55.8%. Changing to Cycle 8 updated the collection dates and retained the survey note. |
| Small groups and estimate details | A simulated Enter key on Virginia’s suppressed mark showed 98 valid answers and an effective sample of 49.2. The suppressed row had no plotted estimate. |
| Social outcomes and age | The tests switched Virginia from loneliness to anxiety symptoms, and age from the national view to a state comparison and the support outcome. |
| Labor-market comparisons | The table displayed all 51 jurisdictions. The checks covered both sort directions, Louisiana and Maryland under the falling rate/employment filter, and an empty range. The annual benchmarks and monthly timeline also rendered. |
| State scatter and data files | Cycle 9 showed 51 jurisdiction marks and a rank correlation of 0.10. The tests loaded each of the ten same-directory JSON files once. |

These are automated DOM checks. Real-browser visual checks at desktop and mobile sizes, checks with a second browser, and a public Pages visit are pending. The team’s separate manual review of 20 source cases is complete. [Review record](LOCAL_VALIDATION.md)

The first GitHub Actions run reached the Pages setup step and GitHub reported that it could not find a Pages site for this repository. Select **GitHub Actions** under **Settings > Pages > Build and deployment**, then rerun **Publish data story**. After the run succeeds, open the live URL and check that the charts and filters load. [First deployment run](https://github.com/Andy71517/dashboard_project_info_viz/actions/runs/46701139908)

The state map, state timeline small multiples, and filtered downloads were optional in the requirements. The site gives readers a sorted state chart, one monthly timeline view, and the public source files. The table displays and filters the published-rate benchmark and the close-rate band separately.
