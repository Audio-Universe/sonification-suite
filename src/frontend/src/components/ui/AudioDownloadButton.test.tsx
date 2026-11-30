import { describe, expect, it, vi } from "vitest";
import { renderWithProviders, screen, userEvent } from "../../test/test-utils";
import AudioDownloadButton from "./AudioDownloadButton";

describe("AudioDownloadButton", () => {
  it("offers audio formats and invokes the download callback", async () => {
    const user = userEvent.setup();
    const onDownload = vi.fn();
    renderWithProviders(
      <AudioDownloadButton
        audioFileRef="session:mix.wav"
        fileName="Night sky mix"
        audioKey="mix-1"
        audioSystem="stereo"
        isLayer={false}
        soniReady
        volume={0.75}
        onDownload={onDownload}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Download/ }));
    const mp3 = await screen.findByRole("menuitem", { name: "Download MP3" });
    expect(mp3).toHaveAttribute(
      "href",
      expect.stringContaining("audio_format=mp3"),
    );
    await user.click(mp3);
    expect(onDownload).toHaveBeenCalledOnce();
  });

  it("prevents downloading a layer before sonification is ready", () => {
    renderWithProviders(
      <AudioDownloadButton
        audioFileRef="layer.wav"
        fileName="Layer 1"
        audioKey={1}
        audioSystem="stereo"
        isLayer
        soniReady={false}
        volume={1}
      />,
    );

    expect(
      screen.getByRole("button", { name: "Layer audio" }),
    ).toBeDisabled();
  });
});
