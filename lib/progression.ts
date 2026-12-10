/**
 * 포인트·급단(級段)·보상. 문제를 맞힐 때 생기는 값 하나가 두 곳에 쌓인다:
 *   xp     — 평생 누적, 줄지 않음 → 급단
 *   points — xp - spent, 보상에 쓰는 잔액
 * ELO(rating)가 "실력"(오르내림)이라면 이건 "노력"(쌓이기만)이다. 순수 함수만 — store가 부른다.
 */
import { keyDaysAgo, toLocalDateKey } from "./heatmap";
import type { HeatmapData } from "./types";
import { SLOT_KO, cosmeticById, type EquipSlot } from "./cosmetics";

export interface Reward {
  id: string;
  name: string;
  cost: number;
}

export interface LedgerEntry {
  at: number;
  label: string;
  cost: number;
}

export interface Progression {
  xp: number;
  spent: number;
  /** 보유한 휴식권 (0..FREEZE_MAX). */
  freezes: number;
  /** 휴식권이 지켜 준 날 (YYYY-MM-DD) — 연속 학습 계산에서 공부한 날로 친다. */
  frozenDays: string[];
  /** 해금한 색 테마 id. */
  palettes: string[];
  /** 적용 중인 색 테마 ("" = 기본). */
  palette: string;
  /** 산 꾸미기 아이템 id (lib/cosmetics, `frame:kin` 등). */
  items: string[];
  /** 슬롯별 장착 아이템 id ("" = 기본). */
  equip: Record<EquipSlot, string>;
  /** 내가 정한 보상 목록. */
  rewards: Reward[];
  /** 지운 보상 id (병합에서 되살아나지 않게). */
  removed: string[];
  /** 포인트 사용 내역, 최신순. */
  ledger: LedgerEntry[];
  /** 급단 index → 처음 도달한 시각. */
  rankAt: Record<string, number>;
  /** 반복 적립 방지: dayCounts는 `day` 하루 동안 카드별 정답 수. */
  day: string;
  dayCounts: Record<string, number>;
  /** 하루 목표 보너스 / 7일 연속 보너스를 마지막으로 받은 날. */
  bonusDay: string;
  streakDay: string;
}

export const DEFAULT_PROGRESSION: Progression = {
  xp: 0,
  spent: 0,
  freezes: 0,
  frozenDays: [],
  palettes: [],
  palette: "",
  items: [],
  equip: { frame: "", skin: "", stamp: "" },
  rewards: [],
  removed: [],
  ledger: [],
  rankAt: {},
  day: "",
  dayCounts: {},
  bonusDay: "",
  streakDay: "",
};

/** 저장본(서버 JSON·옛 상태)을 빈 칸 없이 채운다. */
export function normalizeProgression(raw: unknown): Progression {
  const p = (raw && typeof raw === "object" ? raw : {}) as Partial<Progression>;
  return { ...DEFAULT_PROGRESSION, ...p, equip: { ...DEFAULT_PROGRESSION.equip, ...p.equip } };
}

// ---------- 적립 ----------------------------------------------------------

/**
 * 밸런스 검증(180일 시뮬레이션, 2026-11-06) 반영: 복습 예정 보너스는 뺐다 — 적립을 15~23%
 * 부풀리면서 복습 유도는 /review·홈 due 수가 이미 한다. 하루 목표 보너스는 목표가 20보다
 * 낮으면 목표만큼만 (목표 10으로 +20 파밍 방지).
 */
export const EARN = {
  choice: 1,
  typed: 2,
  /** 소리 내어 말한 답이 음성 인식으로 확인되면 typed에 더 얹는다 — 회화에 가장 가까운 연습. */
  spoken: 1,
  /** 오늘의 말하기 미션: 음성으로 확인된 정답 이만큼이면 하루 한 번 speakBonus. */
  speakGoal: 10,
  speakBonus: 15,
  mastered: 5,
  dailyGoal: 20,
  week: 50,
  /** 같은 카드는 하루 이만큼까지만 적립 (무한 모드 반복 방지). */
  perCardPerDay: 2,
} as const;

