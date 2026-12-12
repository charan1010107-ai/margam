import { describe, expect, it, vi, afterEach } from "vitest";
import en from "@/locales/en.json";
import te from "@/locales/te.json";
import katex from "katex";

function collectKeys(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) {
    return [`${prefix}[]::${obj.length}`].concat(
      obj.flatMap((item, i) => collectKeys(item, `${prefix}[${i}]`))
    );
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => {
      const next = prefix ? `${prefix}.${k}` : k;
      return [next, ...collectKeys(v, next)];
    });
  }
  return [];
}

describe("Locale parity", () => {
  it("keeps en.json and te.json structurally identical", () => {
    const enKeys = collectKeys(en).sort();
    const teKeys = collectKeys(te).sort();
    expect(teKeys).toEqual(enKeys);
  });
});

describe("Production sample guard", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.resetModules();
  });

  it("excludes sample fixtures in production even if ALLOW_SAMPLE_FIXTURES=true", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("ALLOW_SAMPLE_FIXTURES", "true");
    vi.stubEnv(
      "DATABASE_URL",
      "postgresql://margam_runtime:pw@127.0.0.1:5432/margam"
    );
    vi.stubEnv("BETTER_AUTH_SECRET", "12345678901234567890");

    const { isSampleAllowed } = await import("@/lib/env");
    expect(isSampleAllowed()).toBe(false);
  });
});

describe("KaTeX safety", () => {
  it("disables unsafe commands when trust is false", () => {
    const html = katex.renderToString("\\href{javascript:alert(1)}{click}", {
      trust: false,
      strict: false,
      throwOnError: false,
    });
    expect(html).not.toContain("<a ");
    expect(html).not.toContain("href=");
  });
});
