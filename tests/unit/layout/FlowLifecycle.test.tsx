import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FlowLifecycle } from "@/components/layout/FlowLifecycle";
import { setAnalyserForTests } from "@/features/analyze/runAnalysis";
import { useAnalysisStore } from "@/store/analysis";
import { useFlowStore } from "@/store/flow";
import { fakeAnalyser, SUMMARY } from "../analyze/fakes";

const nav = vi.hoisted(() => ({ pathname: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => nav.pathname }));

const dispose = vi.fn();

beforeEach(() => {
  dispose.mockClear();
  setAnalyserForTests({ ...fakeAnalyser().analyser, dispose });
  vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:photo");
  vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => {});
  act(() => {
    useFlowStore.setState({ photo: null });
    useAnalysisStore.getState().reset();
  });
});

afterEach(() => {
  setAnalyserForTests(null);
  vi.restoreAllMocks();
});

const choosePhoto = () =>
  act(() => useFlowStore.getState().setPhoto(new File(["x"], "me.jpg", { type: "image/jpeg" })));

describe("FlowLifecycle: the photo is cleared when the user leaves /analyze", () => {
  it.each(["/", "/quiz", "/results", "/about"])("releases the photo on %s", (to) => {
    nav.pathname = "/analyze";
    const { rerender } = render(<FlowLifecycle />);
    choosePhoto();
    nav.pathname = to;
    rerender(<FlowLifecycle />);
    expect(useFlowStore.getState().photo).toBeNull();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:photo");
    expect(dispose).toHaveBeenCalledOnce();
  });

  it("cancels a running scan and forgets it", () => {
    nav.pathname = "/analyze";
    const { rerender } = render(<FlowLifecycle />);
    choosePhoto();
    act(() => useAnalysisStore.getState().start());
    nav.pathname = "/quiz";
    rerender(<FlowLifecycle />);
    expect(dispose).toHaveBeenCalledOnce();
    expect(useFlowStore.getState().photo).toBeNull();
    expect(useAnalysisStore.getState().phase).toEqual({ status: "idle" });
  });

  it.each(["done", "review"] as const)(
    "releases an analysed photo (%s) anywhere but /analyze, e.g. on /quiz (M7, D-042)",
    (status) => {
      nav.pathname = "/analyze";
      const { rerender } = render(<FlowLifecycle />);
      choosePhoto();
      act(() =>
        useAnalysisStore.setState({
          phase: { status, warnings: [], summary: SUMMARY, size: { width: 1, height: 1 } },
        }),
      );
      nav.pathname = "/quiz";
      rerender(<FlowLifecycle />);
      expect(useFlowStore.getState().photo).toBeNull();
      expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:photo");
    },
  );

  const analysed = () =>
    act(() =>
      useAnalysisStore.setState({
        phase: {
          status: "review",
          warnings: [],
          summary: SUMMARY,
          size: { width: 1, height: 1 },
        },
      }),
    );
  const visit = (...paths: string[]) => {
    nav.pathname = paths[0]!;
    const { rerender } = render(<FlowLifecycle />);
    return (then: () => void) => {
      then();
      for (const path of paths.slice(1)) {
        nav.pathname = path;
        rerender(<FlowLifecycle />);
      }
      return useAnalysisStore.getState().phase.status;
    };
  };

  it("forgets what was read from the photo on the main screen (D-063)", () => {
    expect(visit("/analyze", "/")(analysed)).toBe("idle");
  });

  it("keeps the numbers from the questions to the main screen and back", () => {
    expect(visit("/quiz", "/", "/quiz")(analysed)).toBe("review");
    expect(visit("/quiz", "/analyze")(analysed)).toBe("review");
  });

  it("starts with a new photo when the scan is started from the main screen", () => {
    expect(visit("/results", "/", "/analyze")(analysed)).toBe("idle");
  });

  it("doesn't clear a photo chosen on the landing page before navigating into the flow", () => {
    nav.pathname = "/";
    const { rerender } = render(<FlowLifecycle />);
    choosePhoto(); // PhotoPicker on "/" sets the photo, then router.push("/analyze")
    rerender(<FlowLifecycle />); // same pathname: no effect re-run
    expect(useFlowStore.getState().photo).not.toBeNull();
    nav.pathname = "/analyze";
    rerender(<FlowLifecycle />);
    expect(useFlowStore.getState().photo).not.toBeNull();
  });
});
