import assert from 'node:assert/strict';

export async function check(page, home) {
  await page.goto(new URL('index.html?lang=en', home).href);
  await page.locator('#inventory a[href*="product=4556"]').click();
  const host = page.locator('#inventory');
  const editor = page.locator('dialog.task-editor[open]');
  await host.locator('button.flow-task').click();
  assert.equal(await editor.locator('[name=title]').inputValue(), 'Restock Huawei Ascend P6');
  await editor.locator('button[type=submit]').click();
  await host.locator('a.flow-task').waitFor();
  await page.reload();
  await host.locator('a.flow-task').click();
  assert.equal(await editor.locator('[name=title]').inputValue(), 'Restock Huawei Ascend P6');
  await editor.locator('a.flow-back').click();
  await host.locator('a.flow-task').waitFor();
  assert.match(await host.innerText(), /Huawei Ascend P6/);
  assert.equal(await host.locator('button.flow-task').count(), 0);
}
