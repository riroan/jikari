import { describe, it, expect, vi, afterEach } from "vitest";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { ReplyCard } from "@/components/ReplyCard";
import { REPLY_PAIRS } from "@/lib/reply-pairs";
import { dictationReading } from "@/lib/dictation";
import { nonJoyoChars } from "@/lib/joyo";
import type { ExpressionCard } from "@/lib/types";

vi.mock("@/lib/tts", () => ({ speak: vi.fn(), stopSpeaking: vi.fn() }));

class FakeRec {
  static last: FakeRec | null = null;
  lang = "";
  interimResults = false;
  maxAlternatives = 1;
  onresult: ((e: { results: { transcript: string }[][] }) => void) | null = null;
  onerror = null;
  onend = null;
  start() {
    FakeRec.last = this;
  }
  abort() {}
}

afterEach(() => {
  cleanup();
  delete (window as unknown as { SpeechRecognition?: unknown }).SpeechRecognition;
});

describe("REPLY_PAIRS 데이터", () => {
  const dir = path.join(process.cwd(), "data/seeds");
  const ids = new Set(
    readdirSync(dir)
      .filter((f) => f.startsWith("expressions") && f.endsWith(".json"))
      .flatMap((f) => (JSON.parse(readFileSync(path.join(dir, f), "utf8")) as ExpressionCard[]).map((c) => c.id)),
  );
  it("점원 말은 시드에 있는 표현 카드이고, 대답은 읽기를 뽑을 수 있고 상용한자 안이다", () => {
    for (const p of REPLY_PAIRS) {
      expect(ids.has(p.staffId), p.staffId).toBe(true);
      expect(p.answers.length, p.staffId).toBeGreaterThan(0);
      for (const a of p.answers) {
        expect(dictationReading(a.jp), a.jp).not.toBeNull();
        expect(nonJoyoChars(a.jp), a.jp).toEqual([]);
      }
    }
  });
});

const staff: ExpressionCard = {
  id: "e085",
  situation_ko: "편의점에서 봉투가 필요한지 물을 때",
  expression_jp: "袋はご利用ですか。",
  ruby: "{袋|ふくろ}はご{利用|りよう}ですか。",
  register: "polite",
  translation_ko: "봉투 필요하세요?",
};
const answers = REPLY_PAIRS.find((p) => p.staffId === "e085")!.answers;

describe("ReplyCard", () => {
  it("정해 둔 대답 중 하나로 말하면 정답, 대답 목록을 보여 준다", () => {
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    const onResolved = vi.fn();
    render(<ReplyCard staff={staff} answers={answers} onResolved={onResolved} />);
    expect(screen.queryByText("봉투 필요하세요?")).toBeNull(); // 뜻·글자는 처음엔 숨김
    fireEvent.click(screen.getByRole("button", { name: "대답하기" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "袋はいりません" }]] }));
    expect(screen.getByText("잘 대답했어요")).toBeDefined();
    expect(screen.getByText("이렇게 대답해요")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(true, true); // 음성으로 확인된 대답
  });

  it("다른 말이면 정답을 열지 않고 다시 대답하게 한다", () => {
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    render(<ReplyCard staff={staff} answers={answers} onResolved={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "대답하기" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "ありがとう" }]] }));
    expect(screen.getByText("다시 대답해 볼까요?")).toBeDefined();
    expect(screen.queryByText("이렇게 대답해요")).toBeNull();
  });

  it("글자 보기를 누르면 점원 말이 보이고, 정답 보기는 오답으로 넘어간다", () => {
    const onResolved = vi.fn();
    render(<ReplyCard staff={staff} answers={answers} onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "글자 보기" }));
    expect(document.body.textContent).toContain("はご");
    fireEvent.click(screen.getByRole("button", { name: "정답 보기" }));
    fireEvent.click(screen.getByRole("button", { name: "다음 문제" }));
    expect(onResolved).toHaveBeenCalledWith(false, false);
  });
});
