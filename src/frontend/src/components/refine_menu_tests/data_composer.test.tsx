import { http, HttpResponse } from "msw";
import { describe, expect, it, vi } from "vitest";
import { composerAPI } from "../../apiConfig";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import { server } from "../../test/server";
import DataComposer from "../refine_menus/data_composer";

describe("Data Composer refine menu", () => {
  it("saves selected columns and returns the refined data and identifier", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();
    server.use(
      http.post(`${composerAPI}/get-columns/`, () =>
        HttpResponse.json({
          columns: [
            { name: "Time", NaNs: 0, unique: true },
            { name: "Flux", NaNs: 1, unique: false },
          ],
          total_rows: 12,
        }),
      ),
      http.post(`${composerAPI}/preview-refined/`, () =>
        HttpResponse.json({ rows: [{ Time: "1", Flux: "0.5" }] }),
      ),
      http.post(`${composerAPI}/save-refined/`, async ({ request }) => {
        expect(await request.json()).toMatchObject({
          file_ref: "composer-source",
          columns: ["Time"],
          row_range: [0, 12],
        });
        return HttpResponse.json({ file_ref: "composer-refined" });
      }),
    );

    renderWithProviders(
      <DataComposer
        dataName="Observations"
        dataRef="composer-source"
        idColumn="Time"
        onApply={onApply}
      />,
    );

    await screen.findByRole("checkbox", { name: "Flux" });
    await user.click(screen.getByRole("checkbox", { name: "Flux" }));
    await user.click(screen.getByRole("button", { name: /Apply & Continue/ }));

    expect(onApply).toHaveBeenCalledWith({
      newRef: "composer-refined",
      idColumn: "Time",
    });
  });
});
