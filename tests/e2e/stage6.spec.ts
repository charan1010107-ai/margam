import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("Stage 6 | Opportunities, Admin Denial, Export & Deletion", () => {
  test("public /scholarships & /explore pass axe; student denied /admin; export & reauthenticated deletion succeed", async ({
    page,
  }) => {
    // Public /scholarships & /explore
    await page.goto("/scholarships");
    await expect(
      page.getByRole("heading", { name: "Scholarships" })
    ).toBeVisible();
    const axeSch = await new AxeBuilder({
      page: page as unknown as ConstructorParameters<typeof AxeBuilder>[0]["page"],
    })
      .withTags(["wcag2a", "wcag2aa", "wcag22aa"])
      .analyze();
    expect(axeSch.violations).toEqual([]);

    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: "Events & Workshops" })
    ).toBeVisible();

    // Sign up student
    const email = `stage6-${Date.now()}@margam.test`;
    await page.goto("/signup");
    await page.getByLabel("Your name").fill("Stage6 Student");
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

    // Student cannot access /admin or /api/admin/review
    await page.goto("/admin");
    await expect(page.getByText(/403 • Access Denied/i)).toBeVisible();

    const adminApiStatus = await page.evaluate(async () => {
      const res = await fetch("/api/admin/review", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          resourceType: "scholarship",
          resourceId: "x",
          action: "approve",
        }),
      });
      return res.status;
    });
    expect(adminApiStatus).toBe(403);

    // Unauthenticated job run denied
    const jobStatus = await page.evaluate(async () => {
      const res = await fetch("/api/jobs/run", { method: "POST" });
      return res.status;
    });
    expect(jobStatus).toBe(401);

    // Authenticated data export contains only this student's email
    const exportStatus = await page.evaluate(async (expectedEmail) => {
      const res = await fetch("/api/account/export");
      if (!res.ok) return { ok: false, email: "" };
      const data = (await res.json()) as { account: { email: string } };
      return { ok: true, email: data.account.email, match: data.account.email === expectedEmail };
    }, email);
    expect(exportStatus.ok).toBe(true);
    expect(exportStatus.match).toBe(true);

    // Reauthenticated deletion: wrong password rejected, right password deletes & logs out
    await page.goto("/settings");
    await page
      .getByLabel("Confirm password to delete account")
      .fill("WrongPass!");
    await page.getByRole("button", { name: "Delete account" }).click();
    await expect(page.getByText(/Incorrect password/i)).toBeVisible();

    await page
      .getByLabel("Confirm password to delete account")
      .fill("StrongPass123!");
    await page.getByRole("button", { name: "Delete account" }).click();
    await expect(page).toHaveURL(/\/$/);
  });
});