/**
 * 난이도 가산점 — lib/rating 척도(1000 = N5 … 2000 = N1, 활용형·높임말도 같은 축).
 * 정수 포인트라 배율 대신 계단: N5·N4 +0 / N3급(≥1500) +1 / N2·N1급(≥1750) +2.
 * 1500 경계라 N4 문법인 가능형·의지형은 +0. 난이도를 모르는 답(연습 모드 등)도 +0.
 */
export function difficultyBonus(difficulty?: number): number {
  if (difficulty === undefined) return 0;
  return difficulty >= 1750 ? 2 : difficulty >= 1500 ? 1 : 0;
}

export interface AnswerContext {
  /** 반복 판정용 카드 키 (cardKey). */
  key: string;
  correct: boolean;
  typed: boolean;
  /** 음성 인식으로 확인된 말하기 답 (typed 위에 EARN.spoken). */
  spoken?: boolean;
  /** lib/rating 난이도 (없으면 가산 없음). */
  difficulty?: number;
  /** 이번 정답으로 5단계에 올라감 (store가 "틀렸다 다시 맞힘" 반복은 걸러서 넘긴다). */
  mastered: boolean;
  /** 오늘 푼 문제 수 (이번 것 포함). 0이면 하루 목표 보너스 판정 안 함. */
  todayCount: number;
  dailyGoal: number;
  /** 이번 답 이후의 연속 학습 일수. */
  streak: number;
  now: number;
}

const SPOKEN_TODAY = "__spoken";
const SPEAK_BONUS_TODAY = "__speakBonus";

/** 오늘의 말하기 미션 진행 (음성으로 확인된 정답 수, 보너스를 받았는지). */
export function speakMission(p: Progression, now: number): { done: number; goal: number; claimed: boolean } {
  const today = p.day === toLocalDateKey(now);
  return {
    done: today ? Math.min(EARN.speakGoal, p.dayCounts[SPOKEN_TODAY] ?? 0) : 0,
    goal: EARN.speakGoal,
    claimed: today && !!p.dayCounts[SPEAK_BONUS_TODAY],
  };
}

export function earn(p: Progression, c: AnswerContext): Progression {
  const day = toLocalDateKey(c.now);
  const dayCounts = p.day === day ? { ...p.dayCounts } : {};

  let gained = 0;
  if (c.correct) {
    const n = dayCounts[c.key] ?? 0;
    dayCounts[c.key] = n + 1;
    if (n < EARN.perCardPerDay) {
      gained += (c.typed ? EARN.typed : EARN.choice) + (c.spoken ? EARN.spoken : 0) + difficultyBonus(c.difficulty);
      if (c.mastered) gained += EARN.mastered;
      if (c.spoken) {
        // 오늘의 말하기 미션 — 카드 키와 겹치지 않는 특수 키로 같은 하루 카운터에 센다 (스키마 그대로).
        const spoken = (dayCounts[SPOKEN_TODAY] ?? 0) + 1;
        dayCounts[SPOKEN_TODAY] = spoken;
        if (spoken >= EARN.speakGoal && !dayCounts[SPEAK_BONUS_TODAY]) {
          gained += EARN.speakBonus;
          dayCounts[SPEAK_BONUS_TODAY] = 1;
        }
      }
    }
  }
  // 목표·연속 보너스는 정답 여부와 무관 — 목표 번째 답이 오답이어도 받는다.
  let { bonusDay, streakDay } = p;
  if (c.todayCount > 0 && c.todayCount >= c.dailyGoal && bonusDay !== day) {
    gained += Math.min(EARN.dailyGoal, c.dailyGoal);
    bonusDay = day;
  }
  if (c.streak > 0 && c.streak % 7 === 0 && streakDay !== day) {
    gained += EARN.week;
    streakDay = day;
  }

  if (gained === 0 && p.day === day) return p;
  const xp = p.xp + gained;
  const rankAt = { ...p.rankAt };
  for (let i = 0; i <= rankOf(xp).index; i++) if (!(i in rankAt)) rankAt[i] = c.now;
  return { ...p, xp, day, dayCounts, bonusDay, streakDay, rankAt };
}

