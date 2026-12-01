import { colors, connected, horizontal, integer, lineChart, percent, responsive, scatter } from "./charts.js";

const select = id => document.getElementById(id);
const files = new Map();
const latest = 9;
const virginia = "51";
const outcomes = {
  lonely: "Frequent loneliness",
  frequent_anxiety: "Frequent anxiety symptoms",
  lack_support: "Lack of needed support",
};
const units = {
  hardship: "Adults reporting hardship (%)",
  social: "Adults reporting this experience (%)",
  count: "Weighted number of adults",
};
const workLegend = [["Worked in the last seven days", colors.green], ["Did not work in the last seven days", colors.gray]];
const socialLegend = [["Somewhat or very difficult", colors.rust], ["Little or no difficulty", colors.green]];
const annualLegend = [["2019 annual (unadjusted)", colors.green, true], ["2024 annual (unadjusted)", colors.rust]];
const intervalNote = "The 90% intervals show sampling uncertainty. Survey coverage, missing answers and measurement can also affect estimates.";
const state = {
  view: "hardship", fips: virginia, cycle: latest, unit: "percent", order: "estimate",
  social: "lonely", age: "lonely", ageState: false, laborFilter: "all",
  laborSort: "state_name", descending: false, rangeMetric: "rate_2024_pct", minimum: "", maximum: "",
};
const laborFields = [
  ["state_name", "Jurisdiction", "name"],
  ["rate_2019_pct", "2019 annual (%)", "percent"],
  ["rate_2020_annual_pct", "2020 annual (%)", "percent"],
  ["rate_2024_pct", "2024 annual (%)", "percent"],
  ["change_2019_2024_pp", "Rate change (pp)", "decimal"],
  ["peak_2020_monthly_sa_pct", "2020 monthly peak (%, adjusted)", "percent"],
  ["peak_2020_months", "Peak month(s)", "month"],
  ["employment_change_persons", "Employment change (people)", "number"],
  ["employment_change_pct", "Employment change (%)", "decimal"],
  ["labor_force_change_persons", "Labor-force change (people)", "number"],
  ["labor_force_change_pct", "Labor-force change (%)", "decimal"],
  ["published_rate_at_or_below_2019", "2024 rate at or below 2019", "bool"],
  ["exact_published_tie", "Exact published tie", "bool"],
  ["rounding_band", "±0.1-point band", "band"],
  ["rate_down_but_employment_down", "Rate and employment fell", "bool"],
  ["rate_down_but_labor_force_down", "Rate and labor force fell", "bool"],
];
const fieldNames = { EXPNS_DIF: "Expense difficulty", SOCIAL2: "Loneliness", SOCIAL1: "Social support",
  ANXIOUS: "Anxiety symptoms", ANYWORK: "Recent work", INCOME: "2023 household income" };
const date = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
let cycles, names, renderVersion = 0, cleanup = [];

function read(name) {
  if (!files.has(name)) {
    const promise = fetch("./data/" + name + ".json").then(response => {
      if (!response.ok) throw new Error("Could not load " + name);
      return response.json();
    }).catch(error => { files.delete(name); throw error; });
    files.set(name, promise);
  }
  return files.get(name);
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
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
    frame.setAttribute("aria-label", "Scrollable chart of all jurisdictions");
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
  if (row.suppressed) return "Suppressed (" + row.suppression_reason + ")";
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
    const [ci, valid, effective, missing] = estimateFields(row);
    const heading = element("strong", (row.fullLabel ?? row.label) + " · " + estimateText(row, count));
    box.replaceChildren(heading, element("p", [
      count ? "Weighted point estimate" : "90% interval " + ci,
      "Valid answers " + valid, "Effective sample " + effective, "Missing answers " + missing,
    ].join(" · ")));
  }
  if (initial ?? rows[0]) describe(initial ?? rows[0]);
  else box.textContent = "No estimates for this selection.";
  const list = details(target, "Estimate details");
  table(list, ["Place or group", count ? "Weighted adults" : "Estimate", "90% interval for percent", "Valid answers", "Effective sample", "Missing answers"],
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
  const short = ["Under $50k", "$50k–<$100k", "$100k+"];
  return bands.flatMap((band, index) => ["Worked in last 7 days", "Did not work in last 7 days"].flatMap((work, i) => {
    const row = rows.find(row => row.group === work + " / " + band);
    return row ? [{ ...row, key: row.group, label: short[index] + " · " + (i ? "No work" : "Worked"),
      fullLabel: work + " · " + band, color: i ? colors.gray : colors.green }] : [];
  }));
}

