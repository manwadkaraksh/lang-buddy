import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

// Everything here works signed out and without a real Supabase project:
// the only network call (the magic-link request) is mocked.

async function expectNoAxeViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
    .analyze();
  expect(results.violations, JSON.stringify(results.violations, null, 2)).toEqual([]);
}

async function mockMagicLink(page: Page) {
  await page.route("**/auth/v1/otp*", (route) =>
    route.fulfill({ status: 200, contentType: "application/json", body: "{}" }),
  );
}

for (const colorScheme of ["light", "dark"] as const) {
  test.describe(`${colorScheme} mode`, () => {
    test.use({ colorScheme });

    for (const path of ["/login", "/terms", "/privacy"]) {
      test(`${path} has no axe violations`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expectNoAxeViolations(page);
      });
    }

    test("check-your-email state has no axe violations", async ({ page }) => {
      await mockMagicLink(page);
      await page.goto("/login");
      await page.getByLabel("Email").fill("maya@example.com");
      await page.getByRole("button", { name: "Email me a sign-in code" }).click();
      await expect(page.getByRole("heading", { name: "Schau in dein Postfach" })).toBeVisible();
      await expectNoAxeViolations(page);
    });
  });
}

test("sign-in smoke: email link request shows the check-your-email state", async ({ page }) => {
  await mockMagicLink(page);
  await page.goto("/login");
  await expect(page).toHaveTitle("Sign in · Lang Buddy");
  await expect(page.getByRole("heading", { name: "Willkommen" })).toBeVisible();

  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();

  await expect(page.getByRole("heading", { name: "Schau in dein Postfach" })).toBeVisible();
  await expect(page.getByLabel("Sign-in code")).toBeFocused(); // the cursor is already in the code field
  await expect(page.getByText("maya@example.com")).toBeVisible();
  await expect(page.getByRole("button", { name: /Send again in \d+s/ })).toBeDisabled();

  await page.getByRole("button", { name: "Change email" }).click();
  await expect(page.getByLabel("Email")).toBeFocused();
});

test("the code field takes digits only, ignores spaces and waits for the full code", async ({ page }) => {
  await mockMagicLink(page);
  await page.goto("/login");
  await page.getByLabel("Email").fill("maya@example.com");
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();
  const code = page.getByLabel("Sign-in code");
  await code.fill("12 3-4a5");
  await expect(code).toHaveValue("12345");
  await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
});

test("Continue with Google is not shown unless Google sign-in is switched on", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Email me a sign-in code" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue with Google" })).toHaveCount(0);
});

test("an invalid email shows a kind, announced error without any request", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByRole("button", { name: "Email me a sign-in code" }).click();

  await expect(page.getByRole("alert").filter({ hasText: "email address" })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");
  await expectNoAxeViolations(page);
});

test("signed-out visitors are sent to /login", async ({ page }) => {
  await page.goto("/today");
  await expect(page).toHaveURL(/\/login$/);
});

test("sign-in survives 200% text on a phone without sideways scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/login");
  await page.addStyleTag({ content: "html { font-size: 34px !important; }" }); // 17px x 2
  const overflow = await page.evaluate(() => {
    const el = document.scrollingElement!;
    return el.scrollWidth - el.clientWidth;
  });
  expect(overflow).toBeLessThanOrEqual(0);
});
