import { colors, horizontal, integer, percent, responsive, scatter } from "./charts.js";
import { bokehChart, groupSpec, plotlyChart } from "./python-charts.js";

const select = id => document.getElementById(id);
const files = new Map();
const latest = 9;
const virginia = "51";
const outcomes = {
  lonely: "Often felt lonely",
  frequent_anxiety: "Often felt anxious",
  lack_support: "Went without needed support",
};
const units = {
  hardship: "Adults having trouble paying (%)",
  social: "Adults reporting this experience (%)",
  count: "Estimated number of adults",
};
const workLegend = [["Worked in the last seven days", colors.green], ["Did not work in the last seven days", colors.gray]];
const socialLegend = [["Somewhat or very difficult", colors.rust], ["Little or no difficulty", colors.green]];
const annualLegend = [["2019 full year", colors.green, true], ["2024 full year", colors.rust]];
const surveyChange = "In the eighth survey round, the Census added prepaid cell phone numbers to its list. Fewer answers were missing around that time. We don’t know how much the change affected the results.";
const state = {
  view: "hardship", fips: virginia, cycle: latest, unit: "percent", order: "estimate",
  social: "lonely", age: "lonely", ageState: false, laborFilter: "all",
  laborSort: "state_name", descending: false, rangeMetric: "rate_2024_pct", minimum: "", maximum: "",
};
const laborFields = [
  ["state_name", "State or D.C.", "name"],
  ["rate_2019_pct", "2019 unemployment (%)", "percent"],
  ["rate_2020_annual_pct", "2020 unemployment (%)", "percent"],
  ["rate_2024_pct", "2024 unemployment (%)", "percent"],
  ["change_2019_2024_pp", "Rate change (percentage points)", "decimal"],
  ["peak_2020_monthly_sa_pct", "Highest 2020 monthly rate (%, adjusted)", "percent"],
  ["peak_2020_months", "Peak month(s)", "month"],
  ["employment_change_persons", "Employment change (people)", "number"],
  ["employment_change_pct", "Employment change (%)", "decimal"],
  ["labor_force_change_persons", "Labor-force change (people)", "number"],
  ["labor_force_change_pct", "Labor-force change (%)", "decimal"],
  ["published_rate_at_or_below_2019", "2024 rate at or below 2019", "bool"],
  ["exact_published_tie", "2019 and 2024 rates match", "bool"],
  ["rounding_band", "How close the rates were", "band"],
  ["rate_down_but_employment_down", "Rate and number working fell", "bool"],
  ["rate_down_but_labor_force_down", "Rate and labor force fell", "bool"],
];
const fieldNames = { EXPNS_DIF: "Expense difficulty", SOCIAL2: "Loneliness", SOCIAL1: "Social support",
  ANXIOUS: "Anxiety symptoms", ANYWORK: "Recent work", INCOME: "2023 household income" };
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
let cycles, names, renderVersion = 0, cleanup = [];

function read(name, folder = "data") {
  const path = "./" + folder + "/" + name + ".json";
  if (!files.has(path)) {
    const promise = fetch(path).then(response => {
      if (!response.ok) throw new Error("Could not load " + name);
      return response.json();
    }).catch(error => { files.delete(path); throw error; });
    files.set(path, promise);
  }
  return files.get(path);
}

