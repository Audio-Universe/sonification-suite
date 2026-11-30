import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import LoadingMessage from "./LoadingMessage";

describe("LoadingMessage", () => {
  it("announces progress and lets the user cancel", async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    renderWithProviders(
      <LoadingMessage msg="Searching stars" icon="pulsar" onCancel={onCancel} />,
    );

    expect(screen.getByRole("status")).toHaveTextContent("Searching stars");
    await user.click(screen.getByRole("button", { name: "Cancel search" }));
    expect(onCancel).toHaveBeenCalledOnce();
  });
});
