import { expect, test, type Page } from "@playwright/test";
import { useEnglish } from "./helpers";

test.beforeEach(async ({ context, baseURL }) => {
  await useEnglish(context, baseURL!);
});

test("home page: three style panels, a Featured row and a row per style", async ({ page }) => {
  await page.goto("/");
  // English only: no language switch, and the page says so.
  await expect(page.getByRole("group", { name: /language/i })).toHaveCount(0);
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Valour — clothing store in Ulaanbaatar");
  await expect(page.locator("#drop")).toHaveCount(0);

  const panels = page.getByRole("region", { name: "Shop by style" }).getByRole("link");
  await expect(panels).toHaveCount(3);
  await expect(panels.nth(0)).toContainText("Gorpcore");
  await expect(panels.nth(1)).toContainText("Old Money");
  await expect(panels.nth(2)).toHaveAttribute("href", "/products?style=street");

  await expect(page.getByRole("region", { name: "Featured" }).locator(".card").first()).toBeVisible();
  const gorpcore = page.getByRole("region", { name: "Gorpcore" });
  await expect(gorpcore.locator(".card")).toHaveCount(4);
  await gorpcore.getByRole("link", { name: "View all (4)" }).click();
  await expect(page).toHaveURL(/\/products\?style=gorpcore$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gorpcore (4)");
});

/** The filter sidebar on desktop; on phones, the full-screen Filters panel (opened first). */
async function openFilters(page: Page, isMobile: boolean) {
  if (!isMobile) return page.locator("#listing-sidebar");
  await page.getByRole("button", { name: /^Filters/ }).click();
  return page.getByRole("dialog", { name: "Filters" });
}

async function closeFilters(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: /^Show results/ }).click();
}