function socialRows(rows, showOutcome = false) {
  return rows.map(row => {
    const hardship = row.group === "Somewhat/very difficult";
    const label = showOutcome ? (row.outcome === "lonely" ? "Loneliness" : "Anxiety") + (hardship ? " · Hardship" : " · Little or none")
      : hardship ? "Somewhat or very difficult" : "Little or no difficulty";
    return { ...row, key: row.group + row.outcome, label, color: hardship ? colors.rust : colors.green };
  }).sort((a, b) => Number(b.color === colors.rust) - Number(a.color === colors.rust));
}

function scopeTitle(panel, title, subtitle) {
  panel.append(element("h3", title), element("p", subtitle, "figure-sub"));
}

function surveyContext(panel, dictionary, missingRows, variables) {
  panel.append(element("p", dictionary.cycle8_note, "survey-note"), element("p", intervalNote, "chart-note"));
  const list = details(panel, "Missing answers nationwide in this cycle");
  const rows = missingRows.filter(row => row.cycle === state.cycle && variables.includes(row.variable));
  table(list, ["Survey question", "Missing or invalid", "Share of cycle records"],
    rows.map(row => [fieldNames[row.variable], integer(row.invalid_n), percent(row.invalid_pct)]), "Missing survey answers");
  list.append(element("p", "Source: U.S. Census Bureau, Household Pulse Survey.", "chart-note"));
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
  group(control, "Measure", [["percent", "Percent of adults"], ["adults", "Estimated adults"]], state.unit, "unit");
  panel.append(control);
  const current = focus === national ? [national] : [focus, national];
  const comparison = element("div");
  panel.append(comparison);
  const detailBlock = element("div");
  const onSelect = reliability(detailBlock, current, count, focus);
  chart(comparison, (node, width) => horizontal(node, width, current, {
    title: "Selected jurisdiction and national hardship estimates", label: count ? units.count : units.hardship,
    onSelect, count, bar: true, domain: count ? undefined : 55,
  }), true);
  panel.append(detailBlock, element("p", count
    ? "These totals describe the estimated number of adults reporting hardship. The U.S. total includes each state."
    : "The national estimate includes respondents from each state. Small differences between the estimates may reflect sampling uncertainty.", "chart-note"));

  const orderControls = element("div", "", "local-controls");
  const ordering = dropdown(orderControls, "Order jurisdictions", [["estimate", "Highest estimate first"], ["name", "By name"]], state.order,
    value => { state.order = value; render("order"); });
  ordering.dataset.focus = "order";
  panel.append(element("h4", "All 50 states and D.C."), element("p", count ? units.count : units.hardship, "chart-note"), orderControls);
  const value = row => count ? row.weighted_adults : row.pct;
  const states = cycleRows.filter(row => row.state_fips !== "US").sort((a, b) => state.order === "name"
    ? a.label.localeCompare(b.label) : (value(b) ?? -1) - (value(a) ?? -1) || a.label.localeCompare(b.label));
  if (!count) panel.append(element("p", "The dashed line marks the U.S. estimate.", "chart-note"));
  const allDetails = element("div");
  const updateAll = reliability(allDetails, states, count, focus);
  const allChart = element("div");
  panel.append(allChart, allDetails);
  chart(allChart, (node, width) => horizontal(node, width, states, {
    title: "Hardship estimates for the 50 states and D.C.", label: count ? units.count : units.hardship,
    reference: count ? undefined : national.pct, count, bar: true, onSelect: updateAll,
  }), true, true);
  panel.append(element("p", "Ordering follows the point estimates. The intervals do not establish a ranking.", "chart-note"));
  panel.append(element("h4", "Share reporting hardship across survey cycles"));
  const geography = [...new Set([state.fips, "US"])];
  const series = geography.map((code, index) => ({
    color: index || code === "US" ? colors.green : colors.rust,
    points: data.filter(row => row.state_fips === code).sort((a, b) => a.cycle - b.cycle)
      .map(row => ({ x: row.cycle, y: row.pct })),
  }));
  legend(panel, geography.map((code, i) => [names.get(code), series[i].color, true]));
  chart(panel, (node, width) => lineChart(node, width, series, {
    title: "Share of adults reporting hardship across cycles", label: units.hardship, breakAt: 8,
  }), true);
}

