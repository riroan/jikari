import type { ExpressionCard } from "./types";

/**
 * 일본 생활 장면 — 일상표현 카드를 상황 설명(situation_ko)으로 묶는다.
 * 장면별 회화(/scenes)의 익힘 현황과 순발력 말하기(/quick?set=scene:<id>)가 함께 쓴다.
 * 한 카드가 여러 장면에 들어가도 된다.
 */

/** 「생존」 묶음: 되묻기·버티기 표현(sv…) + 같은 용도로 이미 있던 표현. */
const SURVIVAL_EXISTING = new Set(["e014", "e032", "e033", "e034", "e035", "e048", "e078", "e079", "e080"]);
export const isSurvival = (id: string) => id.startsWith("sv") || SURVIVAL_EXISTING.has(id);

/**
 * 점원·직원이 하는 말(温めますか·いらっしゃいませ·満席です…) — 알아들을 말이지 내가 할 말이 아니라
 * 말하기·장면별 익힘에서 뺀다. 듣기·표현 퀴즈에는 그대로 나온다.
 */
export const STAFF_LINES = new Set([
  "e013", "e083", "e084", "e085", "e086", "e087", "e088", "e089", "e090",
  "e091", "e092", "e093", "e094", "e095", "e096", "e097", "e098", "e247", "e338",
]);

/** 순발력 말하기 「가게·식당」 탭. */
export const SHOP_SCENE = /가게|식당|편의점|점원|주문|계산|메뉴|카페|술집|약국|마트|영수증|봉투/;

export interface Scene {
  id: string;
  ko: string;
  jp: string;
  test: (c: ExpressionCard) => boolean;
}

const bySituation = (re: RegExp) => (c: ExpressionCard) => re.test(c.situation_ko);

export const SCENES: readonly Scene[] = [
  { id: "repair", ko: "되묻기·버티기", jp: "聞き返す", test: (c) => isSurvival(c.id) },
  { id: "shop", ko: "편의점·가게", jp: "買い物", test: bySituation(/가게|편의점|계산|영수증|봉투|마트|옷가게|가격|사이즈|색상|포인트 카드|교환|포장|입어/) },
  { id: "food", ko: "식당·술집", jp: "食事", test: bySituation(/식당|주문|메뉴|술집|카페|술자리|음식|맛있|물을 달라|리필|곱빼기/) },
  { id: "transit", ko: "교통·길 찾기", jp: "交通", test: bySituation(/역|전철|버스|택시|길|환승|지하철|개찰|지도|출구/) },
  { id: "stay", ko: "숙소·동네", jp: "住まい", test: bySituation(/호텔|체크인|체크아웃|숙소|짐|열쇠|와이파이|이웃|집주인|쓰레기/) },
  { id: "health", ko: "병원·약국", jp: "病院", test: bySituation(/병원|약국|약을|아프|열이|기침|콧물|증상|다쳤|컨디션|몸이/) },
  { id: "social", ko: "사람 사귀기", jp: "交流", test: bySituation(/처음 만난|자기소개|친구|취미|이웃|초대|헤어질|오랜만|맞장구|칭찬/) },
  { id: "trip", ko: "공항·여행", jp: "旅行", test: bySituation(/공항|비행기|입국|여행|관광|신칸센|면세|온천|매표소/) },
  { id: "errand", ko: "미용실·은행·우체국", jp: "用事", test: bySituation(/미용실|은행|우체국|세탁소|관공서/) },
  { id: "rent", ko: "방 구하기·집 고치기", jp: "部屋探し", test: bySituation(/부동산|집주인|관리인/) },
  { id: "work", ko: "회사·아르바이트", jp: "仕事", test: bySituation(/회사|상사|동료|아르바이트|면접|회의|업무|직장/) },
  { id: "fun", ko: "취미·놀이", jp: "遊び", test: bySituation(/취미|콘서트|게임|노래방|영화|만화|축구|헬스장|가수/) },
  { id: "heart", ko: "마음 전하기", jp: "気持ち", test: bySituation(/좋아하는 사람|데이트|연인|고백|다툰|위로|고민|풀이 죽|결혼|힘든 일|화해/) },
  { id: "emergency", ko: "긴급·분실", jp: "緊急", test: bySituation(/잃어버|분실|도와|급한|경찰|지진|위험|길을 잃/) },
];

export const sceneById = (id: string) => SCENES.find((s) => s.id === id);

/** 장면의 내가 말할 표현 (점원 말 제외). */
export function sceneCards(scene: Scene, cards: readonly ExpressionCard[]): ExpressionCard[] {
  return cards.filter((c) => !STAFF_LINES.has(c.id) && scene.test(c));
}