// ---------- 급단 ----------------------------------------------------------

/**
 * 하루 ~60문제(≈130–150pt) 기준: 1級 약 2~3달, 初段 약 3~4달, 그 뒤 한 단에 약 한 달.
 * (시뮬레이션: 하루 150문제면 初段 약 40일, 20문제면 1級 4달 이상.)
 */
export const RANKS: readonly { name: string; xp: number }[] = [
  { name: "10級", xp: 0 },
  { name: "9級", xp: 150 },
  { name: "8級", xp: 400 },
  { name: "7級", xp: 800 },
  { name: "6級", xp: 1400 },
  { name: "5級", xp: 2200 },
  { name: "4級", xp: 3300 },
  { name: "3級", xp: 4700 },
  { name: "2級", xp: 6500 },
  { name: "1級", xp: 9000 },
  { name: "初段", xp: 12000 },
  { name: "二段", xp: 16000 },
  { name: "三段", xp: 20500 },
  { name: "四段", xp: 25500 },
  { name: "五段", xp: 31000 },
  { name: "六段", xp: 37000 },
  { name: "七段", xp: 43500 },
  { name: "八段", xp: 50500 },
  { name: "九段", xp: 58000 },
  { name: "十段", xp: 66000 },
];

export function rankOf(xp: number) {
  let index = 0;
  while (index + 1 < RANKS.length && xp >= RANKS[index + 1].xp) index++;
  return { index, name: RANKS[index].name, floor: RANKS[index].xp, next: RANKS[index + 1] ?? null };
}

// ---------- 휴식권 --------------------------------------------------------

/**
 * 공부를 다시 시작한 날(또는 화면 표시 시점)에 빈 날을 휴식권으로 메운다.
 * 빈 날이 보유 장수보다 많으면 아무것도 쓰지 않는다 (어차피 끊긴 연속이라 낭비).
 */
export function consumeFreezes(p: Progression, heatmap: HeatmapData, now: number): Progression {
  if (p.freezes <= 0) return p;
  const gap: string[] = [];
  for (let i = 1; i <= p.freezes + 1; i++) {
    const k = keyDaysAgo(now, i);
    if ((heatmap[k] ?? 0) > 0 || p.frozenDays.includes(k)) break;
    gap.push(k);
  }
  if (gap.length === 0 || gap.length > p.freezes) return p;
  return {
    ...p,
    freezes: p.freezes - gap.length,
    frozenDays: [...p.frozenDays, ...gap].slice(-60),
  };
}

// ---------- 상점 ----------------------------------------------------------

export const FREEZE_COST = 200;
export const FREEZE_MAX = 2;
/** 2500: 하루 60문제 기준 4개 모으는 데 약 2.5달 — 장기 목표가 되게. */
export const PALETTE_COST = 2500;
/** swatch = globals.css의 --pal 값 (구매 전 미리보기용). */
export const PALETTES = [
  { id: "sakura", jp: "桜", ko: "벚꽃", swatch: "#D79AA2" },
  { id: "wakaba", jp: "若葉", ko: "새잎", swatch: "#9DB86A" },
  { id: "momiji", jp: "紅葉", ko: "단풍", swatch: "#D98B57" },
  { id: "yuki", jp: "雪", ko: "겨울", swatch: "#8FA6C2" },
] as const;

export const pointsOf = (p: Progression) => p.xp - p.spent;

function spend(p: Progression, cost: number, label: string, now: number): Progression | null {
  if (cost <= 0 || pointsOf(p) < cost) return null;
  return {
    ...p,
    spent: p.spent + cost,
    ledger: [{ at: now, label, cost }, ...p.ledger].slice(0, 100),
  };
}

/** 각 구매 함수는 살 수 없으면(잔액 부족·이미 보유) null. */
export function buyFreeze(p: Progression, now: number): Progression | null {
  if (p.freezes >= FREEZE_MAX) return null;
  const s = spend(p, FREEZE_COST, "휴식권", now);
  return s && { ...s, freezes: s.freezes + 1 };
}

