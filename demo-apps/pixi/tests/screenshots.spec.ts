import { expect, test } from "@playwright/test";

for (let i = 2; i <= 8; i++) {
  test(`pixi.js version ${i}`, async ({ page }) => {
    test.setTimeout(45_000);
    await page.goto(`pixi${i}?spin=0`);
    await expect(page.getByText('"bunny"')).toBeVisible();
    await expect(page).toHaveScreenshot(`pixi${i}.png`, { fullPage: true });
  });
}
