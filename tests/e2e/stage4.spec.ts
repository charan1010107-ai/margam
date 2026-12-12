import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Stage 4 | Tests catalog & access control", () => {
  test("unauthenticated user is redirected from /tests to /login and signed-in user sees /tests cleanly", async ({
    page,
  }) => {
    // Unauthenticated access redirects to login
    await page.goto("/tests");
    await expect(page).toHaveURL(/\/login/);

    // Sign up & complete onboarding
    const email = `stage4-${Date.now()}@margam.test`;
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Stage4 Student");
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

    // Navigate to /tests
    await page.goto("/tests");
    await expect(
      page.getByRole("heading", { name: /Tests & Mock Papers/i })
    ).toBeVisible();

    const axeResults = await new AxeBuilder({
      page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeResults.violations).toEqual([]);

    await page.screenshot({
      path: "test-results/stage4-tests-desktop.png",
      fullPage: true,
    });
  });
});
