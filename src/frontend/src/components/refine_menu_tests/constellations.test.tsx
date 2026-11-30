import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { constellationsAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Constellations from "../refine_menus/constellations";

describe("Constellations refine menu", () => {
  it("limits an imported-boundaries dataset and applies the selection", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    server.use(
      http.post(`${constellationsAPI}/get-and-plot/`, async ({ request }) => {
        expect(await request.json()).toMatchObject({
          file_ref: "imported-stars",
          n_stars: "8",
          stick_figure: false,
        });
        return HttpResponse.json({ image: "cGxvdA==" });
      }),
      http.post(`${constellationsAPI}/save-refined/`, async ({ request }) => {
        expect(await request.json()).toMatchObject({
          file_ref: "imported-stars",
          stick_figure: false,
          n_stars: "8",
        });
        return HttpResponse.json({
          file_ref: "refined-stars",
          ra: 12.5,
          dec: -3.2,
        });
      }),
    );

    renderWithProviders(
      <Constellations
        dataRef="imported-stars"
        dataName="Orion"
        constellationType="importedBoundaries"
        importedNStars={8}
        onApply={onApply}
      />,
    );

    await screen.findByRole("img", {
      name: "A plot of the brightest 8 in Orion.",
    });
    await user.click(
      (await screen.findAllByRole("button", { name: /Apply & Continue/ }))[0],
    );

    expect(onApply).toHaveBeenCalledWith({
      newRef: "refined-stars",
      newRa: 12.5,
      newDec: -3.2,
      nStars: 8,
      customOrder: false,
    });
  });
});
