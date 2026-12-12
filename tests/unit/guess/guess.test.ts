import { describe, expect, it } from "vitest";
import {
  compareGuess,
  GUESS_CLOSE_STEPS,
  guessPosition,
  scalePosition,
  UNDERTONE_GUESSES,
} from "@/lib/guess";
import { BUCKET_CENTRE } from "@/lib/results";

describe("compareGuess", () => {
  it("agrees when the guess is the reading's own label", () => {
    expect(compareGuess("warm", "warm", false)).toBe("agree");
    expect(compareGuess("neutral", "neutral", false)).toBe("agree");
    expect(compareGuess("cool", "cool", false)).toBe("agree");
  });

  it("is close one step away, e.g. Warm against Neutral, leaning warm", () => {
    expect(GUESS_CLOSE_STEPS).toBe(1);
    expect(compareGuess("warm", "neutral-warm", false)).toBe("close");
    expect(compareGuess("neutral", "neutral-cool", false)).toBe("close");
    expect(compareGuess("cool", "neutral-cool", false)).toBe("close");
  });

  it("is apart two or more steps away", () => {
    expect(compareGuess("warm", "neutral", false)).toBe("apart");
    expect(compareGuess("cool", "warm", false)).toBe("apart");
    expect(compareGuess("neutral", "warm", false)).toBe("apart");
  });

  it("says 'unsure' for Not sure, whatever the reading", () => {
    expect(compareGuess("unsure", "warm", false)).toBe("unsure");
    expect(compareGuess("unsure", "cool", true)).toBe("unsure");
  });

  it("doesn't compare with an uncertain reading", () => {
    expect(compareGuess("warm", "warm", true)).toBe("uncertain");
    expect(compareGuess("cool", "warm", true)).toBe("uncertain");
  });
});

describe("positions on the cool → warm line", () => {
  it("maps scores −1…+1 to 0…1 and clamps", () => {
    expect(scalePosition(-1)).toBe(0);
    expect(scalePosition(0)).toBe(0.5);
    expect(scalePosition(1)).toBe(1);
    expect(scalePosition(-3)).toBe(0);
    expect(scalePosition(2)).toBe(1);
  });

  it("puts a guess at the middle of its undertone bucket, in order", () => {
    expect(guessPosition("cool")).toBeCloseTo((BUCKET_CENTRE.cool + 1) / 2);
    expect(guessPosition("neutral")).toBeCloseTo(0.5, 1);
    expect(guessPosition("cool")).toBeLessThan(guessPosition("neutral"));
    expect(guessPosition("neutral")).toBeLessThan(guessPosition("warm"));
  });

  it("offers four answers, Not sure last", () => {
    expect(UNDERTONE_GUESSES).toEqual(["cool", "neutral", "warm", "unsure"]);
  });
});
