import { afterEach, describe, expect, it, vi } from "vitest";
import { applyMemo, cleanMemoText, loadMemos, MEMOS_CAP, MEMO_MAX, normalizeMemos, setMemo } from "@/lib/memos";

afterEach(() => vi.unstubAllGlobals());

describe("applyMemo", () => {
  it("creates, replaces, and deletes on empty", () => {
    let l = applyMemo([], "kanji:a", " 하나 ", 1);
    expect(l).toEqual([{ key: "kanji:a", text: "하나", at: 1 }]);
    l = applyMemo(l, "kanji:a", "둘", 2);
    expect(l).toEqual([{ key: "kanji:a", text: "둘", at: 2 }]);
    expect(applyMemo(l, "kanji:a", "  ", 3)).toEqual([]);
  });
  it("limits to MEMO_MAX chars", () => {
    expect([...applyMemo([], "k:a", "가".repeat(MEMO_MAX + 100), 1)[0].text]).toHaveLength(MEMO_MAX);
  });
  it("caps, dropping the oldest", () => {
    let l = applyMemo([], "k:0", "x", 0);
    for (let i = 1; i <= MEMOS_CAP; i++) l = applyMemo(l, `k:${i}`, "x", i);
    expect(l).toHaveLength(MEMOS_CAP);
    expect(l.some((m) => m.key === "k:0")).toBe(false);
  });
});

describe("storage", () => {
  it("round-trips through localStorage", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("localStorage", { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) });
    vi.stubGlobal("window", { dispatchEvent: () => true });
    setMemo("vocab:x", "연상", 5);
    expect(loadMemos()).toEqual([{ key: "vocab:x", text: "연상", at: 5 }]);
  });
});

describe("cleanMemoText / normalizeMemos", () => {
  it("keeps line breaks but trims, unifies CRLF and squeezes blank lines", () => {
    expect(cleanMemoText("  첫 줄 \r\n둘째 줄\n\n\n\n셋째  ")).toBe("첫 줄\n둘째 줄\n\n셋째");
  });
  it("allows up to 300 chars (code points, not UTF-16 units)", () => {
    expect(MEMO_MAX).toBe(300);
    expect([...cleanMemoText("𠮷".repeat(400))]).toHaveLength(MEMO_MAX);
  });
  it("drops malformed entries and keeps only the newest memo per card", () => {
    const out = normalizeMemos([
      { key: "vocab:a", text: "옛 메모", at: 1 },
      { key: "vocab:a", text: "새 메모", at: 5 },
      { key: "vocab:b", text: "   ", at: 2 },
      { key: 3, text: "x", at: 1 },
      { key: "k".repeat(200), text: "too long key", at: 1 },
      null,
    ]);
    expect(out).toEqual([{ key: "vocab:a", text: "새 메모", at: 5 }]);
    expect(normalizeMemos("nope")).toEqual([]);
  });
});
