import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ShareCard } from "@/features/share/ShareCard";
import { loadRecommendData } from "@/lib/recommend";
import { buildResultsView } from "@/lib/results";
import type { CardContent, CardSize } from "@/lib/share";
import { useLocaleStore } from "@/store/locale";
import { WARM_SKIN, all } from "../results/fixtures";

const renderCard = vi.fn<(size: CardSize, content: CardContent) => Promise<Blob>>();
vi.mock("@/features/share/drawCard", () => ({
  renderCard: (size: CardSize, content: CardContent) => renderCard(size, content),
}));

const VIEW = buildResultsView(WARM_SKIN, all("warm"), loadRecommendData());
let urls = 0;
const revoked: string[] = [];

type ShareNavigator = {
  canShare?: (data?: ShareData) => boolean;
  share?: (data: ShareData) => Promise<void>;
};
const nav = navigator as unknown as ShareNavigator;

beforeEach(() => {
  urls = 0;
  revoked.length = 0;
  renderCard.mockReset();
  renderCard.mockImplementation(async (size) => new Blob([size], { type: "image/png" }));
  URL.createObjectURL = vi.fn(() => `blob:card-${++urls}`);
  URL.revokeObjectURL = vi.fn((url: string) => void revoked.push(url));
  act(() => useLocaleStore.getState().setLocale("en"));
});

afterEach(() => {
  delete nav.canShare;
  delete nav.share;
});

const download = () => screen.findByRole("link", { name: "Download" });

describe("ShareCard", () => {
  it("previews the story card and downloads it as tonematch-result-story.png", async () => {
    render(<ShareCard view={VIEW} />);
    expect(screen.getByRole("radio", { name: /Story/ })).toBeChecked();
    expect(screen.getByRole("status")).toHaveTextContent("Preparing your card…");
    const link = await download();
    expect(link).toHaveAttribute("download", "tonematch-result-story.png");
    expect(link).toHaveAttribute("href", "blob:card-1");
    const img = screen.getByRole("img", {
      name: /^Preview of your result card: Warm undertone · /,
    });
    expect(img).toHaveAttribute("src", "blob:card-1");
    expect(img).toHaveAttribute("width", "1080");
    expect(img).toHaveAttribute("height", "1920");
    // The card gets the view's strings and colours only.
    const [size, content] = renderCard.mock.calls[0]!;
    expect(size).toBe("story");
    expect(content.title).toBe("Warm undertone");
    expect(JSON.stringify(content)).not.toMatch(/blob:|data:/);
  });

  it("switches to the square card and revokes the story's URL", async () => {
    render(<ShareCard view={VIEW} />);
    await download();
    fireEvent.click(screen.getByRole("radio", { name: /Square/ }));
    await waitFor(() =>
      expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
        "download",
        "tonematch-result-square.png",
      ),
    );
    expect(renderCard).toHaveBeenLastCalledWith("square", expect.anything());
    expect(screen.getByRole("img")).toHaveAttribute("height", "1080");
    expect(revoked).toContain("blob:card-1");
  });

  it("revokes the URL when it goes away", async () => {
    const { unmount } = render(<ShareCard view={VIEW} />);
    await download();
    unmount();
    expect(revoked).toEqual(["blob:card-1"]);
  });

  it("makes the card in Albanian when the page is", async () => {
    act(() => useLocaleStore.getState().setLocale("sq"));
    render(<ShareCard view={VIEW} />);
    expect(await screen.findByRole("link", { name: "Shkarko" })).toBeInTheDocument();
    expect(renderCard.mock.calls.at(-1)![1].eyebrow).toBe("Rezultati yt");
  });

  it("has no Share button when the browser can't share files", async () => {
    render(<ShareCard view={VIEW} />);
    await download();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("has no Share button when canShare says no, or throws", async () => {
    nav.canShare = () => false;
    const { unmount } = render(<ShareCard view={VIEW} />);
    await download();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
    unmount();

    nav.canShare = () => {
      throw new TypeError("bad");
    };
    render(<ShareCard view={VIEW} />);
    await download();
    expect(screen.queryByRole("button", { name: "Share" })).toBeNull();
  });

  it("shares the PNG when it can, and ignores a cancelled share sheet", async () => {
    const share = vi.fn<(data: ShareData) => Promise<void>>(async () => {
      throw new DOMException("cancelled", "AbortError");
    });
    nav.canShare = (data?: ShareData) => !!data?.files?.length;
    nav.share = share;
    render(<ShareCard view={VIEW} />);
    fireEvent.click(await screen.findByRole("button", { name: "Share" }));
    await waitFor(() => expect(share).toHaveBeenCalled());
    const data = share.mock.calls[0]![0];
    const file = data.files![0]!;
    expect(file.name).toBe("tonematch-result-story.png");
    expect(file.type).toBe("image/png");
    expect(data.title).toBe("My ToneMatch result");
    expect(screen.getByRole("button", { name: "Share" })).toBeInTheDocument();
  });

  it("says so when the card can't be made", async () => {
    renderCard.mockRejectedValue(new Error("no canvas"));
    render(<ShareCard view={VIEW} />);
    expect(
      await screen.findByText("The card couldn't be made in this browser."),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Download" })).toBeDisabled();
  });
});
