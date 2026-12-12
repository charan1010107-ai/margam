import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Stage 5 | Flashcards & Playlists", () => {
  test("signed-in student can access /flashcards and /playlists with zero axe violations", async ({
    page,
  }) => {
    await page.goto("/flashcards");
    await expect(page).toHaveURL(/\/login/);

    const email = `stage5-${Date.now()}@margam.test`;
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Stage5 Student");
    await page.getByLabel("Email address").fill(email);
    await page.getByLabel("Password (8+ characters)").fill("StrongPass123!");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole("button", { name: "I am 18 or older" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: "Continue" }).click();
    await page
      .getByRole("button", { name: "Save & open Dashboard" })
      .click();
    await expect(page).toHaveURL(/\/dashboard/);

    await page.goto("/flashcards");
    await expect(
      page.getByRole("heading", { name: "Flashcards" })
    ).toBeVisible();
    const axeFlash = await new AxeBuilder({
      page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeFlash.violations).toEqual([]);

    await page.goto("/playlists");
    await expect(
      page.getByRole("heading", { name: "Playlists" })
    ).toBeVisible();
    const axePlaylists = await new AxeBuilder({
      page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axePlaylists.violations).toEqual([]);
  });
});
