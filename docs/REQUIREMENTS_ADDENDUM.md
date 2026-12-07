# Requirements addendum: Beyond the Rebound

Group 6 · December 3, 2026

## Why we expanded the questions

We began by asking whether labor-market recovery went along with less financial hardship and better well-being. Our initial results showed why unemployment and household experience need to be examined separately. We have kept that question and the original state explorer, and added comparisons of living arrangements, social contact, transportation and ongoing health symptoms. These additions examine other parts of daily life using the same original 2024 HPS responses.

## Scope we are using

- **Labor markets:** monthly and annual BLS LAUS, 2019–2024, all 50 states and D.C.
- **Historical household context:** six selected survey periods from April 2020 through September 2024. These are dated snapshots, not annual estimates, a continuous trend, or a complete history. The releases were already in the project's source cache; they were not selected after screening their outcome values. They are unevenly spaced and cover different seasons and collection-window lengths.
- **Social and health comparisons:** nine HPS rounds in 2024, with national and broad age-group estimates. Transportation is available only in rounds 8 and 9. These new estimates are not state-level results.
- **Original state/group explorer:** retained, with its original definitions, uncertainty, count/percentage switch, filters, and suppression rules.

Food sufficiency and expense difficulty use a seven-day reference period and the same response categories in the inspected releases. Anxiety changed from seven days to two weeks; we did not draw a continuous anxiety line across that change. Loneliness and support do not have a pre-2024 baseline in the selected material. Matching words do not eliminate differences in sampling, contact frames or nonresponse.

## Six main views

| Question | Chart | Interaction | Coverage |
|---|---|---|---|
| Did the job market return to where it started? | D3 line chart | Compare any jurisdiction with Utah; inspect monthly values | 2019–2024 |
| What did households report in earlier surveys? | D3 horizontal bars with intervals | Switch between food sufficiency and expense difficulty | Selected 2020–2024 periods |
| Is living alone the same as feeling lonely? | Plotly horizontal bars, paired by age | Round, age, loneliness/support | 2024 |
| How does contact relate to feeling connected? | Plotly horizontal bars | Round, age, outcome, in-person/telephone contact | 2024 |
| Does transportation access go with connection? | Plotly horizontal bars | Round, age, outcome; unavailable rounds explained | Rounds 8–9, 2024 |
| How do ongoing symptoms intersect with work? | Plotly horizontal bars | Round and age; small groups suppressed | 2024 |

The first labor comparison uses Maryland and Utah because their annual-rate benchmark and employment-count changes point in different directions. It does not declare either state better overall. Utah stays as a fixed reference while the reader chooses another jurisdiction. The table and original explorer allow wider comparisons.

## Layout and libraries

The main views use two columns on wide screens and one below 850 pixels. Each chart has a question, a short observation, its population and dates, units, uncertainty, a data table and a limitation. The original explorer follows the six views. Blue, orange and violet accents support the reading order; white chart backgrounds keep marks and labels readable.

At least two views bind data to SVG through D3 selections. Plotly supplies the group comparisons and the retained explorer's timelines; the Bokeh timeline was replaced. The notebook's Matplotlib figures remain analysis/report artifacts. All browser libraries used by the live site are included locally.

New bars and line marks expose details through hover or selection; tables provide the same values without requiring hover. The interface uses short control feedback, no autoplay and no scroll-wheel chart zoom. Reduced-motion preferences are respected. Runtime checks, rather than animation settings alone, determine whether it feels responsive.

## Methods for the added studies

Percentages describe adults, using PWEIGHT and outcome-specific valid responses. The 80 person replicate estimates use variance factor 4/80 and reported 90% intervals. We suppress percentages when valid n is below 100 or Kish effective n below 30. Null suppressed estimates never become zero. Survey intervals do not capture systematic coverage or nonresponse bias.

Contact groups exclude missing contact answers. Household-size groups use one person versus two or more; age is approximate. Transportation keeps 'enough but not preferred kinds' separate from 'sometimes or more often not enough'. The long-COVID work chart is restricted to people reporting long-term symptoms and symptoms now, then grouped by activity limitation. It is not an estimate of employment for all infected adults or a measure of long-COVID-caused job loss.

LONGCOVID uses 1=Yes, 2=No in rounds 1–3; rounds 4–9 use codes 1–3 for symptom duration and 4=No. The script applies phase-specific codes. Wording/routing changed, so these comparisons are not shown as a continuous time trend. The Cycle 8 contact-frame change is disclosed separately. A question not asked is distinguished from a suppressed small group.

New aggregate exports report missing outcome answers within each group. They do not describe the people excluded because the grouping answer was missing. Age-group comparisons are a first check, not full adjustment for income, health, occupation or household differences. No causal effects, formal contrast significance or statistical rankings are claimed. Multiple exploratory comparisons can produce striking examples; repeated direction across rounds is descriptive evidence, not independent replication or a correction for multiple testing.

