import { Outlet, Route, Routes, useLocation } from "react-router-dom";
import { http, HttpResponse } from "msw";
import { describe, expect, it } from "vitest";
import { constellationsAPI, coreAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import Constellations from "./Constellations";

function NavigationResult() {
  const { pathname, state } = useLocation();
  return (
    <output aria-label="Navigation result">
      {JSON.stringify({ pathname, state })}
    </output>
  );
}

describe("Constellations", () => {
  it("loads pattern choices and sends the selected pattern to Refine", async () => {
    const user = userEvent.setup();
    server.use(
      http.get(`${coreAPI}/suggested-data/constellations/`, () =>
        HttpResponse.json([]),
      ),
      http.get(`${constellationsAPI}/list/`, () =>
        HttpResponse.json({
          constellations: ["Orion"],
          asterisms: ["Summer Triangle"],
        }),
      ),
    );

    renderWithProviders(
      <Routes>
        <Route path="/planetaria" element={<Outlet />}>
          <Route path="constellations" element={<Constellations />} />
          <Route path="refine" element={<NavigationResult />} />
        </Route>
      </Routes>,
      { route: "/planetaria/constellations" },
    );

    await user.type(
      screen.getByPlaceholderText("Search for a constellation or asterism"),
      "Orion",
    );
    await user.click(await screen.findByRole("option", { name: "Orion" }));

    const result = await screen.findByLabelText("Navigation result");
    expect(result).toHaveTextContent("/planetaria/refine");
    expect(result).toHaveTextContent('"dataName":"Orion"');
    expect(result).toHaveTextContent('"constellationType":"constellation"');
  });
});
