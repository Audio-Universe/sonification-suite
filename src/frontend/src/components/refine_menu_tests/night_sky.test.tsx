import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/react";
import { apiUrl, nightSkyAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import NightSky from "../refine_menus/night_sky";

describe("Night Sky refine menu", () => {
  it("refines the magnitude limit, plots the result, and applies its reference", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    const refineRequests: unknown[] = [];
    server.use(
      http.post(`${nightSkyAPI}/refine-stars/`, async ({ request }) => {
        const payload = await request.json();
        refineRequests.push(payload);
        return HttpResponse.json({
          file_ref:
            (payload as { maglim: string }).maglim === "3.5"
              ? "night-sky-refined"
              : "night-sky-initial",
        });
      }),
      http.post(`${apiUrl}/night-sky/plot/`, () => {
        return HttpResponse.json({ image: "cGxvdA==" });
      }),
    );

    renderWithProviders(
      <NightSky
        dataRef="night-sky-source"
        dataName="Vega"
        importedMaxMag={5}
        onApply={onApply}
      />,
    );

    await screen.findByRole("img", {
      name: "A plot of the brightest stars in Vega.",
    });

    const magnitude = screen.getByRole("spinbutton");
    await user.clear(magnitude);
    await user.type(magnitude, "3.5");
    await user.tab();
    await waitFor(() => {
      expect(refineRequests).toContainEqual({
        maglim: "3.5",
        file_ref: "night-sky-source",
      });
    });

    const applyButtons = await screen.findAllByRole("button", {
      name: /Apply & Continue/,
    });
    await user.click(applyButtons[0]);

    expect(onApply).toHaveBeenCalledWith({ newRef: "night-sky-refined" });
  });
});
