const d3 = window.d3;
export const colors = { green: "#28594d", rust: "#9a432f", gray: "#818c7d", gold: "#8a661e" };
export const percent = value => Number.isFinite(value) ? value.toFixed(1) + "%" : "—";
export const integer = value => Number.isFinite(value) ? Math.round(value).toLocaleString("en-US") : "—";
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });

function canvas(node, width, height, title, onSelect) {
  const svg = d3.select(node).selectAll("svg").data([null]).join("svg")
    .attr("width", width).attr("height", height).attr("viewBox", [0, 0, width, height])
    .attr("role", onSelect ? "group" : "img").attr("aria-label", title);
  svg.selectAll("*").remove();
  return svg;
}

function activate(selection, onSelect, description) {
  selection.append("title").text(description);
  if (!onSelect) return;
  selection.attr("class", "interactive-mark").attr("tabindex", 0).attr("role", "button")
    .attr("aria-label", description)
    .on("focus", (_, row) => onSelect(row))
    .on("click", (_, row) => onSelect(row))
    .on("keydown", (event, row) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        onSelect(row);
      }
    });
}

export function responsive(node, draw) {
  let last = 0;
  const paint = () => {
    const width = Math.floor(node.clientWidth);
    if (width && width !== last) {
      last = width;
      draw(width);
    }
  };
  const observer = new ResizeObserver(paint);
  observer.observe(node);
  paint();
  return () => observer.disconnect();
}

