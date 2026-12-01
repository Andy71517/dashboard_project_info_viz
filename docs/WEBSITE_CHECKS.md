# Website checks

The site uses the JSON files exported from the revised notebook. Python prepares the article figures and the charts that use Plotly and Bokeh. The site includes the public data, generated figures, and browser libraries. [Figure inventory](FIGURE_INVENTORY.md)

| Check | Result |
|---|---|
| Story figures and default explorer | The article has two figures with wide and narrow versions. The default explorer selection is the United States, Cycle 9. |
| Hardship units, sorting, and trends | The count toggle changed the value and removed percentage intervals from the count chart. Alphabetical sorting began with Alabama. The hardship trend marked Cycle 8 and broke the lines at the boundary. |
| State and cycle controls | Changing to the U.S. changed the recent-worker under-$50,000 estimate from suppressed to 55.8%. Changing to Cycle 8 updated the collection dates and retained the survey note. |
| Small groups and estimate details | The Virginia example should show 98 valid answers and an effective sample of 49.2. Its Plotly view displays a suppression label and preserves the row in the keyboard-accessible estimate table. |
| U.S. labor examples | The national selection labels the same three states as the monthly data. |
| Social outcomes and age | The tests switched Virginia from loneliness to anxiety symptoms, and age from the national view to a state comparison and the support outcome. |
| Labor-market comparisons | The table displayed all 51 jurisdictions. The checks covered both sort directions, Louisiana and Maryland under the falling rate/employment filter, and an empty range. The annual benchmarks and monthly timeline also rendered. |
| State scatter and data files | Cycle 9 shows 51 jurisdiction marks and a rank correlation of 0.10. The state and cycle controls read committed JSON from the site directory. |

We opened the public site, confirmed the earlier article and Virginia default, and switched the work and income chart from the suppressed Virginia estimate to 55.8% nationally. The Bokeh monthly timeline loaded, and the scatterplot showed 51 marks. The narrow layout loaded its smaller article figure without horizontal page overflow. The **Check the data story** workflow runs a separate set of browser tests. [Review record](LOCAL_VALIDATION.md)

GitHub Pages published the updated site. The workflow republishes changes to the site directory from `main`. [Live site](https://andy71517.github.io/dashboard_project_info_viz/) · [Deployment run](https://github.com/Andy71517/dashboard_project_info_viz/actions/runs/46704635920)

The state map, state timeline small multiples, and filtered downloads were optional in the requirements. The site gives readers a sorted state chart, one monthly timeline view, and the public source files. The table displays and filters the published-rate benchmark and the close-rate band separately.