test("shop navigation: style → gender → type, then add a product to the bag", async ({ page, isMobile }) => {
  // Old wardrobe links still land on the right style.
  await page.goto("/category/gorpcore");
  await expect(page).toHaveURL(/\/products\?style=gorpcore$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Gorpcore (4)");
  await expect(page.locator(".pgrid .card")).toHaveCount(4);

  const filters = await openFilters(page, isMobile);
  await filters.getByRole("button", { name: "Old Money", exact: true }).click();
  await expect(page).toHaveURL(/style=old-money/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Old Money (4)");

  await filters.getByRole("radio", { name: "Women" }).click();
  await expect(page).toHaveURL(/style=old-money&gender=women/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Old Money (3)"); // the skirt + two pieces for everyone

  await filters.getByRole("group", { name: "Product type" }).getByRole("button", { name: "Skirts" }).click();
  await expect(page).toHaveURL(/style=old-money&gender=women&type=skirts/);
  await closeFilters(page, isMobile);
  await expect(page.locator(".pgrid .card")).toHaveCount(1);

  // On phones the style's types also sit in a row under the title.
  if (isMobile) {
    await page.locator(".lchips").getByRole("button", { name: "Knitwear" }).click();
    await expect(page).toHaveURL(/type=knitwear/);
  } else {
    // "Hide filters" gives the grid the full width.
    await page.getByRole("button", { name: "Hide filters" }).click();
    await expect(page.locator("#listing-sidebar")).toBeHidden();
    await page.getByRole("button", { name: "Show filters" }).click();
    await expect(page.locator("#listing-sidebar")).toBeVisible();
  }

  // A type that matches nothing shows the empty state.
  await page.goto("/products?style=old-money&gender=men&type=skirts");
  await expect(page.getByText("Nothing matches those filters.")).toBeVisible();

  await page.goto("/products?style=gorpcore&gender=men");
  await expect(page.locator(".pgrid .card")).toHaveCount(3); // cargo pant + jacket and bag for everyone

  await page.locator(".pgrid .card").filter({ hasText: "Alpine Shell Jacket" }).getByRole("link", { name: "Alpine Shell Jacket" }).last().click();
  await expect(page).toHaveURL(/\/products\/alpine-shell-jacket/);
  await expect(page.getByRole("heading", { level: 1, name: "Alpine Shell Jacket" })).toBeVisible();

  // Adding without a size asks for one first.
  const add = page.locator(".pbuy .btn").first();
  await add.click();
  await expect(page.getByRole("alert").filter({ hasText: "Choose a size first" })).toBeVisible();

  await page.getByRole("group", { name: "Size" }).getByRole("button", { name: "L", exact: true }).click();
  await expect(add).toContainText("389,000₮");
  await add.click();
  await expect(page.locator(".vtoast")).toContainText("Alpine Shell Jacket");

  // The bag floats at the bottom right on every screen size.
  await expect(page.locator(".fbag")).toHaveAccessibleName("Bag (1)");
  await page.locator(".vtoast").getByRole("button", { name: "View bag" }).click();
  const bag = page.getByRole("complementary", { name: "Shopping bag" });
  await expect(bag).toContainText("Alpine Shell Jacket");
  await expect(bag).toContainText("Graphite · L");
  await expect(bag.locator(".bfoot")).toContainText("389,000₮");
});

test("search tolerates typos and opens the product", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("searchbox", { name: "Search the store" }).fill("hodie");
  const suggestion = page.locator(".srch-list a").first();
  await expect(suggestion).toContainText("Heavyweight Hoodie");
  await suggestion.click();
  await expect(page).toHaveURL(/\/products\/heavyweight-hoodie/);
});

test("unknown products show the not-found page; unknown styles fall back to everything", async ({ page }) => {
  await page.goto("/products/does-not-exist");
  await expect(page.getByText(/not found|could not be found/i).first()).toBeVisible();
  await page.goto("/products?style=does-not-exist");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("All products (12)");
  await expect(page.locator(".pgrid .card")).toHaveCount(12);
});

test("wishlist asks guests to sign in and brings them back", async ({ page }) => {
  await page.goto("/products?style=street");
  await page.getByRole("button", { name: "Save to wishlist: Ribbed Beanie" }).click();
  await expect(page).toHaveURL(/\/login\?callbackUrl=%2Fproducts%3Fstyle%3Dstreet/);
});

test("footer: shop categories, help and contact; help opens the terms & FAQ", async ({ page }) => {
  await page.goto("/products");
  const footer = page.locator("footer.ft");
  const columns = footer.locator(".fcols > div");
  await expect(columns).toHaveCount(3);
  await expect(columns.nth(0)).toContainText("Gorpcore");
  await expect(columns.nth(0)).toContainText("Shop all");
  await expect(columns.nth(0)).not.toContainText("New drop");
  await expect(columns.nth(1)).not.toContainText("Size guide");
  await expect(columns.nth(2).getByRole("link", { name: "Instagram" })).toHaveAttribute("href", "https://www.instagram.com/valour.mn/");
  await expect(columns.nth(2).getByRole("link", { name: "Facebook" })).toHaveCount(0); // hidden until there's a page

  await columns.nth(1).getByRole("button", { name: "Delivery" }).click();
  await expect(page).toHaveURL(/\/#faq$/);
  const faq = page.locator("#faq");
  await faq.getByRole("button", { name: "When is my order confirmed?" }).click();
  await expect(faq).toContainText("paid in full (100%)");
  await faq.getByRole("button", { name: "How much is delivery and how long does it take?" }).click();
  await expect(faq).toContainText("Countryside — 15,000₮ · Sent on a bus or car to your aimag");
  await faq.getByRole("button", { name: "Can I return an item?" }).click();
  await expect(faq).toContainText(/all sales are final/i);
  // The drop-list signup was removed.
  await expect(page.locator("#list")).toHaveCount(0);
});

test("pre-order pieces say they arrive in 7–10 days and are paid in full", async ({ page }) => {
  await page.goto("/products/cropped-down-puffer");
  await expect(page.getByText("Pre-order — arrives in 7–10 days. Your order is confirmed once it's paid in full.")).toBeVisible();
  await expect(page.getByText(/deposit/i)).toHaveCount(0);
});

test("security headers are sent and the public health check reveals no setup details", async ({ request }) => {
  const res = await request.get("/");
  const h = res.headers();
  expect(h["strict-transport-security"]).toContain("max-age=63072000");
  expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(h["x-frame-options"]).toBe("DENY");
  expect(h["x-content-type-options"]).toBe("nosniff");
  expect(h["permissions-policy"]).toContain("camera=()");
  expect(h["x-powered-by"]).toBeUndefined();

  const health = await (await request.get("/api/health")).json();
  expect(Object.keys(health.data).sort()).toEqual(["status", "timestamp"]);
});

test("robots.txt and sitemap.xml point Google at the shop, not private pages", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /admin");
  expect(robots).toContain("Disallow: /checkout");
  expect(robots).toMatch(/Sitemap: https?:\/\/[^\s]+\/sitemap\.xml/);

  const sitemap = await (await request.get("/sitemap.xml")).text();
  expect(sitemap).toContain("/products/alpine-shell-jacket</loc>");
  expect(sitemap).toContain("/products?style=old-money</loc>");
  expect(sitemap).not.toContain("/admin");
});

test("home page tells search engines the site name and logo", async ({ page, request }) => {
  await page.goto("/");
  const data = JSON.parse((await page.locator('script[type="application/ld+json"]').first().textContent()) ?? "[]");
  expect(data.find((d: { "@type": string }) => d["@type"] === "WebSite").name).toBe("VALOUR");
  const org = data.find((d: { "@type": string }) => d["@type"] === "Organization");
  expect(org.logo).toMatch(/\/images\/valour\/logo-wordmark\.png$/);
  expect((await request.get(new URL(org.logo).pathname)).status()).toBe(200);
  await expect(page.locator('meta[property="og:site_name"]')).toHaveAttribute("content", "VALOUR");
});

test("scrolling: product rows only move sideways, and the header hides and returns cleanly", async ({ page }) => {
  await page.goto("/");
  // A row must not scroll up/down inside itself, only left/right.
  const row = await page.locator(".rail").first().evaluate((el) => {
    const { overflowY, overflowX } = getComputedStyle(el);
    return { overflowY, overflowX };
  });
  expect(row).toEqual({ overflowY: "hidden", overflowX: "auto" });

  const header = page.locator("header.hdr");
  const scrollTo = (y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "instant" }), y);
  await scrollTo(900);
  await expect(header).toHaveClass(/is-hidden/);
  // A tiny wobble the other way doesn't bring it back; a real scroll up does.
  await scrollTo(892);
  await page.waitForTimeout(150);
  await expect(header).toHaveClass(/is-hidden/);
  await scrollTo(800);
  await expect(header).not.toHaveClass(/is-hidden/);

  // In the shop, the title bar sits right under the header instead of behind it.
  await page.goto("/products");
  await expect(page.locator(".pgrid .card")).toHaveCount(12);
  // From the top again if the page wasn't interactive yet.
  await expect(async () => {
    await scrollTo(0);
    await page.waitForTimeout(100);
    await scrollTo(600);
    await expect(header).toHaveClass(/is-hidden/, { timeout: 500 });
  }).toPass();
  await scrollTo(450);
  await expect(header).not.toHaveClass(/is-hidden/);
  await expect
    .poll(async () => {
      const h = (await header.boundingBox())!;
      const bar = (await page.locator(".lhead").boundingBox())!;
      return Math.round(bar.y - (h.y + h.height));
    })
    .toBeGreaterThanOrEqual(-2);
});

test("clothes stay still when the page is scrolled with the mouse over them", async ({ page, isMobile }) => {
  test.skip(isMobile, "mouse only");
  await page.goto("/");
  const row = page.locator(".rail").first();
  await row.scrollIntoViewIfNeeded();
  const garment = row.locator(".st").first();
  await garment.hover();
  const state = () =>
    row.evaluate((el) => {
      const st = el.querySelector(".st")!;
      const card = el.querySelector(".cm")!;
      return {
        // Position inside its card, so scrolling the page itself doesn't count.
        inCard: Math.round(st.getBoundingClientRect().top - card.getBoundingClientRect().top),
        height: Math.round(st.getBoundingClientRect().height),
        rowX: el.scrollLeft,
        rowY: el.scrollTop,
      };
    });
  const before = await state();
  const y = await page.evaluate(() => window.scrollY);
  for (const dy of [60, 60, -40, 60]) {
    await page.mouse.wheel(0, dy);
    await page.waitForTimeout(200);
    expect(await state()).toEqual(before);
  }
  // The page took the scroll, not the row.
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(y);
});
