import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { OvalGuide } from "@/features/analyze/OvalGuide";
import {
  flipTransform,
  HANDOFF_MAX_AGE_MS,
  rememberStage,
  takeStage,
} from "@/features/analyze/handoff";
import { PhotoPicker } from "@/features/photo/PhotoPicker";
import { useLocaleStore } from "@/store/locale";

const files = (name = "me.jpg") => ({
  types: ["Files"],
  files: [new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0])], name, { type: "image/jpeg" })],
});

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

describe("dragging a file over the page", () => {
  it("lights up the drop zone, says 'Drop it here', and resets smoothly on leaving", () => {
    const { container } = render(<PhotoPicker />);
    const zone = container.firstElementChild!;
    expect(zone).not.toHaveAttribute("data-dragging");
    fireEvent.dragEnter(window, { dataTransfer: files() });
    expect(zone).toHaveAttribute("data-dragging", "true");
    expect(zone).toHaveTextContent("Drop it here");
    fireEvent.dragLeave(window, { dataTransfer: files() });
    expect(zone).not.toHaveAttribute("data-dragging");
    expect(zone).toHaveTextContent("or drop it here");
  });

  it("stays lit while the pointer crosses child elements (enter and leave are counted)", () => {
    const { container } = render(<PhotoPicker />);
    const zone = container.firstElementChild!;
    fireEvent.dragEnter(window, { dataTransfer: files() });
    fireEvent.dragEnter(window, { dataTransfer: files() });
    fireEvent.dragLeave(window, { dataTransfer: files() });
    expect(zone).toHaveAttribute("data-dragging", "true");
    fireEvent.dragLeave(window, { dataTransfer: files() });
    expect(zone).not.toHaveAttribute("data-dragging");
  });

  it("ignores dragged text or links", () => {
    const { container } = render(<PhotoPicker />);
    fireEvent.dragEnter(window, { dataTransfer: { types: ["text/plain"], files: [] } });
    expect(container.firstElementChild).not.toHaveAttribute("data-dragging");
  });

  it("takes a file dropped anywhere on the page, not only on the box", async () => {
    const onPicked = vi.fn();
    render(<PhotoPicker onPicked={onPicked} />);
    fireEvent.drop(document.body, { dataTransfer: files() });
    await vi.waitFor(() => expect(onPicked).toHaveBeenCalledOnce());
  });

  it("shows a rejection in the box with a gentle rise (not an abrupt swap)", async () => {
    render(<PhotoPicker />);
    fireEvent.drop(document.body, {
      dataTransfer: {
        types: ["Files"],
        files: [new File([new Uint8Array(8)], "a.txt", { type: "text/plain" })],
      },
    });
    const alert = await screen.findByText(/can't read this file/i);
    expect(alert).toHaveClass("tm-rise");
  });
});

describe("the stage", () => {
  it("reacts to a drag, and nudges (rather than swaps layout) on an error", () => {
    const { rerender } = render(<OvalGuide />);
    const stage = screen.getByTestId("oval-guide");
    expect(stage).toHaveAttribute("data-state", "idle");
    rerender(<OvalGuide state="drag" />);
    expect(stage).toHaveAttribute("data-state", "drag");
    expect(stage).toHaveTextContent("Drop it here");
    rerender(<OvalGuide state="error" />);
    expect(stage.querySelector("svg")).toHaveClass("tm-nudge");
  });
});

describe("the hand-off", () => {
  it("is used once, and only while fresh", () => {
    rememberStage({ left: 10, top: 20, width: 300, height: 400 }, 1000);
    expect(takeStage(1000 + HANDOFF_MAX_AGE_MS + 1)).toBeNull();
    rememberStage({ left: 10, top: 20, width: 300, height: 400 }, 1000);
    expect(takeStage(1100)).toEqual({ left: 10, top: 20, width: 300, height: 400 });
    expect(takeStage(1100)).toBeNull();
  });

  it("ignores a stage that was not on screen (zero size)", () => {
    rememberStage({ left: 0, top: 0, width: 0, height: 0 }, 1000);
    expect(takeStage(1000)).toBeNull();
  });

  it("puts the new box back over the old one", () => {
    const from = { left: 100, top: 100, width: 400, height: 300 };
    const to = { left: 300, top: 150, width: 200, height: 150 };
    expect(flipTransform(from, to)).toBe("translate(-200px, -50px) scale(2, 2)");
  });
});
