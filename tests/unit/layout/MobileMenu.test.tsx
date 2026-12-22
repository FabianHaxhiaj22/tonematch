import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { useLocaleStore } from "@/store/locale";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

beforeEach(() => {
  nav.pathname = "/";
  act(() => useLocaleStore.getState().setLocale("en"));
});

const menuButton = () => screen.getByRole("button", { name: "Menu" });
/** The phone menu's links (the desktop nav is the other "Main" navigation). */
const panel = () => document.getElementById(menuButton().getAttribute("aria-controls")!)!;

describe("mobile menu", () => {
  it("is closed by default: the panel is hidden and the button says so", () => {
    render(<SiteHeader />);
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(panel()).not.toBeVisible();
  });

  it("opens and closes with the button, and lists the page links", () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    expect(panel()).toBeVisible();
    const links = within(panel()).getAllByRole("link");
    expect(links.map((l) => [l.textContent, l.getAttribute("href")])).toEqual([
      ["Analyse", "/analyze"],
      ["Guide", "/guide"],
      ["FAQ", "/faq"],
      ["About", "/about"],
    ]);
    fireEvent.click(menuButton());
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("Escape closes it and returns focus to the button", () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    within(panel()).getAllByRole("link")[1]!.focus();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
    expect(menuButton()).toHaveFocus();
  });

  it("other keys leave it open", () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    fireEvent.keyDown(document, { key: "Enter" });
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
  });

  it("choosing a link closes it", () => {
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    fireEvent.click(within(panel()).getByRole("link", { name: "FAQ" }));
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("a route change closes it (back button included)", () => {
    const { rerender } = render(<SiteHeader />);
    fireEvent.click(menuButton());
    nav.pathname = "/guide";
    rerender(<SiteHeader />);
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("a click outside closes it; a click inside doesn't", () => {
    render(
      <>
        <SiteHeader />
        <p>outside</p>
      </>,
    );
    fireEvent.click(menuButton());
    fireEvent.pointerDown(panel());
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    fireEvent.pointerDown(screen.getByText("outside"));
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("closes when keyboard focus leaves it, not when it moves into the panel", () => {
    render(
      <>
        <SiteHeader />
        <button type="button">after</button>
      </>,
    );
    fireEvent.click(menuButton());
    const first = within(panel()).getAllByRole("link")[0]!;
    fireEvent.blur(menuButton(), { relatedTarget: first });
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    fireEvent.blur(menuButton(), { relatedTarget: null });
    expect(menuButton()).toHaveAttribute("aria-expanded", "true");
    fireEvent.blur(first, { relatedTarget: screen.getByRole("button", { name: "after" }) });
    expect(menuButton()).toHaveAttribute("aria-expanded", "false");
  });

  it("marks the current page in both navigations", () => {
    nav.pathname = "/faq";
    render(<SiteHeader />);
    fireEvent.click(menuButton());
    expect(within(panel()).getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    expect(within(panel()).getByRole("link", { name: "Guide" })).not.toHaveAttribute(
      "aria-current",
    );
    const desktop = screen
      .getAllByRole("navigation", { name: "Main" })
      .find((n) => !panel().contains(n))!;
    expect(within(desktop).getByRole("link", { name: "FAQ" })).toHaveAttribute(
      "aria-current",
      "page",
    );
  });

  it("is labelled in Albanian", () => {
    render(<SiteHeader />);
    act(() => useLocaleStore.getState().setLocale("sq"));
    fireEvent.click(screen.getByRole("button", { name: "Menyja" }));
    expect(screen.getAllByRole("link", { name: "Pyetje" }).length).toBeGreaterThan(0);
  });
});
