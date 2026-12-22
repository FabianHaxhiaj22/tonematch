import { act, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { OvalGuide } from "@/features/analyze/OvalGuide";
import { useLocaleStore } from "@/store/locale";

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

describe("OvalGuide", () => {
  it("is a decorative oval with one caption, in both languages", () => {
    render(<OvalGuide />);
    const stage = screen.getByTestId("oval-guide");
    expect(stage.querySelector("svg")).toHaveAttribute("aria-hidden", "true");
    expect(stage.querySelector("ellipse")).not.toBeNull();
    expect(
      screen.getByText("Face the window and look straight at the camera."),
    ).toBeInTheDocument();
    act(() => useLocaleStore.getState().setLocale("sq"));
    expect(
      screen.getByText("Qëndro përballë dritares dhe shiko drejt kamerës."),
    ).toBeInTheDocument();
  });
});
