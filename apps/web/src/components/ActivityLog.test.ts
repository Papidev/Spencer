import { afterAll, beforeAll, expect, test } from "vitest";
import { render, screen } from "@testing-library/vue";
import { http, HttpResponse } from "msw";
import { setupServer } from "msw/node";
import ActivityLog from "./ActivityLog.vue";

const server = setupServer(
  http.get("*/api/activity", () =>
    HttpResponse.json([{ id: 1, time: 0, level: "ok", text: "«PASTA»: identificato come Barilla Spaghetti" }]),
  ),
);
beforeAll(() => {
  server.listen();
  // jsdom does not implement the native dialog API.
  HTMLDialogElement.prototype.showModal = () => {
    screen.getByRole("dialog", { hidden: true }).setAttribute("open", "");
  };
});
afterAll(() => server.close());

test("shows the worker log in plain language", async () => {
  render(ActivityLog);
  expect(await screen.findByText(/identificato come Barilla Spaghetti/)).toBeInTheDocument();
});