## Reproduction and checks

The original ZIP fingerprints and code mappings are recorded under `audit/extended/`. Only aggregate results are public. Run `scripts/analyze_extended_studies.py` and `scripts/analyze_historical_snapshots.py` with `--raw-dir` pointing to the original ZIPs and `--output-dir` to a local results folder. These commands require pandas and numpy from the project environment. Their results are distinct from the original submitted notebook and are linked here so the added work is reproducible.

Structural checks cover unique estimate keys, suppression, coherent intervals, valid-plus-missing counts and agreement with the established national hardship estimates. Browser checks cover six cards, two-column/stacked layout, age and round updates, unavailable transport rounds, suppression and retained explorer tasks. A comparison of source responses against the original 20-case review does not validate every newly added variable; no new human row review or independent statistical audit is claimed.

## Original requirements and rubric

The original must-have explorer tasks remain available. The front page changes from a two-figure article to six chart-led questions. The national starting point remains; state exploration stays easy to reach. This is an extension of the topic with explicit revisions to presentation and coverage, not a claim that every new question was in Part 2.

The main claim is readable before interaction. Every main view includes a takeaway and limitation. Interaction implements a comparison task. Two D3 views meet the technical requirement. Methods, sources and public aggregates are hosted with the site. The final ZIP, PDF guide, AI-use note, presentation PDF and backup recording remain separate submission tasks.

We now have enough evidence for a presentation focused on the original question, the stakeholder-driven change, and two or three findings. The eight-minute talk should demonstrate a small number of clear interactions rather than narrate all six charts. Slide production follows verification of the published site. All three team members must speak.


## December 3 presentation-focused revision

The main walkthrough now has three stops, designed for about three minutes of the eight-minute presentation: unemployment rates and employed-resident counts; age and living arrangements; transportation and social connection. Three further studies (historical food and expenses, contact frequency, and long-COVID activity limitations and recent work) remain available. The original six-topic state explorer is retained. The guided story is shorter without reducing access to the research.

The opening states the claim before readers use controls. Jobs appear first, before survey controls. Any two of the 50 states and D.C. can be chosen independently; Maryland and Utah are explained examples rather than a fixed benchmark. Selecting the same state twice shows one series and one bar. A U.S. monthly benchmark is not added: the current monthly export contains state series only. The U.S. survey benchmark remains in the original explorer.

The jobs view adds D3 bars for percent change in employed residents between 2019 and 2024, using the existing annual LAUS data. The monthly line chart, employment-change bars and historical survey bars all bind data to SVG with D3 selections. Plotly renders the remaining main study charts. Annual unemployment rates and counts are unadjusted; monthly rates are seasonally adjusted. Labels and tables distinguish these measures, and population change is disclosed as context for resident-count changes.

Acceptance checks: both state selectors offer all 51 places; both charts and their tables update together; duplicate selections do not duplicate observations; keyboard selection exposes bar counts; the reset control restores the opening comparison; survey dates, ages and measures update the appropriate charts; unavailable transportation periods and small groups remain explicitly labeled. Finding text follows the selected group where needed. The main story keeps essential limitations visible and full estimates in expandable tables. Layout stacks on narrow screens, with no page-wide horizontal scrolling. Reduced-motion preferences remain respected.

The visual revision takes inspiration from classmates’ use of spacing, warm backgrounds, clear findings and restrained accents. It does not reuse their code or figures. Presentation slides should explain the original stakeholder requests and the later extension separately. This revision does not claim new stakeholder interviews, causal evidence, additional raw-data validation or additional years of social-connection data.


## Connected story sequence

The six existing studies now form one reading sequence: jobs; historical food and expenses; living arrangements; contact frequency; transportation; long-COVID activity limitations and recent work. Step labels and onward links make the order explicit. Short transitions explain why each next question follows. The final view returns to work, connecting the end to the opening question without claiming a causal pathway. No observations or statistical findings were added by this narrative revision.

The sequence groups related questions, not longitudinal observations of the same people. Job data cover 2019–2024, historical household bars are dated survey snapshots, and connection and health comparisons use 2024. The opening and closing distinguish related questions from proven causes. The state explorer remains available after the story. Survey controls precede step 3 and identify their scope: dates and age affect steps 3–6, the social outcome affects steps 3–5, and step 6 remains a work measure. Two-column chapter layouts stack on narrow screens. A three-minute demo remains a target requiring rehearsal, with brief stops rather than reading every note aloud.

### Closing comparison

The guided story now closes with bills and anxiety. It compares U.S. adults in the final 2024 survey round using the same weighted estimates as the state explorer. The Step 3–5 controls apply to the social connection charts. The long-COVID and recent-work analysis remains in the research data and validation files.
