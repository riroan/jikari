/**
 * 대답 연습 — 점원 말(표현 카드)을 듣고 내 대답을 말한다.
 * 점원 대사는 원어민 검수를 거친 표현 카드(e083 등)를 쓰고, 대답은 가게에서 실제로 쓰는 짧은 정형 표현.
 * 대답 문장은 아직 원어민 검수 전 — 고치면 여기서.
 */
export interface ReplyAnswer {
  /** {漢字|かな} 마크업 */
  jp: string;
  ko: string;
}

export interface ReplyPair {
  /** 점원이 하는 말 — 표현 카드 id */
  staffId: string;
  answers: readonly ReplyAnswer[];
}

const OK_PLEASE: ReplyAnswer = { jp: "はい、お{願|ねが}いします。", ko: "네, 부탁해요" };
const PLEASE: ReplyAnswer = { jp: "お{願|ねが}いします。", ko: "부탁해요" };
const NO_THANKS: ReplyAnswer = { jp: "{大丈夫|だいじょうぶ}です。", ko: "괜찮아요 (필요 없어요)" };

export const REPLY_PAIRS: readonly ReplyPair[] = [
  { staffId: "e083", answers: [OK_PLEASE, { jp: "そのままで{大丈夫|だいじょうぶ}です。", ko: "그냥 괜찮아요" }] },
  { staffId: "e084", answers: [OK_PLEASE, { jp: "そのままで{大丈夫|だいじょうぶ}です。", ko: "그냥 괜찮아요" }] },
  { staffId: "e085", answers: [PLEASE, { jp: "{袋|ふくろ}はいりません。", ko: "봉투는 필요 없어요" }, NO_THANKS] },
  { staffId: "e086", answers: [{ jp: "ポイントカードは{持|も}っていません。", ko: "포인트 카드는 없어요" }, { jp: "ないです。", ko: "없어요" }] },
  { staffId: "e089", answers: [{ jp: "ここで{食|た}べます。", ko: "여기서 먹을게요" }, { jp: "{持|も}ち{帰|かえ}りで。", ko: "포장이요" }] },
  { staffId: "e090", answers: [{ jp: "はい、{持|も}ち{帰|かえ}りで。", ko: "네, 포장이요" }, { jp: "ここで{食|た}べます。", ko: "여기서 먹을게요" }] },
  { staffId: "e091", answers: [{ jp: "これをお{願|ねが}いします。", ko: "이걸로 부탁해요" }, { jp: "もう{少|すこ}し{待|ま}ってください。", ko: "조금만 더 기다려 주세요" }] },
  { staffId: "e092", answers: [{ jp: "はい、{大丈夫|だいじょうぶ}です。", ko: "네, 괜찮아요" }] },
  { staffId: "e093", answers: [PLEASE, NO_THANKS] },
  { staffId: "e094", answers: [{ jp: "{一人|ひとり}です。", ko: "한 명이에요" }, { jp: "{二人|ふたり}です。", ko: "두 명이에요" }] },
  { staffId: "e097", answers: [{ jp: "ください。", ko: "주세요" }, NO_THANKS] },
  { staffId: "e098", answers: [{ jp: "カードでお{願|ねが}いします。", ko: "카드로 할게요" }, { jp: "{現金|げんきん}でお{願|ねが}いします。", ko: "현금으로 할게요" }] },
  { staffId: "e247", answers: [{ jp: "どのくらい{待|ま}ちますか。", ko: "얼마나 기다려요?" }, { jp: "じゃあ、また{来|き}ます。", ko: "그럼 다음에 올게요" }] },
  { staffId: "e096", answers: [{ jp: "ごちそうさまでした。", ko: "잘 먹었습니다 (식당에서 나갈 때)" }, { jp: "どうも。", ko: "고마워요" }] },
];
