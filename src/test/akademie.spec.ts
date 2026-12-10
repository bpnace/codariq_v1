import { expect, test } from "@playwright/test";

const academyCatalog = "https://freie-ki-akademie.vercel.app/kurse/oeffentlich";

test("the Academy landing page is linked in the navigation and footer and is indexable", async ({ page }) => {
  // The page and all links must work as server-generated HTML.
  await page.route(/https?:\/\/[^/]+\//, async (route) => {
    const { hostname } = new URL(route.request().url());
    if (hostname === "localhost" || hostname === "127.0.0.1") {
      await route.continue();
    } else {
      await route.abort();
    }
  });

  for (const path of ["/", "/blog", "/ki-wissensmanagement"]) {
    const response = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(response?.ok()).toBe(true);
    await expect(page.locator('#nav-links a[href="/akademie"]')).toHaveText("KI-Akademie");
    await expect(page.locator('#mobile-menu a[href="/akademie"]')).toHaveText("KI-Akademie");
    await expect(page.locator('footer a[href="/akademie"]')).toHaveCount(1);
  }

  await page.locator('#nav-links a[href="/akademie"]').click();
  await expect(page).toHaveURL(/\/akademie$/);
  await expect(page.getByRole("heading", { level: 1, name: "Kostenlose KI-Kurse mit Aufgaben zum Ausprobieren" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", "https://codariq.de/akademie");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "index, follow");
  await expect(page.getByRole("link", { name: "Kurse ansehen" })).toHaveAttribute("href", academyCatalog);
  await expect(page.getByRole("link", { name: "Kurs zu AI Agents ansehen" })).toHaveAttribute("href", `${academyCatalog}/ai-agents`);
  await expect(page.getByRole("heading", { name: "Was antwortest du, wenn der Liefertermin fehlt?" })).toBeVisible();
  await expect(page.locator(".faq-item")).toHaveCount(5);
  const courseList = page.locator(".course-list");
  expect(await courseList.evaluate((el) => getComputedStyle(el).borderTopWidth)).toBe("0px");
  await expect(page.locator(".topic-visual")).toHaveCount(3);
  await expect(page.locator("#rag-und-ki-antworten .topic-flow li")).toHaveText(["Frage", "Quelle", "Antwort"]);

  await page.getByRole("navigation", { name: "Themen der Akademie" }).getByRole("link", { name: "RAG und Evals" }).click();
  await expect(page).toHaveURL(/#rag-und-ki-antworten$/);
  await expect(page.locator("#rag-und-ki-antworten")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
});
