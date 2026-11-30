import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { server } from "../test/server";
import { apiRequest } from "./requests";

const endpoint = "http://localhost:8000/test";

describe("apiRequest", () => {
  it("sends a JSON payload and returns successful response data", async () => {
    server.use(
      http.post(endpoint, async ({ request }) => {
        const payload = await request.json();
        return HttpResponse.json({ received: payload });
      }),
    );

    await expect(apiRequest(endpoint, { source: "catalog" })).resolves.toEqual({
      received: { source: "catalog" },
    });
  });

  it("supports GET requests without a request body", async () => {
    server.use(
      http.get(endpoint, ({ request }) => {
        expect(request.method).toBe("GET");
        return HttpResponse.json({ items: [] });
      }),
    );

    await expect(apiRequest(endpoint, {}, "GET")).resolves.toEqual({
      items: [],
    });
  });

  it("surfaces API error details", async () => {
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(
      http.post(endpoint, () =>
        HttpResponse.json({ detail: "Invalid dataset" }, { status: 422 }),
      ),
    );

    await expect(apiRequest(endpoint, {})).rejects.toThrow("Invalid dataset");
    expect(errorLog).toHaveBeenCalled();
  });

  it("surfaces network failures", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    server.use(http.post(endpoint, () => HttpResponse.error()));

    await expect(apiRequest(endpoint, {})).rejects.toThrow();
  });
});
