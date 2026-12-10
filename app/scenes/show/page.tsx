"use client";

import { useState } from "react";
import { ModePageShell } from "@/components/ModePageShell";
import { RubyText } from "@/components/Furigana";
import { SpeakButton } from "@/components/SpeakButton";
import { useIsClient } from "@/lib/use-is-client";
import { useLocalPref } from "@/lib/use-local-pref";

/**
 * 보여 주는 카드(見せる) — 말이 막히거나 급할 때 화면을 크게 띄워 상대에게 보여 준다.
 * 주소·알레르기는 사용자가 넣는 칸 (이 기기에만 저장, 서버로 보내지 않는다).
 * 문장은 아직 원어민 검수 전.
 */
const ADDRESS_KEY = "jikari-show-address";
const ALLERGY_KEY = "jikari-show-allergy";
const anyText = (raw: string): raw is string => raw.length <= 200;

interface ShowCard {
  id: string;
  ko: string;
  /** {漢字|かな} 마크업. 사용자 칸은 따로 붙인다. */
  jp: string;
  /** 사용자 입력 — 주소는 문장 아래에 크게, 알레르기는 문장의 〇〇 자리에 */
  extra?: "address" | "allergy";
}

const CARDS: readonly ShowCard[] = [
  { id: "nihongo", ko: "일본어를 잘 못해요", jp: "すみません、{日本語|にほんご}があまり{話|はな}せません。" },
  { id: "write", ko: "여기에 적어 주시겠어요?", jp: "ここに{書|か}いていただけますか。" },
  { id: "slow", ko: "천천히 말씀해 주시겠어요?", jp: "ゆっくり{話|はな}していただけますか。" },
  { id: "address", ko: "이 주소로 가고 싶어요", jp: "この{住所|じゅうしょ}に{行|い}きたいです。", extra: "address" },
  { id: "allergy", ko: "알레르기가 있어요. 이게 들어 있나요?", jp: "〇〇のアレルギーがあります。〇〇は{入|はい}っていますか。", extra: "allergy" },
  { id: "hospital", ko: "가까운 병원을 알려 주세요", jp: "{近|ちか}くの{病院|びょういん}を{教|おし}えてください。" },
  { id: "lost", ko: "지갑을 잃어버렸어요", jp: "{財布|さいふ}をなくしてしまいました。" },
  { id: "ambulance", ko: "구급차를 불러 주세요", jp: "{救急車|きゅうきゅうしゃ}を{呼|よ}んでください。" },
  { id: "korean", ko: "영어나 한국어를 하는 분 계세요?", jp: "{英語|えいご}か{韓国語|かんこくご}を{話|はな}せる{方|かた}はいますか。" },
];

export default function ShowPage() {
  const mounted = useIsClient();
  return (
    <ModePageShell title="見せる" backHref="/scenes" backLabel="← 場面">
      {mounted ? <Show /> : null}
    </ModePageShell>
  );
}

function Show() {
  const [address, setAddress] = useLocalPref(ADDRESS_KEY, "", anyText);
  const [allergy, setAllergy] = useLocalPref(ALLERGY_KEY, "", anyText);
  const [open, setOpen] = useState<ShowCard | null>(null);
  // 알레르기는 문장 안(〇〇)에 넣고, 주소는 문장 아래 따로 크게 보인다.
  const jpOf = (c: ShowCard) => (c.extra === "allergy" && allergy ? c.jp.replaceAll("〇〇", allergy) : c.jp);
  const extraOf = (c: ShowCard) => (c.extra === "address" ? address : "");

  if (open) {
    const extra = extraOf(open);
    return (
      // 상대에게 보여 줄 화면 — 글자만 크게, 누르면 닫힌다.
      <button
        type="button"
        onClick={() => setOpen(null)}
        aria-label="닫기"
        className="w-full min-h-[70vh] flex flex-col items-start justify-center gap-6 text-left"
      >
        <span lang="ja" className="text-[34px] leading-[1.9] font-semibold text-[color:var(--fg)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
          <RubyText text={jpOf(open)} />
        </span>
        {extra && (
          <span lang="ja" className="text-[28px] leading-snug font-semibold text-[color:var(--fg)] break-all" style={{ fontFamily: "var(--font-jp-sans)" }}>
            {extra}
          </span>
        )}
        <span className="text-small text-[color:var(--fg-faint)]">{open.ko} · 누르면 닫혀요</span>
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <p className="text-small text-[color:var(--fg-soft)] leading-relaxed break-keep">
        말이 막히면 카드를 눌러 화면째 보여 주세요. 주소와 알레르기는 아래에 넣어 두면 카드에 함께 나와요 (이 기기에만 저장).
      </p>

      <div className="flex flex-col gap-3">
        <label className="flex flex-col gap-1 text-caption text-[color:var(--fg-faint)]">
          숙소 주소 (일본어로 복사해 붙이기)
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="大阪府大阪市…"
            className="bg-transparent border border-[color:var(--line)] rounded-sm px-3 min-h-11 text-body text-[color:var(--fg)]"
          />
        </label>
        <label className="flex flex-col gap-1 text-caption text-[color:var(--fg-faint)]">
          알레르기 음식 (예: えび, 卵, そば)
          <input
            value={allergy}
            onChange={(e) => setAllergy(e.target.value)}
            placeholder="えび"
            className="bg-transparent border border-[color:var(--line)] rounded-sm px-3 min-h-11 text-body text-[color:var(--fg)]"
          />
        </label>
      </div>

      <ul className="flex flex-col gap-px bg-[color:var(--line)] border border-[color:var(--line)] rounded-sm overflow-hidden">
        {CARDS.map((c) => (
          <li key={c.id} className="bg-[color:var(--bg)] flex items-center gap-2 pr-2">
            <button
              type="button"
              onClick={() => setOpen(c)}
              className="flex-1 min-w-0 text-left px-4 py-3 min-h-[56px] hover:bg-[color:var(--bg-deep)] transition-colors"
            >
              <span className="block text-small text-[color:var(--fg)]">{c.ko}</span>
              <span lang="ja" className="block text-caption text-[color:var(--fg-faint)]" style={{ fontFamily: "var(--font-jp-sans)" }}>
                <RubyText text={jpOf(c)} />
                {extraOf(c) && <> {extraOf(c)}</>}
              </span>
            </button>
            <SpeakButton text={jpOf(c)} />
          </li>
        ))}
      </ul>
    </div>
  );
}
