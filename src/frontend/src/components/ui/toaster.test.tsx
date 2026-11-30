import { act } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderWithProviders, screen } from "../../test/test-utils";
import { Toaster, toaster } from "./toaster";

describe("Toaster", () => {
  it("renders notifications created through the shared toaster", async () => {
    renderWithProviders(<Toaster />);

    await act(async () => {
      toaster.create({
        title: "Upload complete",
        description: "Your dataset is ready.",
        duration: 10000,
      });
    });

    expect(await screen.findByText("Upload complete")).toBeInTheDocument();
    expect(screen.getByText("Your dataset is ready.")).toBeInTheDocument();
  });
});
