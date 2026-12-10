// node --test steady-refresh.test.cjs; CHROMIUM_PATH optional; requires Playwright
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");
const fixture = path.resolve(process.env.REFRESH_FIXTURE ?? path.join(__dirname, "../../magpie-components/examples/refresh-stable.html"));

test("quiet refresh preserves DOM, focus and scroll; late response cannot win", { timeout: 18000 }, async (t) => {
  const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
  t.after(() => browser.close());
  const p = await browser.newPage({ viewport: { width: 390, height: 740 } });
  p.setDefaultTimeout(4000);
  const routes = new Map();
  let stamp = 0;
  const feed = (team, label = "Task") => Array.from({ length: 12 }, (_, i) => ({
    id: team + i, label: team + " " + label + " " + (i + 1), fetchedAt: ++stamp
  }));
  let baseline = true;
  await p.route("https://fixture.test/**", async route => {
    const req = new URL(route.request().url());
    if (req.pathname === "/") return route.fulfill({ contentType: "text/html", body: fs.readFileSync(fixture, "utf8") });
    if (req.pathname !== "/jobs") return route.abort();
    const team = req.searchParams.get("team");
    if (baseline) { baseline = false; return route.fulfill({ json: feed(team) }); }
    routes.set(team, route);
  });
  async function waitRoute(team) {
    for (let i = 0; i < 70; i++) {
      if (routes.has(team)) { const route = routes.get(team); routes.delete(team); return route; }
      await new Promise(resolve => setTimeout(resolve, 15));
    }
    assert.fail("Request did not reach fixture: " + team);
  }
  async function deliver(route, args) {
    const responded = p.waitForEvent("requestfinished", { predicate: r => r.url() === route.request().url() });
    await route.fulfill(args);
    await responded;
    // Observe your own rendered end state or allow queued DOM microtasks to run.
    await p.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  await p.goto("https://fixture.test/");
  await p.getByRole("button", { name: "Alpha Task 6" }).focus();
  const before = await p.evaluate(() => {
    const list = document.querySelector("#records");
    window.mark = document.activeElement;
    window.replaced = 0;
    window.statusHistory = [];
    new MutationObserver(records => { for (const change of records) window.replaced += change.removedNodes.length; })
      .observe(list, { childList: true });
    const status = document.querySelector("#report");
    new MutationObserver(() => window.statusHistory.push(status.textContent)).observe(status, { childList: true, subtree: true });
    return list.scrollTop;
  });
  assert.ok(before > 0, "fixture must exercise non-zero scroll");
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await deliver(await waitRoute("Alpha"), { json: feed("Alpha") });
  assert.deepEqual(await p.evaluate(() => ({
    replaced: window.replaced,
    sameFocus: document.activeElement === window.mark,
    scroll: document.querySelector("#records").scrollTop,
    history: statusHistory.filter(Boolean),
  })), { replaced: 0, sameFocus: true, scroll: before, history: [] });
  await p.evaluate(() => window.dispatchEvent(new Event("focus")));
  await deliver(await waitRoute("Alpha"), { status: 500, body: "fixture failure" });
  assert.match(await p.getByRole("status").textContent(), /Showing last loaded results/);
  assert.equal(await p.getByRole("button", { name: "Alpha Task 6" }).count(), 1);
  await p.getByLabel("Team").selectOption("Beta");
  const late = await waitRoute("Beta");
  await p.getByLabel("Team").selectOption("Gamma");
  await deliver(await waitRoute("Gamma"), { json: feed("Gamma") });
  await p.getByRole("button", { name: "Gamma Task 1", exact: true }).waitFor();
  await deliver(late, { json: feed("Beta") });
  assert.equal(await p.getByRole("button", { name: "Beta Task 1", exact: true }).count(), 0);
  assert.equal(await p.getByRole("button", { name: "Gamma Task 1", exact: true }).count(), 1);
});