function surveyGroupView(panel, data, view) {
  const subtitle = names.get(state.fips) + " · " + dates(state.cycle);
  const control = element("div", "", "local-controls");
  let rows, label, description, heading, keys;
  if (view === "work") {
    heading = "Hardship by recent work and household income";
    rows = workRows(selected(data));
    label = units.hardship;
    description = "Income is for the household in 2023. Recent work covers paid or profit-making work in the last seven days.";
    keys = workLegend;
  } else if (view === "social") {
    heading = "Loneliness and anxiety by expense difficulty";
    group(control, "Experience", Object.entries(outcomes).slice(0, 2), state.social, "social");
    rows = socialRows(selected(data).filter(row => row.outcome === state.social));
    label = units.social;
    description = state.social === "lonely"
      ? "Frequent loneliness means feeling lonely usually or always. The intervals describe each group’s estimate. The group difference was not tested."
      : "Frequent anxiety symptoms means feeling nervous, anxious or on edge more than half the days or nearly every day in the previous two weeks.";
    keys = socialLegend;
  } else {
    heading = "Loneliness and social support by age";
    group(control, "Experience", [["lonely", outcomes.lonely], ["lack_support", outcomes.lack_support]], state.age, "age");
    if (state.fips !== "US") group(control, "Geography shown", [[false, "U.S. only"], [true, "Compare selected state"]], state.ageState, "ageState");
    const codes = [...new Set(["US", ...(state.ageState ? [state.fips] : [])])];
    rows = ["18-34", "35-64", "65+"].flatMap(age => codes.flatMap(code => selected(data, code)
      .filter(row => row.group === age && row.outcome === state.age).map(row => ({
        ...row, key: row.group + code, label: row.group.replace("-", "–") + (codes.length > 1 ? (code === "US" ? " · U.S." : " · State") : ""),
        fullLabel: row.group.replace("-", "–") + " · " + row.state_name, color: code === "US" ? colors.green : colors.rust,
      }))));
    label = units.social;
    description = "The age groups are approximate. The national pattern gives readers a point of comparison. State estimates can be too thin to show.";
    keys = codes.map((code, index) => [names.get(code), index ? colors.rust : colors.green, true]);
  }
  const scope = view !== "age" ? subtitle : "United States" +
    (state.ageState && state.fips !== "US" ? " and " + names.get(state.fips) : "") + " · " + dates(state.cycle);
  scopeTitle(panel, heading, scope);
  if (control.childNodes.length) panel.append(control);
  panel.append(element("p", description, "chart-note"));
  legend(panel, keys);
  const chartBlock = element("div");
  const detailBlock = element("div");
  panel.append(chartBlock, detailBlock);
  const onSelect = reliability(detailBlock, rows);
  chart(chartBlock, (node, width) => horizontal(node, width, rows, {
    title: heading, label, onSelect, left: view === "social" ? 172 : 153,
  }), true);
}

function formatLabor(row, key, kind) {
  const value = row[key];
  if (kind === "percent") return percent(value);
  if (kind === "number") return (value > 0 ? "+" : "") + integer(value);
  if (kind === "decimal") return (value > 0 ? "+" : "") + value.toFixed(1);
  if (kind === "bool") return value ? "Yes" : "No";
  if (kind === "month") return value.split(";").map(code => month.format(new Date("2020-" + code + "-01"))).join(", ");
  if (kind === "band") return value.replace("+/-", "±");
  return value;
}

