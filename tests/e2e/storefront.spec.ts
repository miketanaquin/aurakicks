import { expect, test } from "@playwright/test";

test("shops a pair, persists the bag, and completes a guest order", async ({
  page,
  browser,
}, info) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "OWN YOUR AURA." }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { name: "Featured Sneakers" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Trending Sneakers" })).toBeVisible();
  await expect(page.locator("#featured .product-card img").first()).toHaveAttribute(
    "src", /assets%2F/,
  );
  await page.getByRole("link", { name: "Explore Collection" }).click();
  await expect(
    page.getByRole("heading", { name: "Shop Sneakers" }),
  ).toBeVisible();
  await page
    .getByRole("combobox", { name: "Sort products" })
    .selectOption("price-asc");
  await expect(page).toHaveURL(/sort=price-asc/);
  await page.getByRole("combobox", { name: "Category" }).selectOption("Running");
  await page.getByRole("button", { name: "Apply filters" }).click();
  await expect(page).toHaveURL(/category=Running/);
  await expect(page.getByRole("heading", { name: "Running", exact: true })).toBeVisible();
  await page.goto("/shop?catalog=demo&category=Running");
  await expect(page.getByRole("heading", { name: "Running", exact: true })).toBeVisible();
  await page.goto("/product/velocity-01-ivory-forest");
  await page.getByRole("button", { name: "Add to Bag", exact: true }).click();
  await expect(
    page.getByRole("alert").filter({ hasText: "Select an available size" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "6.5", exact: true }).click();
  await page.getByRole("button", { name: "Add to Bag", exact: true }).click();
  await expect(
    page.getByRole("dialog", { name: "Shopping bag" }),
  ).toBeVisible();
  await page.getByRole("link", { name: "View bag" }).click();
  await expect(page).toHaveURL(/\/bag$/);
  await page.reload();
  await expect(
    page.getByRole("heading", { name: "Velocity 01" }),
  ).toBeVisible();
  await page.screenshot({path:info.outputPath("shopping-bag.png")});
  await page.getByRole("link", { name: "Checkout", exact: true }).click();
  await page.getByRole("button", { name: "Fill with sample details" }).click();
  await page.getByRole("button", { name: "Place simulated order" }).click();
  await expect(
    page.getByRole("heading", { name: "Order confirmed." }),
  ).toBeVisible();
  const stranger = await browser.newPage();
  await stranger.goto(page.url());
  await expect(
    stranger.getByRole("heading", { name: "Wrong turn." }),
  ).toBeVisible();
  await stranger.close();
});

test("search, wishlist and responsive navigation are usable", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  const dialog = page.getByRole("dialog", { name: "Menu" });
  await expect(dialog).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button", { name: "Open menu" })).toBeFocused();
  await page.getByRole("button", { name: "Search", exact: true }).click();
  await page
    .getByRole("searchbox")
    .or(page.getByRole("textbox", { name: "Search sneakers" }))
    .fill("Velocity");
  await expect(page.getByText(/^[0-9]+ results$/)).toBeVisible();
  await expect(
    page.locator(".search-result").filter({ hasText: "Velocity 01" }).first(),
  ).toHaveAttribute("href", /^\/product\/velocity-01-/);
  await page.getByRole("button", { name: "Submit search" }).click();
  await expect(
    page.getByRole("heading", { name: "Search results" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Save to wishlist: Velocity 01" })
    .first()
    .click();
  await page.goto("/wishlist");
  await expect(
    page.getByRole("heading", { name: "Velocity 01" }),
  ).toBeVisible();
});

test("removed administration routes return 404", async ({ page, request }) => {
  for (const path of ["/admin", "/admin/provider"]) {
    const response = await page.goto(path);
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { name: "Wrong turn." })).toBeVisible();
  }
  expect((await request.post("/api/admin/product-image")).status()).toBe(404);
});

test("storefront information pages remain available", async ({ page }) => {
  for (const [path, title] of [
    ["/about", "More than a pair."],
    ["/help", "Shipping & returns"],
    ["/privacy", "Privacy"],
    ["/terms", "Demo terms"],
  ]) {
    expect((await page.goto(path))?.status()).toBe(200);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
});

test("no page overflow and representative campaign rendering", async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: "OWN YOUR AURA." }),
    ).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    if (width === 1440 || width === 390) {
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({
        path: info.outputPath("homepage-" + width + ".png"),
      });
      for (const path of ["/shop", "/product/velocity-01-ivory-forest"]) {
        await page.goto(path);
        await expect(page.locator("h1")).toBeVisible();
        expect(
          await page.evaluate(() => document.documentElement.scrollWidth),
        ).toBeLessThanOrEqual(width);
        await page.screenshot({
          path: info.outputPath(
            (path === "/shop" ? "shop" : "product") + "-" + width + ".png",
          ),
        });
      }
    }
  }
  expect(errors).toEqual([]);
});
