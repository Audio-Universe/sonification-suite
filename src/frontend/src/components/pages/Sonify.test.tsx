import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { coreAPI, lightCurvesAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Sonify from "./Sonify";

describe("Sonify", () => {
  it("generates audio and a spectrogram from the route configuration", async () => {
    const user = userEvent.setup();
    server.use(
      http.post(`${lightCurvesAPI}/plot/`, () =>
        HttpResponse.json({ image: "cGxvdA==" }),
      ),
      http.post(`${lightCurvesAPI}/get-range-and-nans/`, () =>
        HttpResponse.json({ range: [0, 30], has_nans: false }),
      ),
      http.post(
        `${coreAPI}/generate-sonification/`,
        async ({ request }) => {
          expect(await request.json()).toMatchObject({
            soni_type: "light_curves",
            data_name: "Vega",
            duration: "15",
            system: "stereo",
            layers: [
              { data_ref: "data-ref", style_ref: "style-ref" },
            ],
            observer: null,
          });
          return HttpResponse.json({ file_ref: "audio-ref" });
        },
      ),
      http.post(`${coreAPI}/generate-spectrogram/`, async ({ request }) => {
        expect(await request.json()).toEqual({ file_ref: "audio-ref" });
        return HttpResponse.json({ image: "c3BlY3Ryb2dyYW0=" });
      }),
    );

    const { container } = renderWithProviders(<Sonify />, {
      route: {
        pathname: "/planetaria/light-curves/sonify",
        state: {
          dataName: "Vega",
          dataRef: "data-ref",
          styleName: "Celestial",
          styleDescription: "A preset for bright, clear tones.",
          styleRef: "style-ref",
          soniType: "light_curves",
        },
      },
    });

    await user.click(
      screen.getByRole("button", { name: "Generate Sonification" }),
    );

    expect(
      await screen.findByText(
        "Sonification generated successfully. Audio player is now available.",
      ),
    ).toBeInTheDocument();
    expect(container.querySelector("audio")).toHaveAttribute(
      "src",
      expect.stringContaining("/audio/audio-ref"),
    );
  });
});
