import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../../test/test-utils";
import SpecHelper from "./SpecHelper";

describe("SpecHelper", () => {
  it("explains spectrogram axes and closes through its confirmation button", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    renderWithProviders(<SpecHelper open onOpenChange={onOpenChange} />);

    expect(
      screen.getByRole("dialog", { name: "What is a spectrogram?" }),
    ).toHaveTextContent("frequency");
    await user.click(screen.getByRole("button", { name: "Got it" }));
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
