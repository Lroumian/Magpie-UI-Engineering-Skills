// Optional Chromium teaching regression. Run: node --test async-editor.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
const { chromium } = require("playwright");

const fixture = pathToFileURL(path.resolve(process.env.EDITOR_FIXTURE ?? path.join(__dirname, "async-editor.html"))).href;

test("the editor retains failed drafts, prevents repeated writes and restores focus", async (t) => {
  const options = process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {};
  const browser = await chromium.launch(options);
  t.after(() => browser.close());
  for (const [width, scheme] of [[360, "light"], [1280, "dark"]]) {
    const page = await browser.newPage({ viewport: { width, height: 720 }, colorScheme: scheme });
    page.setDefaultTimeout(4000);
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(fixture);
    const edit = page.getByRole("button", { name: "编辑名称" });
    await page.keyboard.press("Tab");
    assert.equal(await edit.evaluate(e => e === document.activeElement), true);
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "编辑项目名称" });
    const draft = dialog.getByRole("textbox", { name: "项目名称" });
    await draft.waitFor();
    assert.equal(await draft.evaluate(e => e === document.activeElement), true);
    for (const key of ["Tab", "Tab", "Tab", "Shift+Tab"]) {
      await page.keyboard.press(key);
      assert.notEqual(await edit.evaluate(e => e === document.activeElement), true);
    }
    await page.keyboard.press("Escape");
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await edit.evaluate(e => e === document.activeElement), true);
    await page.keyboard.press("Enter");
    await draft.fill("fail");
    const save = dialog.getByRole("button", { name: "保存" });
    await save.click();
    assert.equal(await dialog.getByRole("status").textContent(), "保存中…");
    // Dispatch the second form event even if the control is inaccessible while pending.
    await page.locator("form").evaluate(form => form.dispatchEvent(new Event("submit", { cancelable: true, bubbles: true })));
    await page.waitForFunction(() => document.querySelector("dialog").dataset.writes !== undefined);
    assert.equal(await dialog.getAttribute("data-writes"), "1");
    assert.match(await dialog.getByRole("alert").textContent(), /未保存/);
    assert.equal(await draft.inputValue(), "fail");
    await draft.fill("跨项目示例");
    await save.click();
    await dialog.waitFor({ state: "hidden" });
    assert.equal(await page.locator("#saved").textContent(), "跨项目示例");
    assert.equal(await edit.evaluate(e => e === document.activeElement), true);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    assert.deepEqual(errors, []);
    await page.close();
  }
});
