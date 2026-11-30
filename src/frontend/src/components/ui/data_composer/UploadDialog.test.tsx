import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { composerAPI, coreAPI } from "../../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../../test/test-utils";
import { server } from "../../../test/server";
import UploadDialog from "./UploadDialog";

describe("UploadDialog", () => {
  it("uploads a CSV, sets its header option, and reports completion", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const onUploadComplete = vi.fn();
    server.use(
      http.post(`${coreAPI}/upload-data/`, async ({ request }) => {
        expect(request.body).toBeTruthy();
        return HttpResponse.json({ file_ref: "uploaded-file-ref" });
      }),
      http.post(`${composerAPI}/set-header/`, async ({ request }) => {
        expect(await request.json()).toEqual({
          file_ref: "uploaded-file-ref",
          has_header: false,
        });
        return HttpResponse.json({ success: true });
      }),
    );

    renderWithProviders(
      <UploadDialog
        open
        onOpenChange={onOpenChange}
        onUploadComplete={onUploadComplete}
      />,
    );

    const fileInput = document.querySelector<HTMLInputElement>(
      'input[type="file"]',
    );
    if (!fileInput) {
      throw new Error("UploadDialog must render a file input.");
    }
    await user.upload(
      fileInput,
      new File(["time,flux\n1,0.2"], "vega.csv", { type: "text/csv" }),
    );
    await user.click(
      screen.getByRole("checkbox", { name: "My data has a header row" }),
    );
    await user.click(await screen.findByRole("button", { name: "Save" }));

    expect(onUploadComplete).toHaveBeenCalledWith("vega", "uploaded-file-ref");
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});
