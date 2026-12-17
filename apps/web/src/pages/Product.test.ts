import { afterAll, beforeAll, expect, test } from "vitest";
import { render, screen, within } from "@testing-library/vue";
import { createMemoryHistory, createRouter } from "vue-router";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import Product from "./Product.vue";
import { useSpending } from "../store";

const server = setupServer(
  http.get("*/api/state", () =>
    HttpResponse.json({
      receipts: [{ id: 1, date: "2026-11-08", status: "imported" }],
      categories: [{ id: 1, name: "Carne" }],
      products: [{ id: 1, name: "Pollo", brand: "Aia", category_id: 1, reviewed: true, kind: "variable_weight" }],
      aliases: [{ id: 1, label: "POLLO", product_id: 1 }],
      purchases: [
        { id: 1, receipt_id: 1, alias_id: 1, gross_cents: 400, discount_cents: 0, price_verified: true },
        { id: 2, receipt_id: 1, alias_id: 1, gross_cents: 600, discount_cents: 0, price_verified: true },
      ],
    }),
  ),
);
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} } as never;
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

test("product page shows identity, charts and purchase history", async () => {
  await useSpending().reload();
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: "/prodotti", component: { template: "<div />" } },
      { path: "/prodotti/:id", component: Product },
    ],
  });
  await router.push("/prodotti/1");
  await router.isReady();
  render(Product, { global: { plugins: [router] } });
  expect(screen.getByRole("heading", { level: 1, name: "Pollo" })).toBeInTheDocument();
  expect(screen.getByText("Aia")).toBeInTheDocument();
  expect(screen.getByText("Carne")).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Spesa per il prodotto in ogni acquisto" })).toBeInTheDocument();
  expect(screen.getByRole("img", { name: "Spesa mensile per il prodotto" })).toBeInTheDocument();
  expect(screen.getByText(/le confezioni possono avere quantità diverse/)).toBeInTheDocument();
  const history = screen.getByRole("table", { name: "Storico acquisti del prodotto" });
  expect(within(history).getByRole("columnheader", { name: "Spesa acquisti" })).toBeInTheDocument();
  expect(within(history).getByText(/10,00/)).toBeInTheDocument();
});
