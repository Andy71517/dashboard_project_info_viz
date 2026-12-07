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
    const view = async (key, title, guideCount = 1) => {
      await page.locator('[data-view="' + key + '"]').click();
      await panel.getByRole("heading", { name: title, exact: true }).waitFor();
      await checkGuides(panel, guideCount);
    };
    const checkGuides = async (section, count) => {
      const notes = section.locator(".read-chart");
      assert.equal(await notes.count(), count);
      for (const note of await notes.all()) {
        assert(await note.isVisible());
        assert.match(await note.textContent(), /^How to read it\. .+/);
      }
    };
    const plot = label => panel.locator('.python-chart[aria-label="' + label + '"]');
    await page.goto(base);
    const d3 = panel.locator('svg[data-library="d3"]');
    await d3.first().waitFor();
    assert.equal(await page.locator("#state").inputValue(), "US");
    assert.equal(await page.locator("#cycle").inputValue(), "9");
    assert.equal(await page.locator(".study-card").count(), 6);
    assert.match(await page.title(), /Beyond the Rebound/);
    await page.locator('#study-bills-anxiety .plot-container').waitFor();
    assert.equal(await page.locator('article svg[data-library="d3"]').count(), 3);
    assert.equal(await page.locator('#study-cycle').inputValue(), '9');
    const laborStory = page.locator('#study-labor');
    const firstState = () => laborStory.locator('.labor-controls label:first-child select');
    const secondState = () => laborStory.locator('.labor-controls label:nth-child(2) select');
    assert.equal(await firstState().locator('option').count(), 51);
    assert.equal(await secondState().locator('option').count(), 51);
    await firstState().selectOption('51');
    await secondState().selectOption('06');
    await laborStory.getByText('Annual rates and resident counts', {exact:true}).click();
    const annualTable = laborStory.getByRole('table', {name:'Annual labor rates and counts'});
    assert.deepEqual(await annualTable.locator('tbody td:first-child').allTextContents(), ['Virginia','California']);
    assert.equal(await laborStory.locator('svg circle').count(), 144);
    assert.equal(await laborStory.locator('svg rect').count(), 2);
    const virginiaBar = laborStory.locator('svg rect').first();
    await virginiaBar.focus();
    assert.match(await laborStory.locator('.study-readout').last().textContent(), /Virginia.*4,283,473.*4,419,514/);
    await secondState().selectOption('51');
    assert.equal(await laborStory.locator('svg circle').count(), 72);
    assert.equal(await laborStory.locator('svg rect').count(), 1);
    await page.locator('#reset-studies').click();
    assert.equal(await firstState().inputValue(), '24');
    assert.equal(await secondState().inputValue(), '49');
    assert(await page.locator('#labor-story').evaluate(n => !!(n.compareDocumentPosition(document.querySelector('.study-controls')) & Node.DOCUMENT_POSITION_FOLLOWING)));
    assert.equal(await page.locator('#story-grid > .study-card').count(), 2);
    assert.equal(await page.locator('#further-grid > .study-card').count(), 2);
    assert.deepEqual(await page.locator('article .study-card').evaluateAll(cards => cards.map(c => c.id)), ['study-labor','study-history','study-household','study-contact','study-transport','study-bills-anxiety']);
    assert.deepEqual(await page.locator('article .step-label').allTextContents(), [1,2,3,4,5,6].map(n => `Step ${n} of 6`));
    assert.equal(await page.locator('article .next-step').count(), 6);
    assert.equal(await page.locator('article .next-step:last-child').count(), 6);

    assert.equal(await page.locator('#study-history svg rect').count(), 6);
    await page.locator('#study-age').selectOption('18–34');
    const ending = page.locator('#study-bills-anxiety');
    await ending.getByText('Frequent anxiety symptoms (%)', {exact: true}).waitFor();
    assert.match(await ending.locator('.study-takeaway').textContent(), /26\.9%.*9\.7%/);
    assert.match(await ending.locator('.study-coverage').textContent(), /All adults/);
    await page.locator('#study-transport').getByText('Frequent loneliness (%)', {exact: true}).waitFor();
    await page.locator('#study-cycle').selectOption('1');
    await page.locator('#study-transport .unavailable').waitFor();
    await page.locator('#study-cycle').selectOption('9');
    await page.locator('#study-age').selectOption('All adults');
    await page.locator('#study-outcome').selectOption('SOCIAL1');
    await page.locator('#study-contact .plot-container').waitFor();
    await page.locator('#study-transport').getByText('Not enough support (%)', {exact: true}).waitFor();
    await page.locator('#study-outcome').selectOption('SOCIAL2');
    await page.locator('#study-transport').getByText('Frequent loneliness (%)', {exact: true}).waitFor();
    const columnCount = await page.locator('#story-grid').evaluate(n => getComputedStyle(n).gridTemplateColumns.split(' ').length);
    assert.equal(columnCount, width < 850 ? 1 : 2);
    await checkGuides(panel, 3);
    assert.equal(await d3.count(), 2);
    await plot("Trouble paying bills over the nine survey rounds").locator(".plot-container").waitFor();
    assert.match(await panel.locator(".reliability").first().textContent(), /United States · 37.1%/);
    await panel.getByRole("button", { name: "Estimated adults" }).click();
    await d3.first().getByText("Estimated number of adults").waitFor();
    assert.match(await panel.locator(".read-chart").first().textContent(), /A longer bar means more adults/);
    assert.equal(await d3.first().locator('line[stroke="#242b25"]').count(), 0);

    await view("work", "Trouble paying bills by work and income");
    const work = plot("Trouble paying bills by work and income");
    await page.locator("#state").selectOption("51");
    await work.getByText("Too little data", { exact: true }).waitFor();
    assert.match(await panel.locator(".reliability").textContent(), /Too little survey data.*98 usable answers/);
    await panel.getByText("See the numbers and survey answers", { exact: true }).click();
    await panel.getByRole("cell", { name: "49.2", exact: true }).waitFor();
    assert.equal(await work.evaluate(node => node.data[0].x.length), 5);
    await page.locator("#state").selectOption("US");
    await panel.getByText("United States · Aug 20 – Sep 16, 2024", { exact: true }).waitFor();
    await work.locator(".plot-container").waitFor();
    assert.equal(await work.evaluate(node => node.data[0].x[0].toFixed(1)), "55.8");
    await page.locator("#cycle").selectOption("8");
    await panel.getByText("United States · Jul 23 – Aug 19, 2024", { exact: true }).waitFor();
    assert.match(await panel.locator(".survey-note").textContent(), /prepaid cell phone numbers/);
    await page.locator("#state").selectOption("51");
    await page.locator("#cycle").selectOption("9");

    await view("social", "Loneliness and anxiety by difficulty paying bills");
    await panel.getByRole("button", { name: "Often felt anxious" }).click();
    await panel.locator(".reliability").getByText(/33.8%/).waitFor();
    await plot("Loneliness and anxiety by difficulty paying bills").locator(".plot-container").waitFor();
    await view("age", "Loneliness and social support by age");
    await panel.getByRole("button", { name: "Compare selected state" }).click();
    await panel.getByRole("button", { name: "Went without needed support" }).click();
    await plot("Loneliness and social support by age").locator(".plot-container").waitFor();

    await view("labor", "How jobs and unemployment changed", 2);
    const monthly = plot("Monthly unemployment rates from 2019 to 2024");
    await monthly.locator(".plot-container").waitFor();
    await page.locator("#state").selectOption("US");
    await panel.getByText(/The U.S. selection shows Virginia, Louisiana and Maryland/).waitFor();
    await panel.getByText("See the unemployment rate for each month", { exact: true }).click();
    const monthTable = panel.getByRole("table", { name: "Seasonally adjusted monthly unemployment rates" });
    const monthPlaces = new Set(await monthTable.locator("tbody td:first-child").allTextContents());
    assert.deepEqual([...monthPlaces].sort(), ["Louisiana", "Maryland", "Virginia"]);
    const timelineLegend = await panel.locator(".legend").last().allTextContents();
    for (const place of monthPlaces) assert(timelineLegend[0].includes(place));
    await plot("Before, during and after the 2020 spike").locator(".plot-container").waitFor();
    await panel.getByRole("button", { name: "2024 unemployment (%)" }).click();
    assert.equal(await panel.locator('th[aria-sort="ascending"]').textContent(), "2024 unemployment (%)");
    await panel.getByLabel("Show places").selectOption("rate_down_but_employment_down");
    const labor = panel.getByRole("table", { name: "Sortable labor-market comparisons" });
    assert.deepEqual((await labor.locator("tbody tr td:first-child").allTextContents()).sort(), ["Louisiana", "Maryland"]);
    await panel.getByLabel("Minimum").fill("100");
    await panel.getByText(/No places match/).waitFor();

    await view("scatter", "Unemployment and trouble paying bills across states");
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
