import { expect, test } from "@playwright/test";

test("competing guests cannot oversell a variant and an order retry does not charge twice", async ({
  browser,
  baseURL,
}) => {
  const first = await browser.newContext();
  const second = await browser.newContext();
  const clients = [first.request, second.request];
  const origin = baseURL!;
  const options = { headers: { origin } };
  const body = {
    items: [{ variantId: "ak-001-7", quantity: 4 }],
    address: {
      name: "Alex Reyes",
      email: "alex@example.com",
      street: "25 Sample Street",
      city: "Quezon City",
      province: "Metro Manila",
      postalCode: "1100",
    },
    method: "standard",
    key: crypto.randomUUID(),
  };
  try {
    const sessions = await Promise.all(
      clients.map((client) => client.put(origin + "/api/checkout", options)),
    );
    expect(sessions.map((response) => response.status())).toEqual([204, 204]);
    const responses = await Promise.all(
      clients.map((client) =>
        client.post(origin + "/api/checkout", { ...options, data: body }),
      ),
    );
    expect(responses.map((response) => response.status()).sort()).toEqual([
      200, 409,
    ]);
    const index = responses.findIndex((response) => response.ok());
    const order = await responses[index].json();
    const repeat = await clients[index].post(origin + "/api/checkout", {
      ...options,
      data: body,
    });
    expect(await repeat.json()).toEqual(order);
    const stranger = await (index === 0 ? second : first).newPage();
    await stranger.goto(origin + "/checkout/confirmation/" + order.id);
    await expect(stranger.getByRole("heading", {name:"Wrong turn."})).toBeVisible();
    await expect(stranger.getByRole("heading", {name:"Order summary"})).toHaveCount(0);
  } finally {
    await Promise.all([first.close(), second.close()]);
  }
});
