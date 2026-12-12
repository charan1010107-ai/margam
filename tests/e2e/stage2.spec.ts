import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Stage 2 | Auth, consent, onboarding & speaking Margi", () => {
  test("fresh adult signup, age gate, 5-step onboarding with refresh resume, settings, Ask Margi & logout", async ({
    page,
  }) => {
    const uniqueEmail = `student-${Date.now()}@margam.test`;

    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Anu Test");
    await page.getByLabel("Email address").fill(uniqueEmail);
    await page.getByLabel("Password (8+ characters)").fill("StrongPass123!");
    await page.getByRole("button", { name: "Create account" }).click();

    // Routed to onboarding age gate
    await expect(page).toHaveURL(/\/onboarding/);
    await expect(
      page.getByRole("heading", { name: /Before we set up your notebook/i })
    ).toBeVisible();

    await page.getByRole("button", { name: "I am 18 or older" }).click();

    // Step 1: Speaking Margi + nickname
    await expect(page.getByText(/Hi, I’m Margi/i)).toBeVisible();
    await page.getByLabel(/Nickname/i).fill("Anu");

    // Check axe on onboarding
    const axeOnboarding = await new AxeBuilder({
      page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeOnboarding.violations).toEqual([]);

    await page.getByRole("button", { name: "Continue" }).click();

    // Step 2 -> reload to verify draft persistence!
    await expect(page.getByText(/Step 2 of 5/i)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Step 2 of 5/i)).toBeVisible();

    await page.getByRole("button", { name: "TG EAPCET" }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 3
    await expect(page.getByText(/Step 3 of 5/i)).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 4: select photography hobby
    await expect(page.getByText(/Step 4 of 5/i)).toBeVisible();
    await page.getByRole("button", { name: "Photography" }).click();
    await page.getByRole("button", { name: "Continue" }).click();

    // Step 5: editable summary
    await expect(page.getByText(/Step 5 of 5/i)).toBeVisible();
    await expect(page.getByText(/Anu, let’s start with/i).first()).toBeVisible();
    await page
      .getByRole("button", { name: "Save & open Dashboard" })
      .click();

    await expect(page).toHaveURL(/\/dashboard/);
    await expect(
      page.getByRole("heading", { name: /Today’s notebook, Anu/i })
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /Question of the Day/i })
    ).toBeVisible();
    await page.screenshot({
      path: "test-results/stage3-dashboard-desktop.png",
      fullPage: true,
    });

    // Visit /settings, test Ask Margi, and Sign out
    await page.goto("/settings");
    await expect(
      page.getByRole("heading", { name: "Settings" })
    ).toBeVisible();

    await page
      .getByRole("button", { name: "What should I study next?" })
      .click();
    await expect(
      page.getByText(/start with MATHS from your daily subjects/i)
    ).toBeVisible();

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/$/);
  });

  test("minor age gate blocks protected profile writes without guardian approval", async ({
    page,
  }) => {
    const minorEmail = `minor-${Date.now()}@margam.test`;

    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Minor Student");
    await page.getByLabel("Email address").fill(minorEmail);
    await page.getByLabel("Password (8+ characters)").fill("StrongPass123!");
    await page.getByRole("button", { name: "Create account" }).click();

    await expect(page).toHaveURL(/\/onboarding/);
    await page.getByRole("button", { name: "I am under 18" }).click();
    await expect(
      page.getByLabel(/Parent or guardian email/i)
    ).toBeVisible();

    // Attempt direct protected API write while PENDING_GUARDIAN -> must return 403!
    const status = await page.evaluate(async () => {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nickname: "BypassAttempt" }),
      });
      return res.status;
    });
    expect(status).toBe(403);
  });
});
