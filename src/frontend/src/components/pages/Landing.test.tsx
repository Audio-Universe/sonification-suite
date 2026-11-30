import { useLocation } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import Landing from "./Landing";

function CurrentPath() {
  const { pathname } = useLocation();
  return <output aria-label="Current path">{pathname}</output>;
}

describe("Landing", () => {
  it("opens Data Composer when its module card is activated", async () => {
    const user = userEvent.setup();
    renderWithProviders(
      <>
        <Landing />
        <CurrentPath />
      </>,
    );

    await user.click(
      screen.getByRole("button", { name: "Open Data Composer" }),
    );

    expect(screen.getByLabelText("Current path")).toHaveTextContent(
      "/data-composer",
    );
  });
});
