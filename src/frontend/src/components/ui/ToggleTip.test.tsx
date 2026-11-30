import { describe, expect, it } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { InfoTip } from "./ToggleTip";

describe("InfoTip", () => {
  it("opens and closes its additional information on demand", async () => {
    const user = userEvent.setup();
    renderWithProviders(<InfoTip content="Choose a compatible data column." />);

    await user.click(screen.getByRole("button", { name: "info" }));
    expect(
      await screen.findByText("Choose a compatible data column."),
    ).toBeInTheDocument();
    const popover = screen.getByRole("dialog");
    expect(popover).toHaveAttribute("data-state", "open");

    await user.keyboard("{Escape}");
    expect(screen.getByRole("dialog", { hidden: true })).toHaveAttribute(
      "data-state",
      "closed",
    );
  });
});
