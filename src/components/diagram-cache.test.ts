import { beforeEach, describe, expect, it } from "vitest";
import { MERMAID_CACHE_MAX_CHARS, mermaidCache, rememberDiagram } from "./diagram-cache";

describe("mermaid diagram cache", () => {
  beforeEach(() => {
    mermaidCache.clear();
  });

  it("ignores a single SVG larger than the byte budget", () => {
    rememberDiagram("huge", "x".repeat(MERMAID_CACHE_MAX_CHARS + 1));
    expect(mermaidCache.size).toBe(0);
  });

  it("evicts oldest entries once total characters exceed the budget", () => {
    const quarter = Math.floor(MERMAID_CACHE_MAX_CHARS / 4);
    const half = Math.floor(MERMAID_CACHE_MAX_CHARS / 2);
    rememberDiagram("first", "a".repeat(quarter));
    rememberDiagram("second", "b".repeat(quarter));
    expect(mermaidCache.has("first")).toBe(true);
    rememberDiagram("third", "c".repeat(half));
    expect(mermaidCache.has("third")).toBe(true);
    expect(mermaidCache.has("second")).toBe(true);
    expect(mermaidCache.has("first")).toBe(true);
    rememberDiagram("fourth", "d".repeat(quarter));
    expect(mermaidCache.has("fourth")).toBe(true);
    expect(mermaidCache.has("first")).toBe(false);
  });
});
