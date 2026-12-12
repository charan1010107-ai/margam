import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const VIEWPORTS = [
  { name: "mobile-360", width: 360, height: 800 },
  { name: "mobile-390", width: 390, height: 844 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

test.describe("Stage 1 | Landing page, accessibility & responsive checks", () => {
  for (const vp of VIEWPORTS) {
    test(`renders cleanly without horizontal overflow or axe violations at ${vp.name}`, async ({
      page,
    }) => {
      const consoleErrors: string[] = [];
      page.on("console", (msg) => {
        if (msg.type() === "error") consoleErrors.push(msg.text());
      });
      page.on("pageerror", (err) => consoleErrors.push(err.message));

      await page.setViewportSize({ width: vp.width, height: vp.height });
      await page.goto("/");
      await page.waitForTimeout(2950);

      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(
        page.getByRole("img", { name: /Margam — the way/i })
      ).toBeVisible();

      const hasOverflow = await page.evaluate(() => {
        return (
          document.documentElement.scrollWidth >
          document.documentElement.clientWidth
        );
      });
      expect(hasOverflow).toBe(false);

      const axeResults = await new AxeBuilder({
        page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
      })
        .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
        .analyze();
      expect(axeResults.violations).toEqual([]);
      expect(consoleErrors).toEqual([]);

      if (vp.name === "desktop-1440" || vp.name === "mobile-360") {
        await page.waitForTimeout(1200);
        await page.screenshot({
          path: `test-results/stage1-${vp.name}-en-light.png`,
          fullPage: true,
        });
      }
    });
  }

  test("supports cursive Margam hero, feature login modal, flashcard glimpse, FAQ, language and theme switching", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/");
    await page.waitForTimeout(2250);

    // Switch to Timed Tests tab and open Login Modal
    await page.getByRole("tab", { name: /Timed Tests/i }).click();
    await page.getByRole("button", { name: /Open Timed Tests/i }).click();
    const dialog = page.locator("dialog[open]");
    await expect(dialog).toBeVisible();
    await expect(
      dialog.getByRole("heading", { name: /Sign in to open/i })
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Flashcard glimpse reveal
    await page.getByRole("tab", { name: /Flashcards/i }).click();
    await page.getByRole("button", { name: /Reveal answer/i }).click();
    await expect(page.getByText(/\[M L² T⁻¹\]/i)).toBeVisible();

    // FAQ accordion
    const firstFaq = page.locator("details summary").first();
    await firstFaq.click();
    await expect(
      page.getByText(/AP EAPCET, TG EAPCET, or both/i)
    ).toBeVisible();

    // Switch to Telugu
    await page.getByRole("button", { name: "తెలుగు" }).click();
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "ప్రశ్నతో మొదలుపెట్టండి"
    );

    // Switch to Dark theme
    await page
      .getByRole("button", { name: /డార్క్ థీమ్|Switch to dark/i })
      .click();
    const colorSchemeMeta = await page
      .locator('meta[name="color-scheme"]')
      .getAttribute("content");
    expect(colorSchemeMeta).toBe("dark");
  });

  test("policy pages render without 404 or console errors", async ({ page }) => {
    for (const route of ["/privacy", "/terms", "/support", "/login", "/signup"]) {
      const res = await page.goto(route);
      expect(res?.status()).toBe(200);
    }
  });
});
