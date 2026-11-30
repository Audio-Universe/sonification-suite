import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../../test/test-utils";
import DeleteDialog from "./DeleteDialog";

describe("DeleteDialog", () => {
  it("describes dependent layers and confirms or cancels deletion", async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    const onConfirm = vi.fn();
    renderWithProviders(
      <DeleteDialog
        open
        layerLabel="Layer A"
        dependentLabels={["Layer B", "Layer C"]}
        onClose={onClose}
        onConfirm={onConfirm}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Delete Layer A?" })).toHaveTextContent(
      "Layer B, Layer C",
    );
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("button", { name: "Delete layer" }));
    expect(onConfirm).toHaveBeenCalledOnce();
  });
});
