import { expect, test, type Page } from "@playwright/test";

const scrollToFraction = (page: Page, fraction: number) =>
  page.evaluate((value) => {
    const root = document.scrollingElement!;
    window.scrollTo({ top: (root.scrollHeight - window.innerHeight) * value, behavior: "instant" });
  }, fraction);

test.beforeEach(async ({ page }) => {
  await page.route(/https?:\/\/[^/]+\//, (route) =>
    new URL(route.request().url()).hostname === "127.0.0.1" ? route.continue() : route.abort(),
  );
});

test("mobile contact appears at one third and navigates to the contact form", async ({ page }) => {
  await page.setViewportSize({ width: 393, height: 852 });
  await page.goto("/akademie");
  await page.evaluate(() => document.fonts.ready);
  const contact = page.locator("#floating-contact");
  await expect(contact).toBeHidden();
  await scrollToFraction(page, 0.32);
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(0);
  await expect(contact).toBeHidden();
  await scrollToFraction(page, 0.34);
  await expect(contact).toBeVisible();
  await expect(contact).toHaveAccessibleName("Jetzt kontaktieren");
  expect(await contact.evaluate((el) => getComputedStyle(el).animationName)).toBe("floating-contact-in");
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await contact.evaluate((el) => getComputedStyle(el).animationName)).toBe("none");
  expect(await contact.evaluate((el) => getComputedStyle(el).position)).toBe("fixed");
  expect((await contact.boundingBox())!.height).toBeGreaterThanOrEqual(44);

  const menu = page.locator("#mobile-menu-button");
  await menu.click();
  await expect(contact).toBeHidden();
  await menu.click();
  await expect(contact).toBeVisible();

  await page.evaluate(() => window.dispatchEvent(new Event("ccm19WidgetOpened")));
  await expect(contact).toBeHidden();
  await page.evaluate(() => window.dispatchEvent(new Event("ccm19WidgetClosed")));
  await expect(contact).toBeVisible();

  await page.evaluate(() => {
    const widget = document.createElement("div");
    widget.id = "ccm-widget";
    widget.className = "ccm-show";
    document.body.append(widget);
  });
  await expect(contact).toBeHidden();
  await page.evaluate(() => document.getElementById("ccm-widget")?.remove());
  await expect(contact).toBeVisible();

  await scrollToFraction(page, 1);
  await expect(contact).toBeHidden();
  await scrollToFraction(page, 0.34);
  await expect(contact).toBeVisible();
  await contact.click();
  await expect(page).toHaveURL(/\/#final-cta$/);
  await expect(page.locator("#final-cta")).toBeInViewport();
  await expect(contact).toBeHidden();
});

test("desktop does not display the floating contact button", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/akademie");
  await scrollToFraction(page, 0.45);
  await expect(page.locator("#floating-contact")).toBeHidden();
});

test("the academy hero remains readable at 320 pixels", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 780 });
  await page.goto("/akademie");
  const keyword = page.locator("#academy-title .academy-nowrap");
  await expect(keyword).toHaveText("KI-Kurse");
  expect(await keyword.evaluate((el) => getComputedStyle(el).whiteSpace)).toBe("nowrap");
  const cta = page.getByRole("link", { name: "Kurse ansehen" });
  await expect(cta).toBeInViewport();
  expect((await cta.boundingBox())!.y).toBeLessThan(510);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});