export function unlockPalette(p: Progression, id: string, now: number): Progression | null {
  const pal = PALETTES.find((x) => x.id === id);
  if (!pal || p.palettes.includes(id)) return null;
  const s = spend(p, PALETTE_COST, `색 테마 ${pal.jp}`, now);
  return s && { ...s, palettes: [...s.palettes, id], palette: id };
}

export function redeemReward(p: Progression, id: string, now: number): Progression | null {
  const r = p.rewards.find((x) => x.id === id);
  return r ? spend(p, r.cost, r.name, now) : null;
}

/** 서버 검증(lib/import progressionSchema)과 같은 상한 — 넘으면 진행 저장 전체가 400으로 막힌다. */
export const REWARDS_MAX = 100;
const REMOVED_MAX = 200;

export function addReward(p: Progression, name: string, cost: number, now: number): Progression | null {
  const n = name.trim().slice(0, 60);
  if (!n || !Number.isInteger(cost) || cost <= 0 || cost > 1_000_000) return null;
  if (p.rewards.length >= REWARDS_MAX) return null;
  return { ...p, rewards: [...p.rewards, { id: String(now), name: n, cost }] };
}

/** 지운 id는 `removed`에 남겨 기기 간 병합에서 되살아나지 않게 한다. */
export function removeReward(p: Progression, id: string): Progression {
  return {
    ...p,
    rewards: p.rewards.filter((r) => r.id !== id),
    removed: [...p.removed.filter((x) => x !== id), id].slice(-REMOVED_MAX),
  };
}

export function setPalette(p: Progression, id: string): Progression {
  return id === "" || p.palettes.includes(id) ? { ...p, palette: id } : p;
}

/** 꾸미기 아이템 구매 — 사면 바로 장착 (한마디 팩은 장착 없이 보유만으로 켜진다). */
export function buyItem(p: Progression, id: string, now: number): Progression | null {
  const c = cosmeticById.get(id);
  if (!c || p.items.includes(id)) return null;
  const s = spend(p, c.cost, `${SLOT_KO[c.slot]} ${c.jp}`, now);
  if (!s) return null;
  const items = [...s.items, id];
  return c.slot === "pack" ? { ...s, items } : { ...s, items, equip: { ...s.equip, [c.slot]: id } };
}

/** 장착 — "" 은 기본으로 되돌리기. 안 산 것·다른 슬롯 아이템은 무시. */
export function equipItem(p: Progression, slot: EquipSlot, id: string): Progression {
  const ok = id === "" || (p.items.includes(id) && cosmeticById.get(id)?.slot === slot);
  return ok ? { ...p, equip: { ...p.equip, [slot]: id } } : p;
}

// ---------- 기기 간 병합 ----------------------------------------------------

/**
 * 서버 사본과 로컬(오프라인·충돌) 사본 병합. 어느 쪽도 되돌리지 않는다:
 * - xp·spent: 공통 기준본이 있으면 각 기기의 증가분을 더한다. 기준본이 없는 옛
 *   저장본은 중복 합산을 피하기 위해 max를 쓴다.
 * - 사용 내역·해금·휴식권으로 메운 날·도달 기록: 합집합.
 * - 휴식권 장수: 공통 기준본이 있으면 구매·사용의 순변화를 합산한다.
 * - 보상: 합집합에서 어느 쪽이든 지운 것(`removed`)은 뺀다.
 * - 적용 중인 색 테마: 로컬 선택(사용자의 마지막 조작)이 이긴다, 해금된 것이라면.
 * - 반복 적립 카운터: 같은 날의 증가분은 기준본에서 합산. 보너스 날짜: 더 최근 날짜.
 */
