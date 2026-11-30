import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../../test/test-utils";
import HelperDialog from "./HelperDialog";

describe("HelperDialog", () => {
  it("explains the layer workflow and closes on confirmation", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(<HelperDialog open onOpenChange={onOpenChange} />);

    expect(
      screen.getByRole("dialog", { name: "How Data Composer works" }),
    ).toHaveTextContent("Add a layer");
    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