function pythonChart(target, draw) {
  const node = element("div", "", "chart python-chart");
  target.append(node);
  cleanup.push(draw(node));
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function chartGuide(target, description, instructions) {
  const guide = element("div", "", "chart-guide");
  const reading = element("p", "", "read-chart");
  reading.append(element("strong", "How to read it."), document.createTextNode(" " + instructions));
  guide.append(element("p", description), reading);
  target.append(guide);
}

function options(node, pairs, selected) {
  node.replaceChildren(...pairs.map(([value, label]) => new Option(label, value)));
  node.value = selected;
}

function dates(cycle) {
  const row = cycles.find(item => item.cycle === cycle);
  return date.format(new Date(row.start_date)) + " – " + date.format(new Date(row.end_date)) + ", 2024";
}

function legend(target, items, before = null) {
  const node = element("div", "", "legend");
  for (const [label, color, round] of items) {
    const item = element("span");
    const mark = element("i", "", round ? "round" : "");
    mark.style.setProperty("--series", color);
    item.append(mark, document.createTextNode(label));
    node.append(item);
  }
  target.insertBefore(node, before);
}

function chart(target, draw, manage = false, scroll = false) {
  const node = element("div", "", "chart");
  if (scroll) {
    const frame = element("div", "", "chart-scroll");
    frame.tabIndex = 0;
    frame.setAttribute("role", "region");
    frame.setAttribute("aria-label", "Scrollable chart of all 50 states and D.C.");
    frame.append(node);
    target.append(frame);
  } else target.append(node);
  const stop = responsive(node, width => draw(node, width));
  if (manage) cleanup.push(stop);
}

function table(target, headings, rows, label, wide = false) {
  const region = element("div", "", "table-region");
  region.tabIndex = 0;
  region.setAttribute("role", "region");
  region.setAttribute("aria-label", label);
  const body = element("table", "", wide ? "wide-table" : "");
  body.setAttribute("aria-label", label);
  const head = element("thead"), header = element("tr");
  head.append(header);
  for (const heading of headings) {
    const th = element("th");
    th.scope = "col";
    if (typeof heading === "string") th.textContent = heading;
    else { th.append(heading.button); if (heading.sort) th.setAttribute("aria-sort", heading.sort); }
    header.append(th);
  }
  const content = element("tbody");
  for (const row of rows) {
    const tr = element("tr");
    if (row.selected) tr.classList.add("selected");
    for (const value of Array.isArray(row) ? row : row.values) tr.append(element("td", value));
    content.append(tr);
  }
  body.append(head, content);
  region.append(body);
  target.append(region);
}

function details(target, label) {
  const node = element("details");
  node.append(element("summary", label));
  target.append(node);
  return node;
}

function estimateText(row, count = false) {
  if (row.suppressed) return "Too little survey data";
  return count ? integer(row.weighted_adults) + " adults" : percent(row.pct);
}

function estimateFields(row) {
  const interval = row.suppressed ? "—" : percent(row.ci90_lower) + " to " + percent(row.ci90_upper);
  return [interval, integer(row.valid_n), row.effective_n.toFixed(1), integer(row.missing_n)];
}

function reliability(target, rows, count, initial) {
  const box = element("div", "", "reliability");
  box.setAttribute("aria-live", "polite");
  target.append(box);
  function describe(row) {
    const [ci, valid, , missing] = estimateFields(row);
    const heading = element("strong", (row.fullLabel ?? row.label) + " · " + estimateText(row, count));
    const facts = [valid + " usable answers", missing + " missing or unusable"];
    if (!count && !row.suppressed) facts.unshift("Uncertainty range " + ci);
    box.replaceChildren(heading, element("p", facts.join(" · ")));
  }
  if (initial ?? rows[0]) describe(initial ?? rows[0]);
  else box.textContent = "No estimates for this selection.";
  const list = details(target, "See the numbers and survey answers");
  list.append(element("p", "The uncertainty range is a 90% confidence interval for the percentage. The effective sample size shows how much information the answers give us after weighting. We leave an estimate out below 100 usable answers or an effective sample size of 30.", "chart-note"));
  table(list, ["Place or group", count ? "Estimated adults" : "Estimate", "Uncertainty range (%)", "Usable answers", "Effective sample size", "Missing or unusable"],
    rows.map(row => [row.fullLabel ?? row.label, estimateText(row, count), ...estimateFields(row)]), "Survey estimate details");
  return describe;
}

function dropdown(target, label, values, current, changed) {
  const wrapper = element("label", label);
  const node = element("select");
  options(node, values, current);
  node.addEventListener("change", () => changed(node.value));
  wrapper.append(node);
  target.append(wrapper);
  return node;
}

function group(target, label, values, current, property) {
  const field = element("fieldset");
  field.append(element("legend", label));
  const buttons = element("div", "", "local-controls");
  for (const [value, name] of values) {
    const button = element("button", name);
    button.type = "button";
    button.dataset.focus = property + ":" + value;
    button.setAttribute("aria-pressed", value === current);
    button.onclick = () => { state[property] = value; render(button.dataset.focus); };
    buttons.append(button);
  }
  field.append(buttons);
  target.append(field);
}

function selected(rows, fips = state.fips, cycle = state.cycle) {
  return rows.filter(row => row.state_fips === fips && row.cycle === cycle);
}

function workRows(rows) {
  const bands = ["Under $50k", "$50k-$99,999", "$100k+"];
  const short = ["Under $50k", "$50k–$99,999", "$100k+"];
  return bands.flatMap((band, index) => ["Worked in last 7 days", "Did not work in last 7 days"].flatMap((work, i) => {
    const row = rows.find(row => row.group === work + " / " + band);
    return row ? [{ ...row, key: row.group, label: short[index] + " · " + (i ? "No work" : "Worked"),
      fullLabel: (i ? "Didn’t work in the past week" : "Worked in the past week") + " · " + band,
      color: i ? colors.gray : colors.green }] : [];
  }));
}

function socialRows(rows) {
  return rows.map(row => {
    const hardship = row.group === "Somewhat/very difficult";
    const label = hardship ? "Somewhat or very difficult" : "Little or no difficulty";
    return { ...row, key: row.group + row.outcome, label, color: hardship ? colors.rust : colors.green };
  }).sort((a, b) => Number(b.color === colors.rust) - Number(a.color === colors.rust));
}

function scopeTitle(panel, title, subtitle) {
  panel.append(element("h3", title), element("p", subtitle, "figure-sub"));
}

function surveyContext(panel, missingRows, variables) {
  panel.append(element("p", surveyChange, "survey-note"));
  const list = details(panel, "See how many answers were missing nationwide");
  const rows = missingRows.filter(row => row.cycle === state.cycle && variables.includes(row.variable));
  table(list, ["Survey question", "Missing or unusable answers", "Percent of responses"],
    rows.map(row => [fieldNames[row.variable], integer(row.invalid_n), percent(row.invalid_pct)]), "Missing survey answers");
  list.append(element("p", "U.S. Census Bureau, Household Pulse Survey.", "chart-note"));
}

function labelHardship(row) {
  return { ...row, key: row.state_fips, label: row.state_name,
    color: row.state_fips === state.fips ? colors.rust : colors.green };
}

function hardshipView(panel, data) {
  const count = state.unit === "adults";
  const cycleRows = data.filter(row => row.cycle === state.cycle).map(labelHardship);
  const national = cycleRows.find(row => row.state_fips === "US");
  const focus = cycleRows.find(row => row.state_fips === state.fips);
  scopeTitle(panel, "Difficulty paying household expenses", names.get(state.fips) + " · " + dates(state.cycle));
  const control = element("div", "", "local-controls");
  group(control, "Show", [["percent", "Percent of adults"], ["adults", "Estimated adults"]], state.unit, "unit");
  panel.append(control);
  const current = focus === national ? [national] : [focus, national];
  chartGuide(panel, "See how many adults said paying their usual expenses was somewhat or very difficult. The U.S. figure includes all states.",
    count ? "A longer bar means more adults. The survey is used to estimate how many adults this represents in the whole population."
      : "A longer bar means more adults out of every 100 had trouble paying. Longer thin lines mean more uncertainty. Select a bar to see the survey answers behind it.");
  const comparison = element("div");
  panel.append(comparison);
  const detailBlock = element("div");
  const onSelect = reliability(detailBlock, current, count, focus);
  chart(comparison, (node, width) => horizontal(node, width, current, {
    title: "Difficulty paying household expenses in the selected place and the U.S.", label: count ? units.count : units.hardship,
    onSelect, count, bar: true, domain: count ? undefined : 55,
  }), true);
  panel.append(detailBlock);

  const orderControls = element("div", "", "local-controls");
  const ordering = dropdown(orderControls, "Order places", [["estimate", "Highest estimate first"], ["name", "By name"]], state.order,
    value => { state.order = value; render("order"); });
  ordering.dataset.focus = "order";
  panel.append(element("h4", "All 50 states and D.C."));
  chartGuide(panel, "See how trouble paying bills varies across the country.",
    count ? "Scroll to find a state. A longer bar means more adults had trouble paying. Places with more people can have larger totals."
      : "Scroll to find a state. The dashed line shows the U.S. percentage. Look for bars that reach past it. Small gaps between states may reflect survey uncertainty.");
  panel.append(orderControls);
  const value = row => count ? row.weighted_adults : row.pct;
  const states = cycleRows.filter(row => row.state_fips !== "US").sort((a, b) => state.order === "name"
    ? a.label.localeCompare(b.label) : (value(b) ?? -1) - (value(a) ?? -1) || a.label.localeCompare(b.label));
  const allDetails = element("div");
  const updateAll = reliability(allDetails, states, count, focus);
  const allChart = element("div");
  panel.append(allChart, allDetails);
  chart(allChart, (node, width) => horizontal(node, width, states, {
    title: "Difficulty paying bills in the 50 states and D.C.", label: count ? units.count : units.hardship,
    reference: count ? undefined : national.pct, count, bar: true, onSelect: updateAll,
  }), true, true);
  panel.append(element("h4", "Trouble paying bills over the nine survey rounds"));
  chartGuide(panel, "Follow the percentage who had trouble paying from January to September 2024.",
    "Read left to right through the survey rounds. A higher dot means more adults had trouble paying. The break shows when the Census changed who it could reach. Move over a dot or open the table for exact values.");
  const fips = state.fips;
  const geography = [...new Set([fips, "US"])];
  legend(panel, geography.map(code => [names.get(code), code === "US" ? colors.green : colors.rust, true]));
  pythonChart(panel, node => plotlyChart(node, "Trouble paying bills over the nine survey rounds",
    async () => (await read("plotly", "figures")).history[fips]));
  const history = details(panel, "See the numbers for each survey round");
  table(history, ["Place", "Survey round", "Estimate", "Uncertainty range (%)", "Usable answers", "Effective sample size", "Missing or unusable"],
    data.filter(row => geography.includes(row.state_fips)).map(row =>
      [row.state_name, String(row.cycle), estimateText(row), ...estimateFields(row)]), "Trouble paying bills by survey round");
}

function surveyGroupView(panel, data, view) {
  const subtitle = names.get(state.fips) + " · " + dates(state.cycle);
  const control = element("div", "", "local-controls");
  let rows, label, description, instructions, heading, keys;
  if (view === "work") {
    heading = "Trouble paying bills by work and income";
    rows = workRows(selected(data));
    label = units.hardship;
    description = "See how often adults had trouble paying bills, grouped by their household’s 2023 income and whether they worked for pay or profit in the past week.";
    instructions = "Pick an income group and compare the two dots. A dot farther right means more adults had trouble paying. A row marked ‘Too little data’ has too few usable survey answers for a reliable estimate.";
    keys = workLegend;
  } else if (view === "social") {
    heading = "Loneliness and anxiety by difficulty paying bills";
    group(control, "Show", Object.entries(outcomes).slice(0, 2), state.social, "social");
    rows = socialRows(selected(data).filter(row => row.outcome === state.social));
    label = units.social;
    description = state.social === "lonely"
      ? "Compare how often adults said they usually or always felt lonely, depending on how hard it was to pay bills."
      : "Compare how many adults felt nervous, anxious or on edge more than half the days or nearly every day in the past two weeks.";
    instructions = "Compare the dots for the two groups. Farther right means more adults out of every 100 reported the experience. The thin lines show uncertainty for each group.";
    keys = socialLegend;
  } else {
    heading = "Loneliness and social support by age";
    group(control, "Show", [["lonely", outcomes.lonely], ["lack_support", outcomes.lack_support]], state.age, "age");
    if (state.fips !== "US") group(control, "Places shown", [[false, "U.S. only"], [true, "Compare selected state"]], state.ageState, "ageState");
    const codes = [...new Set(["US", ...(state.ageState ? [state.fips] : [])])];
    rows = ["18-34", "35-64", "65+"].flatMap(age => codes.flatMap(code => selected(data, code)
      .filter(row => row.group === age && row.outcome === state.age).map(row => ({
        ...row, key: row.group + code, label: row.group.replace("-", "–") + (codes.length > 1 ? (code === "US" ? " · U.S." : " · State") : ""),
        fullLabel: row.group.replace("-", "–") + " · " + row.state_name, color: code === "US" ? colors.green : colors.rust,
      }))));
    label = units.social;
    description = state.age === "lonely"
      ? "See how often adults in each age group said they usually or always felt lonely."
      : "See how many adults in each age group said they got the social and emotional support they needed only sometimes, rarely or never.";
    instructions = "Compare dots across the three age groups. A dot farther right means more adults reported the experience. Turn on the state comparison to see your state next to the U.S. for each age group.";
    keys = codes.map((code, index) => [names.get(code), index ? colors.rust : colors.green, true]);
  }
  const scope = view !== "age" ? subtitle : "United States" +
    (state.ageState && state.fips !== "US" ? " and " + names.get(state.fips) : "") + " · " + dates(state.cycle);
  scopeTitle(panel, heading, scope);
  if (control.childNodes.length) panel.append(control);
  chartGuide(panel, description, instructions);
  legend(panel, keys);
  const chartBlock = element("div");
  const detailBlock = element("div");
  panel.append(chartBlock, detailBlock);
  const onSelect = reliability(detailBlock, rows);
  pythonChart(chartBlock, node => plotlyChart(node, heading,
    async () => groupSpec((await read("plotly", "figures")).group, rows, label),
    index => onSelect(rows[index])));
}

function formatLabor(row, key, kind) {
  const value = row[key];
  if (kind === "percent") return percent(value);
  if (kind === "number") return (value > 0 ? "+" : "") + integer(value);
  if (kind === "decimal") return (value > 0 ? "+" : "") + value.toFixed(1);
  if (kind === "bool") return value ? "Yes" : "No";
  if (kind === "month") return value.split(";").map(code => month.format(new Date("2020-" + code + "-01"))).join(", ");
  if (kind === "band") return value.replace("+/-", "").replace(" pp", " percentage points");
  return value;
}

function laborView(panel, data, monthly) {
  const fips = state.fips;
  const focused = data.find(row => row.state_fips === fips);
  scopeTitle(panel, "How jobs and unemployment changed", "U.S. Bureau of Labor Statistics · 2019–2024");
  panel.append(element("h4", "Before, during and after the 2020 spike"));
  const trends = focused ? [focused] : [virginia, "27", "13"].map(code => data.find(row => row.state_fips === code));
  chartGuide(panel, focused ? "Compare " + focused.state_name + "’s full-year unemployment rates and see how high the monthly rate got in 2020."
    : "The U.S. selection shows the three states from the story so you can compare their full-year rates and see how high their monthly rates got in 2020.",
    "The connected marks are the 2019 and 2024 rates. Compare those first, then find the gold dot for the highest month in 2020. Farther right means higher unemployment.");
  const fullLegend = [...annualLegend, ["2020 full year", colors.gray, true], ["Highest month of 2020", colors.gold, true]];
  legend(panel, fullLegend);
  pythonChart(panel, node => plotlyChart(node, "Before, during and after the 2020 spike",
    async () => (await read("plotly", "figures")).benchmarks[fips]));
  if (focused) panel.append(element("p", "From 2019 to 2024 in " + focused.state_name + " · Change in people working " +
    formatLabor(focused, "employment_change_persons", "number") + " · Change in people working or looking for work " +
    formatLabor(focused, "labor_force_change_persons", "number"), "chart-note"));
  panel.append(element("h4", "Monthly unemployment"));
  chartGuide(panel, "Follow unemployment month by month, with seasonal patterns such as holiday hiring taken out.",
    "Read from left to right to follow time. A higher line means higher unemployment. Look for the jump in 2020. Move over the line or open the table for a specific month.");
  const lineColors = [colors.green, colors.rust, colors.gold];
  legend(panel, trends.map((row, index) => [row.state_name, lineColors[index], true]));
  pythonChart(panel, node => bokehChart(node, "Monthly unemployment rates from 2019 to 2024",
    async () => (await read("monthly-bokeh", "figures"))[fips]));
  const monthlyTable = details(panel, "See the unemployment rate for each month");
  const codes = trends.map(row => row.state_fips);
  const monthRows = monthly.filter(row => codes.includes(row.state_fips) && row.seasonal === "S");
  table(monthlyTable, ["Place", "Month", "Unemployment rate (%)"],
    monthRows.map(row => [row.state_name, row.date.slice(0, 7), percent(row.unemployment_rate_pct)]),
    "Seasonally adjusted monthly unemployment rates");

  panel.append(element("h4", "Compare all 50 states and D.C."),
    element("p", "In 21 of 51 places, the 2024 unemployment rate was the same as or lower than in 2019. Select a column title to sort, or use the menus to narrow the list. Scroll sideways to see more columns.", "chart-note"));
  const tableControls = element("div", "", "local-controls");
  const results = element("div");
  const flags = [
    ["all", "All 50 states and D.C."], ["published_rate_at_or_below_2019", "2024 rate at or below 2019"],
    ["exact_published_tie", "2019 and 2024 rates match"], ["band", "Within 0.1 percentage points"],
    ["rate_down_but_employment_down", "Rate and number working fell"], ["rate_down_but_labor_force_down", "Rate and labor force fell"],
  ];
  dropdown(tableControls, "Show places", flags, state.laborFilter, value => { state.laborFilter = value; refreshTable(); });
  const metrics = laborFields.filter(([, , kind]) => ["percent", "number", "decimal"].includes(kind)).map(([key, text]) => [key, text]);
  dropdown(tableControls, "Filter by a measure", metrics, state.rangeMetric, value => {
    state.rangeMetric = value;
    state.minimum = minimum.value = "";
    state.maximum = maximum.value = "";
    refreshTable();
  });
  function numberInput(title, prop) {
    const label = element("label", title);
    const input = element("input");
    input.type = "number";
    input.step = "any";
    input.value = state[prop];
    input.addEventListener("input", () => { state[prop] = input.value; refreshTable(); });
    label.append(input);
    tableControls.append(label);
    return input;
  }
  const minimum = numberInput("Minimum", "minimum"), maximum = numberInput("Maximum", "maximum");
  panel.append(tableControls, results);
  function refreshTable() {
    const { laborFilter, rangeMetric, laborSort, descending } = state;
    const rows = data.filter(row => (laborFilter === "all" ||
      (laborFilter === "band" ? row.rounding_band === "Within +/-0.1 pp" : row[laborFilter])) &&
      (state.minimum === "" || row[rangeMetric] >= Number(state.minimum)) &&
      (state.maximum === "" || row[rangeMetric] <= Number(state.maximum)));
    rows.sort((a, b) => {
      const first = a[laborSort], second = b[laborSort];
      const order = typeof first === "string" ? first.localeCompare(second) : Number(first) - Number(second);
      return (descending ? -order : order) || a.state_name.localeCompare(b.state_name);
    });
    results.replaceChildren(element("p", rows.length + " places shown", "chart-note"));
    if (!rows.length) {
      results.append(element("p", "No places match. Change the filter or clear the range."));
      return;
    }
    const headings = laborFields.map(([key, label]) => {
      const button = element("button", label);
      button.type = "button";
      button.onclick = () => {
        state.descending = state.laborSort === key ? !state.descending : false;
        state.laborSort = key;
        refreshTable();
        results.querySelector('[data-sort="' + key + '"]')?.focus();
      };
      button.dataset.sort = key;
      return { button, sort: key === laborSort ? (descending ? "descending" : "ascending") : null };
    });
    table(results, headings, rows.map(row => ({ selected: row.state_fips === state.fips,
      values: laborFields.map(([key, _, kind]) => formatLabor(row, key, kind)) })), "Sortable labor-market comparisons", true);
  }
  refreshTable();
  panel.append(element("p", "A percentage point is the difference between two percentages. For example, going from 2.8% to 2.9% is a rise of 0.1 percentage points.", "chart-note"));
}

function rank(values) {
  const sorted = values.map((value, index) => ({ value, index })).sort((a, b) => a.value - b.value);
  const rankings = [];
  for (let start = 0; start < sorted.length;) {
    let end = start + 1;
    while (end < sorted.length && sorted[end].value === sorted[start].value) end++;
    for (let i = start; i < end; i++) rankings[sorted[i].index] = (start + end + 1) / 2;
    start = end;
  }
  return rankings;
}

function spearman(rows) {
  const x = rank(rows.map(row => row.laus_aligned_unemployment_rate_pct)), y = rank(rows.map(row => row.pct));
  const mean = (rows.length + 1) / 2;
  let xy = 0, xx = 0, yy = 0;
  x.forEach((value, i) => {
    const a = value - mean, b = y[i] - mean;
    xy += a * b;
    xx += a * a;
    yy += b * b;
  });
  return xy / Math.sqrt(xx * yy);
}

function scatterView(panel, data) {
  const rows = data.filter(row => row.cycle === state.cycle).map(labelHardship).map(row => ({
    ...row, fullLabel: row.state_name + " · Unemployment " + percent(row.laus_aligned_unemployment_rate_pct),
  }));
  const rho = spearman(rows.filter(row => !row.suppressed));
  scopeTitle(panel, "Unemployment and trouble paying bills across states", "50 states and D.C. · " + dates(state.cycle));
  chartGuide(panel, "See whether places with higher unemployment also had more adults who struggled to pay bills around the same time.",
    "Each dot is a state or D.C. Farther right means higher unemployment. Higher up means more adults struggled to pay. Look for a pattern across the dots, or select one to see the numbers for that place.");
  if (state.fips !== "US") legend(panel, [[names.get(state.fips), colors.rust, true], ["Other places", colors.green, true]]);
  const chartBlock = element("div"), detailBlock = element("div");
  panel.append(chartBlock, detailBlock);
  const onSelect = reliability(detailBlock, rows, false, rows.find(row => row.state_fips === state.fips));
  chart(chartBlock, (node, width) => scatter(node, width, rows, {
    title: "Unemployment rates and trouble paying bills in each state and D.C.", onSelect, state: state.fips,
  }), true);
  const comparison = details(panel, "How closely do the two measures line up?");
  comparison.append(element("p", "The rank correlation is " + rho.toFixed(2) +
    " for these dates. It compares the order of places on the two measures. Close to 1 means the orders are similar, close to −1 means they’re reversed, and close to zero means the orders line up poorly.", "chart-note"));
  panel.append(element("p", "The unemployment rates are matched to roughly the same dates as the survey. This chart compares whole states, so it can’t tell us whether an individual adult who had trouble paying was also unemployed.", "chart-note"));
}

// Story-chart additions for the selected A1 and state-correlation layouts.
const d3Story = () => window.d3;

function storyCanvas(node, width, height, title) {
  const d3 = d3Story();
  const svg = d3.select(node).selectAll("svg").data([null]).join("svg")
    .attr("width", width).attr("height", height).attr("viewBox", [0, 0, width, height])
    .attr("role", "img").attr("aria-label", title);
  svg.selectAll("*").remove();
  return svg;
}

function storyFullBars(node, width, groups, title) {
  const d3 = d3Story(), rows = groups.flatMap(group => group.rows);
  const wide = width >= 560;
  const left = Math.min(Math.round(width * (wide ? .27 : .34)), 190);
  const bar = 20, pitch = 32, heading = 28, gap = 12;
  const x = d3.scaleLinear([0, 100], [left, width - 10]);
  const marks = []; let y = 4;
  for (const group of groups) {
    if (group.heading) { marks.push({ heading: group.heading, y: y + 13 }); y += heading; }
    for (const row of group.rows) { marks.push({ row, y: y + pitch / 2 }); y += pitch; }
    y += gap;
  }
  const axis = y - gap + 6;
  const svg = storyCanvas(node, width, axis + 38, title);
  for (const tick of [0, 25, 50, 75, 100]) {
    svg.append("line").attr("x1", x(tick)).attr("x2", x(tick)).attr("y1", 0).attr("y2", axis)
      .attr("stroke", tick === 0 || tick === 100 ? "#a7ada0" : "#dce1d7");
    svg.append("text").attr("class", "measure-label").attr("x", x(tick)).attr("y", axis + 16)
      .attr("text-anchor", tick === 0 ? "start" : tick === 100 ? "end" : "middle").text(tick + "%");
  }
  for (const mark of marks) {
    if (mark.heading) { svg.append("text").attr("class", "mark-label").attr("x", 0).attr("y", mark.y).text(mark.heading); continue; }
    const row = mark.row, g = svg.append("g").attr("transform", `translate(0,${mark.y})`);
    g.append("title").text(`${row.label}: ${row.pct.toFixed(1)}%, 90% range ${row.ci90_lower.toFixed(1)}–${row.ci90_upper.toFixed(1)}%`);
    g.append("text").attr("class", "chart-label").attr("x", left - 8).attr("y", 4).attr("text-anchor", "end").text(row.label);
    g.append("rect").attr("x", x(0)).attr("y", -bar / 2).attr("width", x(100) - x(0)).attr("height", bar).attr("fill", "#e5e8de");
    g.append("rect").attr("x", x(0)).attr("y", -bar / 2).attr("width", x(row.pct) - x(0)).attr("height", bar).attr("fill", row.color);
    g.append("line").attr("x1", x(row.ci90_lower)).attr("x2", x(row.ci90_upper)).attr("y1", 0).attr("y2", 0).attr("stroke", "#202820").attr("stroke-width", 2.5);
    g.append("line").attr("x1", x(row.ci90_lower)).attr("x2", x(row.ci90_lower)).attr("y1", -7).attr("y2", 7).attr("stroke", "#202820").attr("stroke-width", 1.5);
    g.append("line").attr("x1", x(row.ci90_upper)).attr("x2", x(row.ci90_upper)).attr("y1", -7).attr("y2", 7).attr("stroke", "#202820").attr("stroke-width", 1.5);
    g.append("text").attr("class", "mark-label").attr("x", x(row.pct)).attr("y", -bar / 2 - 5).attr("text-anchor", "middle").text(row.pct.toFixed(1) + "%");
  }
}

function storyStateGapRows(hardship, social, outcome) {
  const national = hardship.find(row => row.cycle === latest && row.state_fips === "US");
  const socialRows = social.filter(row => row.cycle === latest);
  return hardship.filter(row => row.cycle === latest && row.state_fips !== "US").map(place => {
    const trouble = socialRows.find(row => row.state_fips === place.state_fips && row.outcome === outcome && row.group === "Somewhat/very difficult");
    const noTrouble = socialRows.find(row => row.state_fips === place.state_fips && row.outcome === outcome && row.group === "Not at all/a little difficult");
    if (!trouble || !noTrouble || trouble.suppressed || noTrouble.suppressed) return null;
    return { code: place.state_fips, name: place.state_name, x: place.pct - national.pct, y: trouble.pct - noTrouble.pct,
      hardship: place.pct, trouble: trouble.pct, noTrouble: noTrouble.pct };
  }).filter(Boolean);
}

function storyDoubleScatter(node, width, rows, title, xDomain, yDomain) {
  const d3 = d3Story();
  const small = width < 560;
  const height = small ? 300 : 330;
  const left = small ? 48 : 54, right = width - 12, top = 16, bottom = height - 54;
  const svg = storyCanvas(node, width, height, title);
  const x = d3.scaleLinear(xDomain, [left, right]);
  const y = d3.scaleLinear(yDomain, [bottom, top]);
  svg.append("g").attr("class", "grid").attr("transform", `translate(${left},0)`).call(d3.axisLeft(y).ticks(5).tickSize(-(right-left)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", `translate(${left},0)`).call(d3.axisLeft(y).ticks(5).tickFormat(value => value + "%"));
  svg.append("g").attr("class", "axis").attr("transform", `translate(0,${bottom})`).call(d3.axisBottom(x).ticks(small ? 5 : 7).tickFormat(value => (value > 0 ? "+" : "") + value));
  svg.append("line").attr("class", "reference").attr("x1", x(0)).attr("x2", x(0)).attr("y1", top).attr("y2", bottom);
  svg.append("text").attr("class", "measure-label").attr("x", left).attr("y", 10).text("Social gap (percentage points)");
  svg.append("text").attr("class", "measure-label").attr("x", (left + right) / 2).attr("y", height - 8).attr("text-anchor", "middle").text("Hardship gap vs. U.S.");
  const named = new Set([virginia, "27", "13"]);
  const ordered = [...rows].sort((a, b) => named.has(a.code) - named.has(b.code));
  for (const row of ordered) {
    const highlight = named.has(row.code);
    const g = svg.append("g").attr("transform", `translate(${x(row.x)},${y(row.y)})`);
    g.append("title").text(`${row.name}: hardship ${row.hardship.toFixed(1)}%, social gap ${row.y.toFixed(1)} points (${row.trouble.toFixed(1)} vs. ${row.noTrouble.toFixed(1)}%)`);
    g.append("circle").attr("r", highlight ? 6.5 : 4).attr("fill", highlight ? (row.code === virginia ? colors.rust : colors.gold) : colors.green)
      .attr("opacity", highlight ? 1 : .65).attr("stroke", "#fffef9");
    if (highlight) g.append("text").attr("class", "dot-label").attr("x", 9).attr("y", -7).text(row.name);
  }
}

async function storyCharts() {
  const d3 = d3Story();
  const [hardship, work, social] = await Promise.all([
    read("hardship_overview"), read("work_income"), read("social_by_hardship")
  ]);
  const responsiveDraw = (id, draw) => {
    const node = document.getElementById(id);
    if (node) responsive(node, width => draw(node, width));
  };

  const latestSocial = social.filter(row => row.cycle === latest && row.state_fips === "US");
  const socialGroups = [["Somewhat/very difficult", "Struggled to pay", colors.rust], ["Not at all/a little difficult", "Little or no difficulty", colors.green]];
  const socialRows = [["lonely", "Felt lonely"], ["frequent_anxiety", "Felt anxious"]].map(([outcome, heading]) => ({
    heading, rows: socialGroups.map(([group, label, color]) => {
      const row = latestSocial.find(item => item.outcome === outcome && item.group === group);
      return { label, pct: row.pct, ci90_lower: row.ci90_lower, ci90_upper: row.ci90_upper, color };
    })
  }));
  responsiveDraw("lead-social-bars", (node, width) => storyFullBars(node, width, socialRows, "Social well-being by difficulty paying"));

  const workNational = work.filter(row => row.cycle === latest && row.state_fips === "US");
  const bands = [["Under $50k", "Under $50,000"], ["$50k-$99,999", "$50,000–$99,999"], ["$100k+", "$100,000 or more"]];
  const workRows = bands.map(([band, heading]) => ({
    heading: "Household income: " + heading,
    rows: [["Worked in last 7 days", "Worked", colors.green], ["Did not work in last 7 days", "Did not work", colors.gray]].map(([status, label, color]) => {
      const row = workNational.find(item => item.group === status + " / " + band);
      return { label, pct: row.pct, ci90_lower: row.ci90_lower, ci90_upper: row.ci90_upper, color };
    })
  }));
  responsiveDraw("work-a1", (node, width) => storyFullBars(node, width, workRows, "Trouble paying by work and income"));

  const lonely = storyStateGapRows(hardship, social, "lonely");
  const anxiety = storyStateGapRows(hardship, social, "frequent_anxiety");
  const xValues = [...lonely, ...anxiety].map(row => row.x);
  const yValues = [...lonely, ...anxiety].map(row => row.y);
  const xExtent = d3.extent(xValues);
  const yExtent = d3.extent(yValues);
  const xDomain = [Math.floor(Math.min(-12, xExtent[0]) / 5) * 5, Math.ceil(Math.max(12, xExtent[1]) / 5) * 5];
  const yDomain = [0, Math.ceil(Math.max(yExtent[1], 30) / 5) * 5];
  responsiveDraw("lead-scatter-lonely", (node, width) => storyDoubleScatter(node, width, lonely, "Loneliness gap by state", xDomain, yDomain));
  responsiveDraw("lead-scatter-anxiety", (node, width) => storyDoubleScatter(node, width, anxiety, "Anxiety gap by state", xDomain, yDomain));
}
const views = {
  hardship: ["hardship_overview", ["EXPNS_DIF"]],
  work: ["work_income", ["EXPNS_DIF", "ANYWORK", "INCOME"]],
  social: ["social_by_hardship", ["EXPNS_DIF", "SOCIAL2", "ANXIOUS"]],
  age: ["age_social", ["SOCIAL2", "SOCIAL1"]],
  labor: ["labor_market", []],
  scatter: ["unemployment_hardship_scatter", ["EXPNS_DIF"]],
};

async function render(focusTag) {
  const version = ++renderVersion, view = state.view;
  const panel = select("panel");
  const [file, variables] = views[view];
  select("cycle").disabled = view === "labor";
  select("selection").textContent = names.get(state.fips) + " · " +
    (view === "labor" ? "Jobs and unemployment, 2019–2024" : "Round " + state.cycle + " · " + dates(state.cycle));
  panel.setAttribute("aria-busy", "true");
  try {
    const [data, extra] = await Promise.all([
      read(file), read(view === "labor" ? "monthly_unemployment" : "missingness"),
    ]);
    if (version !== renderVersion) return;
    cleanup.forEach(stop => stop());
    cleanup = [];
    panel.replaceChildren();
    if (view === "hardship") hardshipView(panel, data);
    else if (view === "labor") laborView(panel, data, extra);
    else if (view === "scatter") scatterView(panel, data);
    else surveyGroupView(panel, data, view);
    if (variables.length) surveyContext(panel, extra, variables);
    if (focusTag) panel.querySelector('[data-focus="' + focusTag + '"]')?.focus();
  } catch (error) {
    if (version !== renderVersion) return;
    const retry = element("button", "Try again", "retry");
    retry.type = "button";
    retry.onclick = () => render();
    panel.replaceChildren(element("p", "We couldn’t open this view’s data.", "load-error"), retry);
    console.error(error);
  } finally {
    if (version === renderVersion) panel.setAttribute("aria-busy", "false");
  }
}

async function explorer() {
  const [hardship, periods] = await Promise.all([read("hardship_overview"), read("cycles")]);
  cycles = periods;
  names = new Map(hardship.map(row => [row.state_fips, row.state_name]));
  const codes = [...names].sort((a, b) => a[0] === "US" ? -1 : b[0] === "US" ? 1 : a[1].localeCompare(b[1]));
  options(select("state"), codes, state.fips);
  options(select("cycle"), cycles.map(row => [row.cycle, "Round " + row.cycle + " · " + dates(row.cycle)]), state.cycle);
  select("state").disabled = false;
  select("cycle").disabled = false;
  select("state").onchange = event => { state.fips = event.target.value; render(); };
  select("cycle").onchange = event => { state.cycle = Number(event.target.value); render(); };
  for (const button of document.querySelectorAll("[data-view]")) {
    button.onclick = () => {
      state.view = button.dataset.view;
      document.querySelectorAll("[data-view]").forEach(item => item.setAttribute("aria-pressed", item === button));
      render();
    };
  }
  await render();
}

explorer().catch(error => {
  select("panel").setAttribute("aria-busy", "false");
  select("panel").replaceChildren(element("p", "We couldn’t load the explorer. Reload the page to try again.", "load-error"));
  console.error(error);
});

storyCharts().catch(error => console.error("Could not draw the story charts", error));