export function mergeProgression(server?: Progression, local?: Progression, base?: Progression): Progression | undefined {
  if (!server || !local) return server ?? local;
  // 꾸미기 이전 저장본엔 items·equip이 없다.
  server = normalizeProgression(server);
  local = normalizeProgression(local);
  const common = base && normalizeProgression(base);
  const canAdd = (field: "xp" | "spent") =>
    !!common && common[field] <= server[field] && common[field] <= local[field];
  const mergeTotal = (field: "xp" | "spent") =>
    canAdd(field)
      ? server[field] + local[field] - common![field]
      : Math.max(server[field], local[field]);
  const union = (x: string[], y: string[]) => [...new Set([...x, ...y])];
  const ahead = local.xp > server.xp ? local : server;
  const spender =
    local.spent !== server.spent
      ? (local.spent > server.spent ? local : server)
      : (local.freezes <= server.freezes ? local : server);
  const rankAt = { ...server.rankAt };
  for (const [k, v] of Object.entries(local.rankAt)) rankAt[k] = k in rankAt ? Math.min(rankAt[k], v) : v;
  const removed = union(server.removed, local.removed).slice(-REMOVED_MAX);
  const rewards = [...server.rewards, ...local.rewards.filter((r) => !server.rewards.some((s) => s.id === r.id))]
    .filter((r) => !removed.includes(r.id))
    .slice(0, REWARDS_MAX);
  // 같은 영구 해금을 두 기기에서 샀다면 한 번만 청구한다.
  const duplicateLabels = new Map<string, number>();
  if (common && canAdd("spent")) {
    for (const id of server.items) {
      if (common.items.includes(id) || !local.items.includes(id)) continue;
      const c = cosmeticById.get(id);
      if (c) duplicateLabels.set(`${SLOT_KO[c.slot]} ${c.jp}`, c.cost);
    }
    for (const id of server.palettes) {
      if (common.palettes.includes(id) || !local.palettes.includes(id)) continue;
      const pal = PALETTES.find((p) => p.id === id);
      if (pal) duplicateLabels.set(`색 테마 ${pal.jp}`, PALETTE_COST);
    }
  }
  const duplicateCost = [...duplicateLabels.values()].reduce((sum, cost) => sum + cost, 0);
  const ledger = [...server.ledger, ...local.ledger.filter((l) => duplicateLabels.get(l.label) !== l.cost)]
    .filter((l, i, all) => all.findIndex((m) => m.at === l.at && m.label === l.label) === i)
    .sort((x, y) => y.at - x.at)
    .slice(0, 100);
  const palettes = union(server.palettes, local.palettes);
  const items = union(server.items, local.items);
  const day = server.day > local.day ? server.day : local.day;
  const dayCounts: Record<string, number> = {};
  for (const p of [server, local]) {
    if (p.day !== day) continue;
    for (const [key, count] of Object.entries(p.dayCounts))
      dayCounts[key] = Math.max(dayCounts[key] ?? 0, count);
  }
  if (common && server.day === day && local.day === day) {
    for (const key of Object.keys(dayCounts)) {
      const from = common.day === day ? (common.dayCounts[key] ?? 0) : 0;
      const a = server.dayCounts[key] ?? 0;
      const b = local.dayCounts[key] ?? 0;
      if (from <= a && from <= b) dayCounts[key] = a + b - from;
    }
  }
  // 장착도 색 테마처럼 로컬 선택이 이긴다 (산 것이라면).
  const pickEquip = (slot: EquipSlot) =>
    local.equip[slot] === "" || items.includes(local.equip[slot]) ? local.equip[slot] : server.equip[slot];
  return {
    ...ahead,
    xp: mergeTotal("xp"),
    spent: mergeTotal("spent") - duplicateCost,
    day,
    dayCounts,
    bonusDay: server.bonusDay > local.bonusDay ? server.bonusDay : local.bonusDay,
    streakDay: server.streakDay > local.streakDay ? server.streakDay : local.streakDay,
    freezes: common
      ? Math.max(0, Math.min(FREEZE_MAX, server.freezes + local.freezes - common.freezes))
      : spender.freezes,
    frozenDays: union(server.frozenDays, local.frozenDays).sort().slice(-60),
    palettes,
    palette: local.palette === "" || palettes.includes(local.palette) ? local.palette : server.palette,
    items,
    equip: { frame: pickEquip("frame"), skin: pickEquip("skin"), stamp: pickEquip("stamp") },
    rewards,
    removed,
    ledger,
    rankAt,
  };
}
