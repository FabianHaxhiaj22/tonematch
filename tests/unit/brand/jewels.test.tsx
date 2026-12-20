import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { Gem } from "@/components/brand/Gem";
import { GEM_STOPS } from "@/components/brand/gems";
import { Ring, type RingMetal } from "@/components/brand/Ring";
import gemstones from "@/data/gemstones.json";
import metals from "@/data/metals.json";

const ids = (root: Element) => [...root.querySelectorAll("[id]")].map((e) => e.id);

describe("Ring and Gem", () => {
  it("have stops or a drawing for every metal and gemstone in the data", () => {
    expect(Object.keys(GEM_STOPS).sort()).toEqual(gemstones.gemstones.map((g) => g.id).sort());
    for (const m of metals.metals) {
      const { container } = render(<Ring metal={m.id as RingMetal} />);
      expect(container.querySelector("path")).not.toBeNull();
    }
  });

  it("never repeat a gradient id across instances", () => {
    const { container } = render(
      <>
        <Ring metal="silver" />
        <Ring metal="silver" />
        <Ring metal="mixed-metals" />
        <Gem stone="ruby" />
        <Gem stone="ruby" />
      </>,
    );
    const all = ids(container);
    expect(new Set(all).size).toBe(all.length);
  });

  it("are hidden from assistive technology", () => {
    const { container } = render(<Gem stone="pearl" />);
    expect(container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
  });
});
