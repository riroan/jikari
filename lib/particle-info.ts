/**
 * Korean-facing reference for Japanese particles used in /particle study mode.
 * Kept separate from the sentence data so the same map serves every
 * particle card without per-card duplication.
 */

export interface ParticleInfo {
  /** Short category label (주제, 주격, 목적격, …) */
  label: string;
  /** Closest Korean equivalent, e.g. "~은/는" */
  gloss: string;
  /** One-sentence usage note in Korean. */
  note: string;
}

export const PARTICLE_INFO: Record<string, ParticleInfo> = {
  は: {
    label: "주제",
    gloss: "~은/는",
    note: "문장의 주제를 표시. 이미 알려진 대상을 다시 언급할 때 자연스러움.",
  },
  が: {
    label: "주격·강조",
    gloss: "~이/가",
    note: "새로 소개하는 주어, 의문사 주어, 好き·ある·いる의 대상에 쓰임.",
  },
  を: {
    label: "목적격",
    gloss: "~을/를",
    note: "타동사의 직접 목적어. 이동 동사에서는 경로(公園を歩く)도 표시.",
  },
  に: {
    label: "도달점·시점·존재",
    gloss: "~에",
    note: "도착지, 시각, 존재 장소(ある·いる), 간접 목적어에 두루 쓰임.",
  },
  で: {
    label: "장소·수단",
    gloss: "~에서, ~(으)로",
    note: "동작이 일어나는 장소 또는 수단·도구·재료를 표시.",
  },
  へ: {
    label: "방향",
    gloss: "~(으)로",
    note: "이동의 방향을 나타냄. 현대 일본어에선 に와 많이 겹침.",
  },
  と: {
    label: "동반·인용·나열",
    gloss: "~와/과",
    note: "함께하는 상대, 인용, 완전 나열(전부 열거)에 쓰임.",
  },
  から: {
    label: "기점",
    gloss: "~에서, ~부터",
    note: "시간·장소의 출발점. 원인(~때문에)으로도 확장됨.",
  },
  まで: {
    label: "종점",
    gloss: "~까지",
    note: "시간·장소의 도착점 또는 범위의 끝.",
  },
  までに: {
    label: "기한",
    gloss: "~까지 (마감)",
    note: "그때까지 한 번 끝내면 되는 마감. 「まで」는 그때까지 계속되는 일 (5時まで働く / 5時までに帰る).",
  },
  の: {
    label: "수식·소유",
    gloss: "~의",
    note: "명사와 명사를 연결(소유, 소속, 동격, 재료 등).",
  },
  も: {
    label: "첨가",
    gloss: "~도",
    note: "다른 것에 더해지는 요소. '역시'의 뉘앙스.",
  },
  や: {
    label: "예시 나열",
    gloss: "~(이)나",
    note: "비완전 나열. '~や~など' 형태로 자주 쓰이며 다른 것도 있음을 암시.",
  },
  か: {
    label: "의문",
    gloss: "~까?",
    note: "문장 끝에 붙어 의문문을 만듦. 문중에선 '~인지'의 뜻.",
  },
  ね: {
    label: "확인·공감",
    gloss: "~죠, ~네요",
    note: "상대와 감정·인식을 공유하거나 가볍게 확인할 때.",
  },
  よ: {
    label: "고지·강조",
    gloss: "~요, ~거든",
    note: "상대가 모르는 정보를 알려주거나 주장을 강조할 때.",
  },
  より: {
    label: "비교",
    gloss: "~보다",
    note: "비교의 기준. 「AはBより〜」(A는 B보다 ~). 「より」 단독으로 '더'의 뜻도.",
  },
  ので: {
    label: "이유",
    gloss: "~(이)라서, ~니까",
    note: "객관적인 이유·원인. から보다 부드러워 부탁·변명에 잘 어울림. 명사·な형용사는 「なので」.",
  },
  だけ: {
    label: "한정",
    gloss: "~만, ~뿐",
    note: "그것만으로 한정. 긍정·부정 어느 쪽과도 쓸 수 있음.",
  },
  しか: {
    label: "한정 (부정과 함께)",
    gloss: "~밖에",
    note: "반드시 부정과 짝: 「一つしかない」(하나밖에 없다). 「だけ」보다 '모자람'의 느낌.",
  },
  ずつ: {
    label: "배분",
    gloss: "~씩",
    note: "같은 양으로 나누거나 되풀이함 (一人ずつ, 少しずつ). 수량·정도를 나타내는 말 뒤에 붙음.",
  },
};
