import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render } from "@testing-library/react";

const speak = vi.fn();
vi.mock("@/lib/tts", async (orig) => ({ ...(await orig<typeof import("@/lib/tts")>()), speak: (t: string) => speak(t) }));

afterEach(() => {
  cleanup();
  speak.mockReset();
  localStorage.removeItem("jikari-study-autoplay");
});

describe("StudyCard 자동 발음", () => {
  it("설정을 켜면 카드가 바뀔 때마다 한 번 재생, 끄면 재생하지 않는다", async () => {
    const { StudyCard, STUDY_AUTOPLAY_KEY } = await import("@/components/StudyCard");
    const props = { position: 1, total: 2, onPrev: () => {}, onNext: () => {} };
    const { rerender } = render(<StudyCard body={<div>a</div>} speak="あ" {...props} />);
    expect(speak).not.toHaveBeenCalled();
    cleanup();
    localStorage.setItem(STUDY_AUTOPLAY_KEY, "on");
    const r = render(<StudyCard body={<div>a</div>} speak="あ" {...props} />);
    expect(speak).toHaveBeenCalledWith("あ");
    r.rerender(<StudyCard body={<div>b</div>} speak="い" {...props} />);
    expect(speak).toHaveBeenLastCalledWith("い");
    expect(speak).toHaveBeenCalledTimes(2);
    void rerender;
  });
});
