import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import ErrorMsg from "./ErrorMsg";

describe("ErrorMsg", () => {
  it("announces the error and dismisses it when requested", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    renderWithProviders(<ErrorMsg message="Upload failed" onClose={onClose} />);

    expect(screen.getByRole("alert")).toHaveTextContent("Upload failed");
    await user.click(screen.getByRole("button", { name: "Dismiss error" }));
    expect(onClose).toHaveBeenCalledOnce();
  });
});
