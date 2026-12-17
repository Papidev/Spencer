import { afterAll, beforeAll, expect, test } from "vitest";
import userEvent from "@testing-library/user-event";
import { render, screen } from "@testing-library/vue";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import Charts from "./Charts.vue";
import { useSpending } from "../store";

const server = setupServer(
  http.get("*/api/state", () =>
    HttpResponse.json({
      receipts: [{ id: 1, date: "2026-11-08", status: "imported", paid_cents: 900 }],
      categories: [],
      products: [
        { id: 1, name: "Latte", category_id: null, reviewed: true, kind: "fixed" },
        { id: 2, name: "Pollo", category_id: null, reviewed: true, kind: "variable_weight" },
        { id: 3, name: "Mai comprato", category_id: null, reviewed: true },
      ],
      aliases: [
        { id: 1, label: "LATTE", product_id: 1 },
        { id: 2, label: "POLLO", product_id: 2 },
      ],
      purchases: [
        { id: 1, receipt_id: 1, alias_id: 1, gross_cents: 150, discount_cents: 0, price_verified: true },
        { id: 2, receipt_id: 1, alias_id: 2, gross_cents: 750, discount_cents: 0, price_verified: true },
      ],
    }),
  ),
);
globalThis.ResizeObserver ??= class { observe() {} disconnect() {} } as never;
beforeAll(() => server.listen({ onUnhandledRequest: "error" }));
afterAll(() => server.close());

test("product picker lists bought products, filters by search and switches the chart", async () => {
  await useSpending().reload();
  render(Charts);
  const latte = screen.getByRole("button", { name: /Latte/ });
  const pollo = screen.getByRole("button", { name: /Pollo/ });
  expect(screen.queryByRole("button", { name: /Mai comprato/ })).not.toBeInTheDocument();
  // Default is the biggest spend: Pollo, not comparable → spend per receipt.
  expect(pollo).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("img", { name: /Spesa per il prodotto selezionato/ })).toBeInTheDocument();
  await userEvent.click(latte);
  expect(latte).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("img", { name: /Prezzi pagati/ })).toBeInTheDocument();
  await userEvent.type(screen.getByRole("textbox", { name: /Cerca un prodotto/ }), "pol");
  expect(screen.queryByRole("button", { name: /Latte/ })).not.toBeInTheDocument();
});
