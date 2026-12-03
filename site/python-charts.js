const runtimes = new Map();

function runtime(name, path) {
  if (window[name]) return Promise.resolve(window[name]);
  if (!runtimes.has(name)) {
    const loading = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = path;
      script.onload = () => window[name] ? resolve(window[name]) : reject(new Error(name + " did not load"));
      script.onerror = () => { script.remove(); reject(new Error(name + " did not load")); };
      document.head.append(script);
    }).catch(error => {
      runtimes.delete(name);
      throw error;
    });
    runtimes.set(name, loading);
  }
  return runtimes.get(name);
}

function mount(node, label, render) {
  node.setAttribute("aria-label", label);
  let disposed = false, remove;
  Promise.resolve().then(async () => {
    if (disposed) return;
    remove = await render(() => disposed);
    if (disposed) remove?.();
  }).catch(error => {
    if (disposed) return;
    const note = document.createElement("p");
    note.className = "load-error";
    note.textContent = "This chart could not load. The figures are still available in the table below.";
    node.replaceChildren(note);
    console.error(error);
  });
  return () => { disposed = true; remove?.(); };
}

export function plotlyChart(node, label, resolveSpec, onSelect) {
  return mount(node, label, async cancelled => {
    const [plotly, spec] = await Promise.all([runtime("Plotly", "./vendor/plotly.min.js"), resolveSpec()]);
    if (cancelled()) return;
    await plotly.newPlot(node, spec.data, spec.layout, { responsive: true, displayModeBar: false, scrollZoom: false });
    if (onSelect) {
      const show = event => {
        const index = event.points[0]?.customdata;
        if (Number.isInteger(index)) onSelect(index);
      };
      node.on("plotly_click", show);
      node.on("plotly_hover", show);
    }
    return () => plotly.purge(node);
  });
}

export function groupSpec(base, rows, label) {
  const visible = rows.map((row, index) => ({ row, index })).filter(({ row }) => !row.suppressed && Number.isFinite(row.pct));
  return {
    data: [{
      type: "bar", orientation: "h",
      x: visible.map(({ row }) => row.pct), y: visible.map(({ index }) => index),
      text: visible.map(({ row }) => row.label),
      customdata: visible.map(({ index }) => index),
      marker: { color: visible.map(({ row }) => row.color) },
      error_x: {
        type: "data", symmetric: false, color: "#242b25", thickness: 1.5, width: 0,
        array: visible.map(({ row }) => row.ci90_upper - row.pct),
        arrayminus: visible.map(({ row }) => row.pct - row.ci90_lower),
      },
      hovertemplate: "%{text}<br>%{x:.1f}%<extra></extra>",
    }],
    layout: {
      ...base.layout,
      height: rows.length * 34 + 66,
      margin: { l: 95, r: 14, t: 10, b: 48 },
      yaxis: { tickvals: rows.map((_, index) => index), ticktext: rows.map(row => row.label),
        range: [rows.length - .5, -.5], automargin: true, fixedrange: true },
      xaxis: { title: { text: label }, ticksuffix: "%", range: [0, Math.min(100,
        Math.max(10, ...visible.map(({ row }) => row.ci90_upper)) * 1.12)], gridcolor: "#dce1d7", fixedrange: true },
      annotations: rows.flatMap((row, index) => row.suppressed ? [{
        xref: "paper", x: .025, y: index, text: "Too little data", showarrow: false, xanchor: "left",
      }] : []),
    },
  };
}

export function bokehChart(node, label, resolveItem) {
  return mount(node, label, async cancelled => {
    const [bokeh, item] = await Promise.all([runtime("Bokeh", "./vendor/bokeh.min.js"), resolveItem()]);
    if (cancelled()) return;
    const view = await bokeh.embed.embed_item(structuredClone(item), node);
    return () => view.clear();
  });
}
