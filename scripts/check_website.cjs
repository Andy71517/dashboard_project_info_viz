const assert = require("node:assert/strict");
const { chromium, firefox } = require("playwright");

const base = process.argv[2];
if (!base) throw new Error("Provide the URL of the site to test.");

async function verify(browserType, width) {
  const browser = await browserType.launch();
  try {
    const page = await browser.newPage({ viewport: { width, height: 920 } });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    const panel = page.locator("#panel");
    const view = async (key, title) => {
      await page.locator('[data-view="' + key + '"]').click();
      await panel.getByRole("heading", { name: title, exact: true }).waitFor();
    };
    const plot = label => panel.locator('.python-chart[aria-label="' + label + '"]');
    await page.goto(base);
    const d3 = panel.locator('svg[data-library="d3"]');
    await d3.first().waitFor();
    assert.equal(await page.locator("#state").inputValue(), "51");
    assert.equal(await page.locator("#cycle").inputValue(), "9");
    assert.equal(await page.locator("article img").count(), 4);
    for (const image of await page.locator("article img").all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate(node => node.decode());
      assert(await image.evaluate(node => node.naturalWidth > 0));
    }
    assert.equal(await d3.count(), 2);
    await plot("Share of adults reporting hardship across cycles").locator(".plot-container").waitFor();
    assert.match(await panel.locator(".reliability").first().textContent(), /Virginia · 34.8%/);
    await panel.getByRole("button", { name: "Estimated adults" }).click();
    await d3.first().getByText("Weighted number of adults").waitFor();
    assert.equal(await d3.first().locator('line[stroke="#242b25"]').count(), 0);

    await view("work", "Hardship by recent work and household income");
    const work = plot("Hardship by recent work and household income");
    await work.getByText("Suppressed", { exact: true }).waitFor();
    assert.match(await panel.locator(".reliability").textContent(), /Valid answers 98 · Effective sample 49.2/);
    assert.equal(await work.evaluate(node => node.data[0].x.length), 5);
    await page.locator("#state").selectOption("US");
    await panel.getByText("United States · Aug 20 – Sep 16, 2024", { exact: true }).waitFor();
    await work.locator(".plot-container").waitFor();
    assert.equal(await work.evaluate(node => node.data[0].x[0].toFixed(1)), "55.8");
    await page.locator("#cycle").selectOption("8");
    await panel.getByText("United States · Jul 23 – Aug 19, 2024", { exact: true }).waitFor();
    assert.match(await panel.locator(".survey-note").textContent(), /contact-frame change/);
    await page.locator("#state").selectOption("51");
    await page.locator("#cycle").selectOption("9");

    await view("social", "Loneliness and anxiety by expense difficulty");
    await panel.getByRole("button", { name: "Frequent anxiety symptoms" }).click();
    await panel.locator(".reliability").getByText(/33.8%/).waitFor();
    await plot("Loneliness and anxiety by expense difficulty").locator(".plot-container").waitFor();
    await view("age", "Loneliness and social support by age");
    await panel.getByRole("button", { name: "Compare selected state" }).click();
    await panel.getByRole("button", { name: "Lack of needed support" }).click();
    await plot("Loneliness and social support by age").locator(".plot-container").waitFor();

    await view("labor", "How state labor markets changed");
    const monthly = plot("Monthly unemployment rates from 2019 to 2024");
    await monthly.locator("canvas").first().waitFor();
    await plot("Annual unemployment benchmarks and the 2020 monthly peak").locator(".plot-container").waitFor();
    await panel.getByRole("button", { name: "2024 annual (%)" }).click();
    assert.equal(await panel.locator('th[aria-sort="ascending"]').textContent(), "2024 annual (%)");
    await panel.getByLabel("Show jurisdictions").selectOption("rate_down_but_employment_down");
    const labor = panel.getByRole("table", { name: "Sortable labor-market comparisons" });
    assert.deepEqual((await labor.locator("tbody tr td:first-child").allTextContents()).sort(), ["Louisiana", "Maryland"]);
    await panel.getByLabel("Minimum").fill("100");
    await panel.getByText(/No jurisdictions match/).waitFor();

    await view("scatter", "Unemployment and hardship across states");
    assert.equal(await panel.locator('svg .interactive-mark').count(), 51);
    assert.match(await panel.textContent(), /rank correlation is 0.10/);
    assert.equal(await page.locator(".load-error").count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    console.log(browserType.name() + " at " + width + " px passed");
  } finally {
    await browser.close();
  }
}

(async () => {
  await verify(chromium, 1280);
  await verify(chromium, 390);
  await verify(firefox, 1280);
})().catch(error => { console.error(error); process.exitCode = 1; });
