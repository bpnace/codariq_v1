import { expect, test } from "@playwright/test";

test("the shared mobile header centers the brand and retains working navigation", async ({ page }) => {
  await page.route(/https?:\/\/[^/]+\//, (route) =>
    ["127.0.0.1", "localhost"].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort(),
  );

  for (const width of [320, 393, 639]) {
    await page.setViewportSize({ width, height: 852 });
    for (const path of ["/", "/akademie", "/blog", "/impressum"]) {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const logo = page.locator("#nav-logo");
      const menu = page.locator("#mobile-menu-button");
      const contact = page.locator("#main-nav").getByRole("link", { name: "Kontakt", exact: true });
      const [m, l, c] = await Promise.all([menu.boundingBox(), logo.boundingBox(), contact.boundingBox()]);
      expect(m!.x + m!.width).toBeLessThan(l!.x);
      expect(l!.x + l!.width).toBeLessThan(c!.x);
      expect(Math.abs(l!.x + l!.width / 2 - width / 2)).toBeLessThan(1);
      expect(m!.width).toBeGreaterThanOrEqual(44);
      expect(m!.height).toBeGreaterThanOrEqual(44);
      if (path === "/") {
        const notice = page.getByRole("link", { name: /Was darf ein KI-Agent entscheiden/ });
        await expect(notice).toHaveAttribute("href", "https://freie-ki-akademie.vercel.app/kurse/oeffentlich/ai-agents/auftrag-und-vorschlag");
        const banner = await notice.boundingBox();
        expect(banner!.y).toBeGreaterThan(m!.y + m!.height);
        expect(banner!.width).toBe(width);
      }
      await expect(contact).toHaveAttribute("href", "/#contact-form");
    }
  }

  await page.goto("/");
  await page.locator("#mobile-menu-button").click();
  await expect(page.locator("#mobile-menu-button")).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#mobile-menu")).toBeVisible();
  await page.locator("#mobile-menu").getByRole("link", { name: "KI-Akademie" }).click();
  await expect(page).toHaveURL(/\/akademie$/);
  await expect(page.locator("#mobile-menu")).toBeHidden();
  await page.locator("#main-nav").getByRole("link", { name: "Kontakt", exact: true }).click();
  await expect(page).toHaveURL(/\/#contact-form$/);
  await expect(page.locator("#contact-form")).toBeVisible();
});

test("desktop keeps its three original groups", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/akademie", { waitUntil: "domcontentloaded" });
  await expect(page.locator("#mobile-menu-button")).toBeHidden();
  await expect(page.locator("#nav-links")).toBeVisible();
  await expect(page.locator("#main-nav").getByRole("link", { name: "Kontakt aufnehmen" })).toBeVisible();
  const logo = await page.locator("#nav-logo").boundingBox();
  const nav = await page.locator("#nav-links").boundingBox();
  expect(logo!.x + logo!.width).toBeLessThan(nav!.x);
});
