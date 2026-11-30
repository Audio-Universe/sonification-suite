import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { apiUrl, lightCurvesAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import LightCurves from "../refine_menus/light_curves";

describe("Light Curves refine menu", () => {
  it("handles missing values and applies the refined data", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    server.use(
      http.post(`${apiUrl}/light-curves/plot/`, () =>
        HttpResponse.json({ image: "cGxvdA==" }),
      ),
      http.post(`${lightCurvesAPI}/get-range-and-nans/`, () =>
        HttpResponse.json({ range: [0, 100], has_nans: true }),
      ),
      http.post(`${lightCurvesAPI}/preview-refined/`, () =>
        HttpResponse.json({ image: "cHJldmlldw==", nans_after_trim: true }),
      ),
      http.post(`${lightCurvesAPI}/save-refined/`, async ({ request }) => {
        expect(await request.json()).toMatchObject({
          data_name: "Vega",
          file_ref: "light-curve-source",
          new_range: [0, 100],
          nan_strategy: "fill",
          fill_with: "min",
        });
        return HttpResponse.json({ file_ref: "light-curve-refined" });
      }),
    );

    renderWithProviders(
      <LightCurves
        dataName="Vega"
        dataRef="light-curve-source"
        onApply={onApply}
      />,
    );

    await screen.findByRole("img", { name: "Plot of the Vega light curve." });
    await user.click(screen.getByRole("radio", { name: /Fill with/ }));

    const applyButtons = await screen.findAllByRole("button", {
      name: /Apply & Continue/,
    });
    await user.click(applyButtons[0]);

    expect(onApply).toHaveBeenCalledWith({ newRef: "light-curve-refined" });
  });
});
