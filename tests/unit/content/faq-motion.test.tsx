import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { FaqPage } from "@/features/content/FaqPage";
import { useLocaleStore } from "@/store/locale";
import en from "@/i18n/messages/en.json";

beforeEach(() => act(() => useLocaleStore.getState().setLocale("en")));

const summary = (c: HTMLElement, id: string) => c.querySelector<HTMLElement>(`#faq-${id} summary`)!;

describe("/faq questions and side panel", () => {
  it("opening a question puts its drawing and question in the panel, not the answer", () => {
    const { container } = render(<FaqPage />);
    fireEvent.click(summary(container, "heic"));
    const panel = screen.getByTestId("faq-drawing");
    expect(panel).toHaveTextContent(en.faq.items.heic.q);
    expect(panel.querySelector("svg")).not.toBeNull();
    expect(panel).not.toHaveTextContent(en.faq.items.heic.a);
    expect(container.querySelector("#faq-heic")).toHaveTextContent(en.faq.items.heic.a);
    expect(container.querySelector("#faq-heic")).toHaveAttribute("data-current", "true");
  });

  it("moves between questions with the arrow keys, Home and End", () => {
    const { container } = render(<FaqPage />);
    const all = [...container.querySelectorAll<HTMLElement>("summary")];
    all[0]!.focus();
    fireEvent.keyDown(all[0]!, { key: "ArrowDown" });
    expect(all[1]).toHaveFocus();
    fireEvent.keyDown(all[1]!, { key: "End" });
    expect(all.at(-1)).toHaveFocus();
    fireEvent.keyDown(all.at(-1)!, { key: "Home" });
    expect(all[0]).toHaveFocus();
    fireEvent.keyDown(all[0]!, { key: "ArrowUp" });
    expect(all[0]).toHaveFocus();
  });

  it("never shows a question in the panel that the filter has hidden", () => {
    render(<FaqPage />);
    fireEvent.change(screen.getByRole("searchbox"), { target: { value: "iphone" } });
    expect(screen.getByTestId("faq-drawing")).toHaveTextContent(en.faq.items.heic.q);
  });
});
