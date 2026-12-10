import { useCallback, useEffect, useRef, useState } from "react";
import { stopSpeaking } from "./tts";

/* 최소한의 Web Speech 인식 타입 (lib.dom에 없음). */
export interface Recognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  abort(): void;
}
type RecognitionCtor = new () => Recognition;

function getCtor(): RecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

const ERRORS: Record<string, string> = {
  "not-allowed": "마이크나 음성 인식 권한이 꺼져 있어요. 설정에서 허용하거나 아래로 직접 확인할 수 있어요.",
  "service-not-allowed": "마이크나 음성 인식 권한이 꺼져 있어요. 설정에서 허용하거나 아래로 직접 확인할 수 있어요.",
  "no-speech": "목소리가 들리지 않았어요.",
  "audio-capture": "마이크를 찾지 못했어요.",
  network: "음성 인식 서버에 닿지 못했어요.",
};

/**
 * 일본어 음성 인식 한 번 — 말하기·음독·대답 카드가 함께 쓴다.
 * listen(onResult, onFail): 인식 후보들 또는 사용자에게 보일 실패 문구 중 하나로 끝난다.
 * 판정과 화면 상태는 카드 몫.
 */
export function useRecognizer() {
  const [ctor] = useState(getCtor);
  const recRef = useRef<Recognition | null>(null);

  // abort()가 onend를 불러 상태를 덮어쓰지 않도록 핸들러를 먼저 뗀다.
  const stop = useCallback(() => {
    const r = recRef.current;
    if (!r) return;
    r.onresult = r.onerror = r.onend = null;
    r.abort();
    recRef.current = null;
  }, []);
  useEffect(() => stop, [stop]);

  const listen = (onResult: (alternatives: string[]) => void, onFail: (message: string) => void) => {
    if (!ctor) return;
    // iOS 오디오 세션: 재생 중이면 마이크가 막히거나 소리가 겹친다.
    stopSpeaking();
    stop();
    const rec = new ctor();
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.maxAlternatives = 3;
    let got = false;
    rec.onresult = (e) => {
      got = true;
      onResult(Array.from(e.results[0] ?? [], (a) => a.transcript));
    };
    rec.onerror = (e) => {
      if (e.error === "aborted") return;
      got = true;
      onFail(ERRORS[e.error] ?? "음성 인식이 잘 되지 않았어요.");
    };
    rec.onend = () => {
      if (!got) onFail("목소리가 들리지 않았어요.");
    };
    recRef.current = rec;
    try {
      rec.start();
    } catch {
      onFail("음성 인식을 시작하지 못했어요.");
    }
  };

  return { supported: !!ctor, listen, stop };
}
