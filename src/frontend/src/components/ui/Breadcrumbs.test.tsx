import { Route, Routes, useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import Breadcrumbs from "./Breadcrumbs";

function CurrentPath() {
  const location = useLocation();
  return (
    <output aria-label="Current location">
      {JSON.stringify({ pathname: location.pathname, state: location.state })}
    </output>
  );
}

describe("Breadcrumbs", () => {
  it("navigates to the data step in the current workflow", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <Routes>
        <Route
          path="*"
          element={
            <>
              <Breadcrumbs />
              <CurrentPath />
            </>
          }
        />
      </Routes>,
      {
        route: {
          pathname: "/planetaria/light-curves/style",
          state: { soniType: "light_curves", dataName: "Vega" },
        },
      },
    );

    expect(screen.getByRole("navigation", { name: "breadcrumb" })).toBeInTheDocument();
    await user.click(screen.getByText("Light Curves"));
    expect(screen.getByLabelText("Current location")).toHaveTextContent(
      "/planetaria/light-curves",
    );
  });
});