function laborView(panel, data, monthly) {
  const focused = data.find(row => row.state_fips === state.fips);
  scopeTitle(panel, "How state labor markets changed", "BLS Local Area Unemployment Statistics · 2019–2024");
  panel.append(element("p", "Published rates were at or below the 2019 rate in 21 of 51 jurisdictions. Use the table to compare that benchmark with changes in employment and the labor force.", "chart-note"));
  const trends = focused ? [focused] : data.filter(row => ["22", "24", virginia].includes(row.state_fips));
  const fullLegend = [...annualLegend, ["2020 annual (unadjusted)", colors.gray, true], ["2020 monthly peak (adjusted)", colors.gold, true]];
  legend(panel, fullLegend);
  chart(panel, (node, width) => connected(node, width, trends, {
    title: "Annual unemployment benchmarks and the 2020 monthly peak", full: true,
  }), true);
  if (focused) panel.append(element("p", focused.state_name + " · Employment change " +
    formatLabor(focused, "employment_change_persons", "number") + " people · Labor-force change " +
    formatLabor(focused, "labor_force_change_persons", "number") + " people.", "chart-note"));
  panel.append(element("h4", "Monthly unemployment"));
  const lineColors = [colors.green, colors.rust, colors.gold];
  const series = trends.map((row, index) => ({ color: lineColors[index], points: monthly
    .filter(point => point.state_fips === row.state_fips && point.seasonal === "S")
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(point => ({ x: new Date(point.date), y: point.unemployment_rate_pct })) }));
  legend(panel, trends.map((row, index) => [row.state_name, lineColors[index], true]));
  chart(panel, (node, width) => lineChart(node, width, series, {
    title: "Monthly unemployment rates from 2019 to 2024", label: "Unemployment rate (%, adjusted)", dates: true,
  }), true);

  panel.append(element("h4", "Compare all jurisdictions"));
  const tableControls = element("div", "", "local-controls");
  const results = element("div");
  const flags = [
    ["all", "All jurisdictions"], ["published_rate_at_or_below_2019", "2024 rate at or below 2019"],
    ["exact_published_tie", "Exact published ties"], ["band", "Within ±0.1 percentage points"],
    ["rate_down_but_employment_down", "Rate and employment fell"], ["rate_down_but_labor_force_down", "Rate and labor force fell"],
  ];
  dropdown(tableControls, "Show jurisdictions", flags, state.laborFilter, value => { state.laborFilter = value; refreshTable(); });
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
    results.replaceChildren(element("p", rows.length + " jurisdictions shown", "chart-note"));
    if (!rows.length) {
      results.append(element("p", "No jurisdictions match. Change the filter or clear the range."));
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
  panel.append(element("p", "The ±0.1-point band describes how close published rates are. The at-or-below benchmark compares the published rates directly. Source: U.S. Bureau of Labor Statistics.", "chart-note"));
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
    ...row, fullLabel: row.state_name + " · Aligned unemployment " + percent(row.laus_aligned_unemployment_rate_pct),
  }));
  const rho = spearman(rows.filter(row => !row.suppressed));
  scopeTitle(panel, "Unemployment and hardship across states", "50 states and D.C. · " + dates(state.cycle));
  panel.append(element("p", "Each dot is one jurisdiction. The rank correlation is " + rho.toFixed(2) +
    " for this cycle. Values near zero indicate little consistency in the ordering across the two measures.", "chart-note"));
  const chartBlock = element("div"), detailBlock = element("div");
  panel.append(chartBlock, detailBlock);
  const onSelect = reliability(detailBlock, rows, false, rows.find(row => row.state_fips === state.fips));
  chart(chartBlock, (node, width) => scatter(node, width, rows, {
    title: "Aligned unemployment and weighted hardship by jurisdiction", onSelect, state: state.fips,
  }), true);
  panel.append(element("p", "This is an exploratory comparison between statewide measures. Survey dates and monthly labor data were aligned approximately. Sources: Census HPS and BLS LAUS.", "chart-note"));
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
    (view === "labor" ? "Labor-market data, 2019–2024" : "Cycle " + state.cycle + " · " + dates(state.cycle));
  panel.setAttribute("aria-busy", "true");
  try {
    const [data, dictionary, extra] = await Promise.all([
      read(file), read("site_data_dictionary"), read(view === "labor" ? "monthly_unemployment" : "missingness"),
    ]);
    if (version !== renderVersion) return;
    cleanup.forEach(stop => stop());
    cleanup = [];
    panel.replaceChildren();
    if (view === "hardship") hardshipView(panel, data);
    else if (view === "labor") laborView(panel, data, extra);
    else if (view === "scatter") scatterView(panel, data);
    else surveyGroupView(panel, data, view);
    if (variables.length) surveyContext(panel, dictionary, extra, variables);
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
  options(select("cycle"), cycles.map(row => [row.cycle, "Cycle " + row.cycle + " · " + dates(row.cycle)]), state.cycle);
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

function story(id, file, draw, keys) {
  const node = select(id);
  const paint = async () => {
    try {
      const data = await read(file);
      if (keys) legend(node.parentElement, keys, node);
      responsive(node, width => draw(node, width, data));
    } catch (error) {
      node.replaceChildren(element("p", "The chart could not load. The finding is included in the caption.", "load-error"));
      console.error(error);
    }
  };
  if (id === "story-hardship") paint();
  else {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      paint();
    }, { rootMargin: "280px" });
    observer.observe(node.closest("figure"));
  }
}

story("story-hardship", "hardship_overview", (node, width, data) => {
  const rows = [...selected(data, "US", latest), ...selected(data, virginia, latest)].map(labelHardship);
  horizontal(node, width, rows, { title: "37.1% nationwide and 34.8% in Virginia", label: units.hardship,
    domain: 55, bar: true, short: true });
});
story("story-work", "work_income", (node, width, data) => horizontal(node, width, workRows(selected(data, "US", latest)),
  { title: "Expense difficulty by recent work and 2023 household income", label: units.hardship, left: 153, domain: 65 }), workLegend);
story("story-labor", "labor_market", (node, width, data) => connected(node, width,
  ["51", "22", "24"].map(code => data.find(row => row.state_fips === code)),
  { title: "2019 and 2024 annual unemployment rates for Virginia, Louisiana, and Maryland" }), annualLegend);
story("story-social", "social_by_hardship", (node, width, data) => {
  const rows = ["lonely", "frequent_anxiety"].flatMap(outcome =>
    socialRows(selected(data, "US", latest).filter(row => row.outcome === outcome), true));
  horizontal(node, width, rows, { title: "National loneliness and anxiety symptoms by hardship group",
    label: units.social, left: 165, domain: 34 });
}, socialLegend);
explorer().catch(error => {
  select("panel").setAttribute("aria-busy", "false");
  select("panel").replaceChildren(element("p", "We couldn’t load the explorer. Reload the page to try again.", "load-error"));
  console.error(error);
});