function axes(svg, x, height, width, left, label, format) {
  const ticks = width < 450 ? 4 : 7;
  svg.append("g").attr("class", "grid").attr("transform", "translate(0," + (height - 49) + ")")
    .call(d3.axisBottom(x).ticks(ticks).tickSize(-(height - 60)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", "translate(0," + (height - 49) + ")")
    .call(d3.axisBottom(x).ticks(ticks).tickFormat(format).tickSizeOuter(0));
  svg.append("text").attr("class", "measure-label").attr("x", (left + width) / 2)
    .attr("y", height - 6).attr("text-anchor", "middle").text(label);
}

export function horizontal(node, width, rows, settings) {
  const { title, label, onSelect, count = false, bar = false, reference, domain, short = false } = settings;
  const left = short ? 12 : Math.min(width * .47, settings.left ?? 181);
  const right = 15;
  const rowHeight = short ? 63 : 32;
  const height = rows.length * rowHeight + 61;
  const svg = canvas(node, width, height, title, onSelect);
  const value = row => count ? row.weighted_adults : row.pct;
  const format = count ? number => compact.format(number) : number => number + "%";
  const y = d3.scalePoint().domain(rows.map(row => row.key)).range([11 + rowHeight / 2, height - 50 - rowHeight / 2]);
  const shown = rows.filter(row => Number.isFinite(value(row)));
  const maximum = d3.max(shown, row => Math.max(value(row), count ? 0 : row.ci90_upper ?? 0)) ?? 0;
  const x = d3.scaleLinear().domain([0, domain ?? Math.max(count ? 1 : 10, maximum, reference ?? 0) * 1.12])
    .nice().range([left, width - right]);
  axes(svg, x, height, width, left, label, format);
  if (Number.isFinite(reference)) {
    svg.append("line").attr("class", "reference").attr("x1", x(reference)).attr("x2", x(reference))
      .attr("y1", 8).attr("y2", height - 49);
  }
  const marks = svg.selectAll("g.row-mark").data(rows, row => row.key).join("g")
    .attr("transform", row => "translate(0," + y(row.key) + ")");
  marks.append("rect").attr("x", 0).attr("y", -rowHeight / 2)
    .attr("width", width).attr("height", rowHeight).attr("fill", "transparent");
  marks.append("text").attr("class", short ? "mark-label" : "chart-label")
    .attr("x", short ? left : left - 7).attr("y", short ? -15 : 4)
    .attr("text-anchor", short ? "start" : "end").text(row => row.label);
  const valid = marks.filter(row => Number.isFinite(value(row)));
  if (bar) {
    valid.append("rect").attr("class", "focus-target").attr("x", x(0)).attr("y", short ? -4 : -7)
      .attr("height", short ? 18 : 14).attr("width", row => Math.max(1, x(value(row)) - x(0)))
      .attr("fill", row => row.color ?? colors.green);
  }
  valid.filter(row => !count && Number.isFinite(row.ci90_lower)).append("line")
    .attr("x1", row => x(row.ci90_lower)).attr("x2", row => x(row.ci90_upper))
    .attr("y1", short ? 5 : 0).attr("y2", short ? 5 : 0).attr("stroke", "#242b25").attr("stroke-width", 2);
  if (!bar) {
    valid.append("circle").attr("class", "focus-target").attr("cx", row => x(value(row))).attr("r", 5.4)
      .attr("fill", row => row.color ?? colors.green).attr("stroke", "#fffef9");
  }
  if (short) {
    valid.append("text").attr("class", "mark-label").attr("x", row =>
      Math.min(width - 45, x(Math.max(value(row), count ? 0 : row.ci90_upper ?? 0)) + 8))
      .attr("y", 11).text(row => count ? integer(value(row)) : percent(value(row)));
  }
  marks.filter(row => !Number.isFinite(value(row))).append("text").attr("class", "measure-label focus-target")
    .attr("x", left + 5).attr("y", 4).text(row => row.suppressed ? "Suppressed" : "Unavailable");
  activate(marks, onSelect, row => row.label + ", " +
    (row.suppressed ? "suppressed, " + row.suppression_reason : count ? integer(value(row)) + " adults" : percent(value(row))));
}

export function connected(node, width, rows, settings) {
  const left = width < 475 ? 96 : 145;
  const height = Math.max(1, rows.length) * 43 + 62;
  const svg = canvas(node, width, height, settings.title);
  const domain = d3.max(rows, row => settings.full
    ? Math.max(row.rate_2019_pct, row.rate_2024_pct, row.peak_2020_monthly_sa_pct, row.rate_2020_annual_pct)
    : Math.max(row.rate_2019_pct, row.rate_2024_pct)) ?? 5;
  const x = d3.scaleLinear().domain([0, domain * 1.09]).nice().range([left, width - 17]);
  const y = d3.scalePoint().domain(rows.map(row => row.state_fips)).range([34, height - 71]);
  axes(svg, x, height, width, left, "Unemployment rate (%)", value => value + "%");
  const groups = svg.selectAll("g.jurisdiction").data(rows, row => row.state_fips).join("g")
    .attr("transform", row => "translate(0," + y(row.state_fips) + ")");
  groups.append("text").attr("class", "chart-label").attr("x", left - 7).attr("y", 4).attr("text-anchor", "end")
    .text(row => width < 475 && row.state_name === "District of Columbia" ? "D.C." : row.state_name);
  groups.append("line").attr("x1", row => x(row.rate_2019_pct)).attr("x2", row => x(row.rate_2024_pct))
    .attr("stroke", "#5c6559").attr("stroke-width", 2);
  const fields = [
    ["rate_2019_pct", colors.green, "2019 annual", false],
    ["rate_2024_pct", colors.rust, "2024 annual", true],
  ];
  if (settings.full) fields.push(["rate_2020_annual_pct", colors.gray, "2020 annual", false],
    ["peak_2020_monthly_sa_pct", colors.gold, "2020 monthly peak", false]);
  groups.selectAll(".labor-point").data(row => fields.map(([key, color, label, square]) =>
    ({ key, color, label, square, value: row[key] })), row => row.key).join("path")
    .attr("class", "labor-point").attr("transform", row => "translate(" + x(row.value) + ",0)")
    .attr("d", row => d3.symbol(row.square ? d3.symbolSquare : d3.symbolCircle, 80)())
    .attr("fill", row => row.color).attr("stroke", "#fffef9").append("title")
    .text(row => row.label + " " + percent(row.value));
}

export function scatter(node, width, rows, settings) {
  const height = 312, left = 49, right = width - 16, bottom = height - 48;
  const svg = canvas(node, width, height, settings.title, settings.onSelect);
  const data = rows.filter(row => !row.suppressed && Number.isFinite(row.pct));
  const x = d3.scaleLinear().domain([0, d3.max(data, row => row.laus_aligned_unemployment_rate_pct) * 1.06])
    .nice().range([left, right]);
  const y = d3.scaleLinear().domain([0, d3.max(data, row => row.pct) * 1.07]).nice().range([bottom, 26]);
  svg.append("g").attr("class", "grid").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickSize(-(right - left)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickFormat(number => number + "%"));
  svg.append("g").attr("class", "axis").attr("transform", "translate(0," + bottom + ")")
    .call(d3.axisBottom(x).ticks(6).tickFormat(number => number + "%"));
  svg.append("text").attr("class", "measure-label").attr("x", left).attr("y", 14).text("Adults reporting hardship (%)");
  svg.append("text").attr("class", "measure-label").attr("x", (left + right) / 2).attr("y", height - 7)
    .attr("text-anchor", "middle").text("Aligned unemployment rate (%)");
  const dots = svg.selectAll("g.state-mark").data(data, row => row.state_fips).join("g")
    .attr("transform", row => "translate(" + x(row.laus_aligned_unemployment_rate_pct) + "," + y(row.pct) + ")");
  dots.append("circle").attr("r", 12).attr("fill", "transparent");
  dots.append("circle").attr("class", "focus-target").attr("r", row => row.state_fips === settings.state ? 7 : 4.1)
    .attr("fill", row => row.state_fips === settings.state ? colors.rust : colors.green)
    .attr("stroke", "#fffef9").attr("opacity", row => row.state_fips === settings.state ? 1 : .77);
  dots.filter(row => row.state_fips === settings.state).raise();
  activate(dots, settings.onSelect, row => row.state_name + ", hardship " + percent(row.pct) +
    ", unemployment " + percent(row.laus_aligned_unemployment_rate_pct));
}

export function lineChart(node, width, series, settings) {
  const height = 265, left = 48, right = width - 16, bottom = height - 43;
  const svg = canvas(node, width, height, settings.title);
  const data = series.flatMap(line => line.points);
  const x = settings.dates ? d3.scaleUtc() : d3.scaleLinear();
  x.domain(d3.extent(data, row => row.x)).range([left, right]);
  const y = d3.scaleLinear().domain([0, (d3.max(data, row => row.y) ?? 1) * 1.13]).nice().range([bottom, 32]);
  svg.append("g").attr("class", "grid").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickSize(-(right - left)).tickFormat(() => ""));
  svg.append("g").attr("class", "axis").attr("transform", "translate(" + left + ",0)")
    .call(d3.axisLeft(y).ticks(5).tickFormat(value => value + "%"));
  const timeAxis = d3.axisBottom(x);
  if (settings.dates) timeAxis.ticks(d3.utcYear.every(width < 480 ? 2 : 1)).tickFormat(d3.utcFormat("%Y"));
  else timeAxis.tickValues([1, 2, 3, 4, 5, 6, 7, 8, 9]).tickFormat(d3.format("d"));
  svg.append("g").attr("class", "axis").attr("transform", "translate(0," + bottom + ")").call(timeAxis);
  svg.append("text").attr("class", "measure-label").attr("x", left).attr("y", 15).text(settings.label);
  svg.append("text").attr("class", "measure-label").attr("x", (left + right) / 2).attr("y", height - 6)
    .attr("text-anchor", "middle").text(settings.dates ? "Month, 2019–2024" : "2024 survey cycle");
  if (settings.breakAt) {
    const marker = x(settings.breakAt - .5);
    svg.append("line").attr("class", "reference").attr("x1", marker).attr("x2", marker).attr("y1", 28).attr("y2", bottom);
    svg.append("text").attr("class", "measure-label").attr("x", marker - 4).attr("y", 41)
      .attr("text-anchor", "end").text("Cycle 8 change");
  }
  const line = d3.line().defined(row => Number.isFinite(row.y)).x(row => x(row.x)).y(row => y(row.y));
  const segments = series.flatMap(item => settings.breakAt
    ? [{ ...item, points: item.points.filter(row => row.x < settings.breakAt) },
      { ...item, points: item.points.filter(row => row.x >= settings.breakAt) }]
    : [item]);
  svg.selectAll("path.series").data(segments).join("path").attr("class", "series")
    .attr("d", item => line(item.points)).attr("fill", "none").attr("stroke", item => item.color).attr("stroke-width", 2.5);
  if (!settings.dates) {
    svg.selectAll("circle.series").data(series.flatMap(item => item.points
      .filter(row => Number.isFinite(row.y)).map(row => ({ ...row, color: item.color })))).join("circle")
      .attr("class", "series").attr("cx", row => x(row.x)).attr("cy", row => y(row.y))
      .attr("r", 3.5).attr("fill", row => row.color);
  }
}
