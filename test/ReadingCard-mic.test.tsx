import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { ReadingCard } from "@/components/ReadingCard";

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

const item = { id: "s1", markup: "{駅|えき}に{行|い}きます。", ko: "역에 갑니다." };

describe("ReadingCard — 마이크로 읽고 확인", () => {
  it("읽기와 똑같이 들리면 정답을 열고 '정확하게 읽었어요'", () => {
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    const onResolved = vi.fn();
    render(<ReadingCard item={item} onResolved={onResolved} />);
    fireEvent.click(screen.getByRole("button", { name: "읽고 확인" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "えきにいきます" }]] }));
    expect(screen.getByText("정확하게 읽었어요")).toBeDefined();
    fireEvent.click(screen.getByRole("button", { name: "맞았어요" }));
    expect(onResolved).toHaveBeenCalledWith(true, false, true); // 음성으로 확인된 읽기
  });

  it("다르게 들리면 정답을 열지 않고 들린 말을 보여 준다", () => {
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    render(<ReadingCard item={item} onResolved={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "읽고 확인" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "えきにきます" }]] }));
    expect(screen.getByText(/다시 읽어 볼까요|거의 맞아요/)).toBeDefined();
    expect(screen.getByRole("button", { name: "정답 확인" })).toBeDefined();
  });

  it("음성 인식이 없는 브라우저에서는 마이크 버튼이 없다", () => {
    render(<ReadingCard item={item} onResolved={() => {}} />);
    expect(screen.queryByRole("button", { name: "읽고 확인" })).toBeNull();
  });
});

describe("ReadingCard — 후리가나에서 빠진 가나", () => {
  it("「{お疲|つか}れ」 꼴도 온전한 읽기로 판정한다", () => {
    (window as unknown as { SpeechRecognition: unknown }).SpeechRecognition = FakeRec;
    render(<ReadingCard item={{ id: "s2", markup: "{お疲|つか}れさまでした。", ko: "수고하셨습니다." }} onResolved={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "읽고 확인" }));
    act(() => FakeRec.last!.onresult!({ results: [[{ transcript: "おつかれさまでした" }]] }));
    expect(screen.getByText("정확하게 읽었어요")).toBeDefined();
  });
});
