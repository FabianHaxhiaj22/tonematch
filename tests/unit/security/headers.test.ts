import { describe, expect, it } from "vitest";
import { securityHeaders } from "@/lib/security/headers";

const byName = (dev = false) =>
  Object.fromEntries(securityHeaders({ dev }).map((h) => [h.key, h.value]));

const directives = (dev = false) =>
  Object.fromEntries(
    byName(dev)
      ["Content-Security-Policy"]!.split("; ")
      .map((d) => {
        const [name, ...sources] = d.split(" ");
        return [name, sources];
      }),
  );

describe("securityHeaders", () => {
  it("lets nothing connect, frame the app or post a form elsewhere", () => {
    const csp = directives();
    expect(csp["default-src"]).toEqual(["'self'"]);
    expect(csp["connect-src"]).toEqual(["'self'"]);
    expect(csp["worker-src"]).toEqual(["'self'"]);
    expect(csp["frame-ancestors"]).toEqual(["'none'"]);
    expect(csp["form-action"]).toEqual(["'self'"]);
    expect(csp["object-src"]).toEqual(["'none'"]);
    expect(csp["base-uri"]).toEqual(["'self'"]);
    expect(Object.values(csp).flat().join(" ")).not.toMatch(/https?:|\*/);
  });

  it("allows WebAssembly but not eval in production", () => {
    expect(directives()["script-src"]).toContain("'wasm-unsafe-eval'");
    expect(directives()["script-src"]).not.toContain("'unsafe-eval'");
    expect(directives(true)["script-src"]).toContain("'unsafe-eval'");
  });

  it("allows the camera for this site only, and no microphone or location", () => {
    expect(byName()["Permissions-Policy"]).toBe("camera=(self), microphone=(), geolocation=()");
  });

  it("sends the other headers, and keeps the site out of search engines for now", () => {
    expect(byName()).toMatchObject({
      "X-Frame-Options": "DENY",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
      "Strict-Transport-Security": "max-age=63072000",
      "X-Robots-Tag": "noindex, nofollow",
    });
  });
});
