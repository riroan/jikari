/**
 * jikari 챕터 v1 정의 — single source of truth.
 *
 * Source: docs/chapters-draft.md (2026-04-19)
 * Consumer: scripts/import-chapters.ts → 0009/0010 DB tables
 *
 * Auto-mapping rules:
 *   vocab           → 단어 명시 또는 한국어 뜻의 키워드(낱말 단위, lib/chapter-match)
 *   sentence        → 빈칸이 그 단원 단어인 문장 + sentenceIds 명시
 *   particle        → blank 입자 매칭
 *   grammar         → grammarIds 명시
 *   kanji           → kanji 글자 명시
 *
 * 한 카드가 여러 챕터에 속해도 OK — 매핑은 OR 합집합.
 */

export interface ChapterDef {
  id: string;
  name: string;
  intro: string | null;
  sortOrder: number;
  /** Per-mode matching rules. Empty rule = no auto-pull from that mode. */
  match: {
    /** Match vocab cards whose koreanMeanings contain a keyword as a word. */
    keywords?: string[];
    /** Match vocab cards by exact word (Japanese). */
    vocabWords?: string[];
    /** Match kanji cards by exact character. */
    kanji?: string[];
    /** Match sentence cards (category="vocab") by id. Useful for one-offs. */
    sentenceIds?: string[];
    /** Match sentence cards (category="particle") by `blank` particle. */
    particles?: string[];
    /** Match grammar cards by id. */
    grammarIds?: string[];
    /** Match expression cards by id (en01…). */
    expressionIds?: string[];
  };
}

export const CHAPTERS: ChapterDef[] = [
  // ─── A. 일상 어휘 ──────────────────────────────────────────────────────
  {
    id: "a2-food",
    name: "음식·식사",
    intro:
      "ご飯·肉·魚 같은 가장 자주 쓰는 음식 어휘. 식당·집에서 매일 한두 번은 입에 오르는 단어들이 대부분이라 SRS 박스가 빨리 올라가요.",
    sortOrder: 10,
    match: {
      vocabWords: [
        "ご飯", "肉", "魚", "野菜", "果物", "パン", "牛乳", "卵", "お酒",
        "料理", "牛肉", "お弁当", "昼ご飯", "晩ご飯", "お茶",
      ],
      keywords: ["밥", "고기", "생선", "물고기", "야채", "채소", "과일", "빵", "우유", "달걀", "술", "요리", "쇠고기", "도시락", "점심", "저녁"],
    },
  },
  {
    id: "a3-home",
    name: "집·일상 사물",
    intro:
      "家·部屋·机·窓 등 집 안과 일상에서 보이는 명사. 한자 자체가 단순한 게 많고 한국 한자와 거의 일치해서 한국 화자에겐 가장 부담 적은 묶음이에요.",
    sortOrder: 20,
    match: {
      vocabWords: ["家", "部屋", "いす", "机", "窓", "傘", "紙", "電話", "時計", "台所"],
      keywords: ["집", "방", "의자", "책상", "창문", "우산", "종이", "전화", "시계", "부엌"],
    },
  },
  {
    id: "a14-family-body",
    name: "가족·몸",
    intro:
      "내 가족은 父·母·兄·姉(ちち·はは·あに·あね)로 낮춰 말하고, 남의 가족은 お父さん·お母さん처럼 높여요 — 한국어 '아버지/아버님'보다 구분이 엄격해요. 몸은 頭·目·耳·口·手·足처럼 한 글자 훈독이 많고, '머리가 아프다'는 頭が痛い로 그대로 옮겨져요.",
    sortOrder: 25,
    match: {
      vocabWords: [
        "父", "母", "兄", "姉", "弟", "妹", "家族", "友達", "子供",
        "頭", "目", "耳", "口", "手", "足", "歯", "体", "顔", "お腹", "痛い", "疲れる", "眠い",
      ],
      sentenceIds: ["s316", "s317", "s318", "s319"],
      kanji: ["父", "母", "兄", "姉", "弟", "妹", "目", "耳", "口", "手", "足", "頭", "顔", "歯", "体", "痛"],
    },
  },
  {
    id: "a4-transport",
    name: "교통·이동",
    intro:
      "車·電車·飛行機 같은 교통 수단 + 乗る·行く 같은 이동 동사 + 관련 입자(に·で·へ). 일본 여행·통근 콘텐츠에서 가장 먼저 마주치는 묶음.",
    sortOrder: 30,
    match: {
      vocabWords: ["車", "電車", "地下鉄", "飛行機", "自転車", "空港", "駅", "道", "乗る", "行く", "来る"],
      keywords: ["자동차", "전철", "지하철", "비행기", "자전거", "공항", "역", "길", "타다", "가다", "오다"],
    },
  },
  {
    id: "a5-nature",
    name: "자연·날씨·계절",
    intro:
      "天気·空·海·山과 春夏秋冬 계절 어휘. 날씨·풍경·계절감을 표현하는 단어가 모여 있어 일기·여행 메모에 바로 써먹기 좋아요.",
    sortOrder: 40,
    match: {
      vocabWords: ["天気", "空", "雪", "風", "海", "山", "川", "春", "夏", "秋", "冬", "色", "花"],
      keywords: ["날씨", "하늘", "눈", "바람", "바다", "산", "강", "봄", "여름", "가을", "겨울", "색", "꽃"],
    },
  },
  {
    id: "a6-adjectives",
    name: "형용사 기초 (색깔 포함)",
    intro:
      "好き·おいしい·難しい 같은 い·な형용사 어휘. 활용 자체는 /형용사 모드에서 따로 — 여기는 *의미*만 익힙니다. 색깔(赤い·青い…)도 포함.",
    sortOrder: 50,
    match: {
      vocabWords: [
        "好き", "嫌い", "おいしい", "難しい", "楽しい", "近い", "遠い",
        "早い", "遅い", "明るい", "暗い", "強い", "弱い", "多い", "少ない",
        "元気", "赤い", "青い", "黄色い", "黒い", "白い", "危ない", "便利",
      ],
      // Korean 형용사 키워드도 sentence 매칭에 도움
      keywords: ["좋아하다", "싫어하다", "맛있다", "어렵다", "즐겁다", "가깝다", "멀다", "이르다", "빠르다", "늦다", "느리다", "밝다", "어둡다", "강하다", "약하다", "많다", "적다", "건강", "빨갛다", "파랗다", "노랗다", "검다", "하얗다", "위험하다", "편리"],
    },
  },
  {
    id: "a7-school",
    name: "학교·공부·일",
    intro:
      "勉強·試験·宿題·会議 같은 학습·업무 어휘. 한국어 한자어와 거의 1:1로 대응돼 의미는 빠르게 잡히지만 음독은 별도로 익혀야 해요.",
    sortOrder: 60,
    match: {
      vocabWords: [
        "漢字", "質問", "意味", "問題", "試験", "勉強", "教室", "授業", "宿題",
        "辞書", "新聞", "約束", "返事", "紹介", "説明", "準備", "卒業",
        "経験", "研究", "会議", "注意", "意見", "仕事", "学校", "先生",
      ],
      keywords: ["한자", "질문", "의미", "뜻", "문제", "시험", "공부", "교실", "수업", "숙제", "사전", "신문", "약속", "답장", "대답", "소개", "설명", "준비", "졸업", "경험", "연구", "회의", "주의", "의견", "일", "직업", "학교", "선생님"],
    },
  },
  {
    id: "a8-action-verbs",
    name: "기본 동작 동사",
    intro:
      "会う·待つ·作る·終わる 같은 매일 등장하는 동사 모음. 활용은 /활용 모드에서 따로 — 여기서는 *기본형의 의미*를 먼저 머리에 박아 두는 묶음이에요.",
    sortOrder: 70,
    match: {
      vocabWords: [
        "分かる", "知る", "会う", "持つ", "待つ", "作る", "乗る", "遊ぶ",
        "泳ぐ", "教える", "休む", "洗う", "思う", "答える", "着る",
        "考える", "始まる", "受ける", "取る", "終わる", "始める",
        "間違える", "返す", "貸す", "歌う", "見る", "食べる", "飲む",
      ],
      keywords: ["알다", "이해하다", "만나다", "들다", "가지다", "기다리다", "만들다", "타다", "놀다", "헤엄치다", "수영하다", "가르치다", "쉬다", "씻다", "생각하다", "대답하다", "입다", "고려하다", "시작되다", "받다", "잡다", "집다", "끝나다", "시작하다", "틀리다", "잘못하다", "돌려주다", "빌려주다", "노래하다"],
    },
  },

  {
    id: "a9-numbers-money",
    name: "숫자·금액",
    intro:
      "一〜九·百·千·一万과 円 금액. 한국어 한자어 수(일·이·삼)와 소리가 닮아 있어 읽기 쉽지만, 三百·六百·八百·三千·八千처럼 소리가 바뀌는 자리는 따로 외워야 해요.",
    sortOrder: 80,
    match: {
      expressionIds: ["en01", "en15", "en16"],
      vocabWords: [
        "一", "二", "三", "四", "五", "六", "七", "八", "九", "百", "三百", "六百", "八百",
        "千", "三千", "八千", "一万", "百円", "千円", "一万円", "何円",
      ],
      sentenceIds: ["sn21", "sn22", "sn23"],
    },
  },
  {
    id: "a10-counters",
    name: "수 세기·助数詞",
    intro:
      "一つ·二つ(고유어 수 하나·둘)와 個·枚·本·冊·人·台·匹·杯·回·歳·階 같은 助数詞. 한국어의 개·장·병·권·명·대·마리와 짝지어 외우되, 本·匹처럼 숫자에 따라 읽기가 바뀌는 것을 주의하세요.",
    sortOrder: 90,
    match: {
      expressionIds: ["en04", "en05"],
      vocabWords: [
        "一つ", "二つ", "三つ", "四つ", "五つ", "六つ", "七つ", "八つ", "九つ",
        "一個", "三個", "一枚", "一本", "二本", "三本", "六本", "八本", "何本", "一冊", "八冊",
        "三人", "四人", "何人", "一台", "一匹", "三匹", "六匹", "一杯", "三杯",
        "一回", "三回", "一歳", "八歳", "二十歳", "何歳", "一階", "三階", "何階",
      ],
      sentenceIds: [
        "sn01", "sn02", "sn03", "sn04", "sn05", "sn06", "sn07", "sn08", "sn09", "sn10",
        "sn11", "sn12", "sn13", "sn14", "sn15", "sn16", "sn17", "sn18", "sn19", "sn20",
      ],
    },
  },
  {
    id: "a11-time-dates",
    name: "시간·요일·날짜",
    intro:
      "何時·分·半과 月曜日·四月·一日〜十日·二十日. 한국어 시(時)·분(分)·월(月)은 한자어 수를 그대로 쓰지만, 四時·七時·九時와 날짜 一日·二日…는 일본어만의 읽기 예외가 많아요.",
    sortOrder: 100,
    match: {
      expressionIds: [
        "en02", "en03", "en06", "en07", "en08", "en09", "en10", "en11", "en12", "en13", "en14",
      ],
      vocabWords: [
        "何時", "四時", "七時", "九時", "何分", "一分", "三分", "四分", "六分", "八分", "半",
        "月曜日", "何曜日", "四月", "七月", "九月",
        "一日", "二日", "三日", "四日", "五日", "六日", "七日", "八日", "九日", "十日", "二十日", "何日",
      ],
      sentenceIds: ["sn24", "sn25", "sn26", "sn27", "sn28", "sn29", "sn30", "sn31", "sn32", "sn33"],
    },
  },

  {
    id: "a12-situations",
    name: "상황별 회화 (병원·전화·직장·거절·날씨·경어)",
    intro:
      "병원에서 증상 말하기, 전화 받고 걸기, 직장 인사, 감정 표현, 정중하게 거절하기, 날씨 한마디, 존경어·겸양어 기초까지. 단어보다 *상황 통째로* 입에 붙이는 묶음이에요.",
    sortOrder: 105,
    match: {
      expressionIds: [
        "e043", "e044", "e045", "e046", "e047", "e048", "e049", "e050", "e051", "e052",
        "e053", "e054", "e055", "e056", "e057", "e058", "e059", "e060", "e061", "e062",
      ],
      sentenceIds: Array.from({ length: 41 }, (_, i) => `s${201 + i}`),
    },
  },

  {
    id: "a13-situations2",
    name: "상황별 회화 2 (약속·여행·수속·이웃·맞장구·SNS)",
    intro:
      "친구와 약속 잡기, 자기소개, 길 묻기, 호텔·우체국·은행·구청, 미용실 요청, 이웃 인사, 가족·취미 이야기, 맞장구와 되묻기, 스마트폰 한마디까지. a12에 이어 *입에 붙이는 상황 묶음*이에요.",
    sortOrder: 106,
    match: {
      expressionIds: Array.from({ length: 20 }, (_, i) => `e0${63 + i}`),
      sentenceIds: Array.from({ length: 42 }, (_, i) => `s${242 + i}`),
    },
  },

  {
    id: "a15-store",
    name: "가게·식당에서 듣는 말",
    intro:
      "편의점·식당 점원의 말은 존경어·겸양어라 교과서 문장과 달라요 (お持ちですか, お召し上がりですか, かしこまりました). 알아듣는 게 먼저예요. 거절할 땐 「大丈夫です」 — 일본어의 '괜찮아요'는 '필요 없어요'라는 뜻이에요.",
    sortOrder: 107,
    match: {
      expressionIds: Array.from({ length: 16 }, (_, i) => `e0${83 + i}`),
    },
  },
  // ─── B. 조사 (Particle) ───────────────────────────────────────────────
  {
    id: "a16-situations3",
    name: "상황별 회화 3 (병원·호텔·회사·전화·가게)",
    intro:
      "병원 접수와 약 먹는 법, 호텔 체크아웃·짐 맡기기, 회사에서 외근 인사와 전화 응대, 가게에서 포장·교환·따로 계산까지. 여행과 생활에서 바로 꺼내 쓰는 한마디 묶음이에요.",
    sortOrder: 108,
    match: {
      expressionIds: Array.from({ length: 35 }, (_, i) => `e${208 + i}`),
    },
  },

  {
    id: "a17-daily-greetings",
    name: "생활 인사·한마디",
    intro:
      "いってきます·お邪魔します 같은 집과 이웃의 인사, 배고프다·목마르다 같은 혼잣말, 역·가게에서 묻는 짧은 질문, 친구와 헤어질 때의 한마디. 하루에 몇 번씩 입에 오르는 말들이에요.",
    sortOrder: 109,
    match: {
      expressionIds: Array.from({ length: 41 }, (_, i) => `e${167 + i}`),
    },
  },

  {
    id: "b1-wa-ga",
    name: "は vs が (주제 vs 주어)",
    intro:
      "한국어 화자가 가장 자주 헷갈리는 입자. \"私は学生です\"의 は는 *주제*, \"犬が好きです\"의 が는 *대상/주어*. 규칙·예문·빈칸 퀴즈로 감 잡기.",
    sortOrder: 110,
    match: {
      particles: ["は", "が"],
      grammarIds: ["particle-wa-ga"],
    },
  },
  {
    id: "b2-ni-de-he",
    name: "に / で / へ (장소·시간·방향)",
    intro:
      "に·へ는 \"에\", で는 \"에서·로\"로 번역돼서 한국 화자에게 가장 헷갈리는 입자. に는 *도착점/시점*, で는 *수단/장소(동작이 일어나는)*, へ는 *방향*. 빈칸 퀴즈로 감각을 분리해 두기.",
    sortOrder: 120,
    match: {
      particles: ["に", "で", "へ"],
      grammarIds: ["particle-ni-de", "particle-he-ni", "particle-ni-ga-naru"],
    },
  },
  {
    id: "b3-wo-ga",
    name: "を vs が (대상·감정·가능)",
    intro:
      "한국어로는 모두 \"을/를\"이라 헷갈리지만, 일본어는 *감정·기호·가능* 동사(好き·できる·分かる) 앞에 が를 써요. 이 예외 패턴만 잡으면 を는 평범한 목적어로 단순해집니다.",
    sortOrder: 130,
    match: {
      particles: ["を"],
      grammarIds: ["particle-wo-ga", "particle-ni-wo-meet"],
    },
  },
  {
    id: "b4-other-particles",
    name: "기타 조사 (から·まで·より·と·も)",
    intro:
      "から·まで로 *시작·끝*, より로 *비교*, と로 *동반·인용*, も로 *역시*. 이 5개 조사가 잡혀 있으면 일상 회화 입자 사용은 거의 다 커버돼요.",
    sortOrder: 140,
    match: {
      particles: ["から", "まで", "より", "と", "も"],
      grammarIds: ["particle-to-ya", "particle-kara-node"],
    },
  },

  {
    id: "b5-verb-pairs",
    name: "자동사·타동사 (〜が / 〜を)",
    intro:
      "窓が開く(창문이 열리다) / 窓を開ける(창문을 열다)처럼 한자가 같은 동사 짝. 한국어는 *열리다/열다*로 갈리지만 일본어는 오쿠리가나만 달라요. 〜を를 쓰는 쪽이 타동사, 〜が를 쓰는 쪽이 자동사 — 꼴로는 못 가리니(開ける는 타동사, 焼ける는 자동사) 짝으로 외우세요.",
    sortOrder: 145,
    match: {
      vocabWords: [
        "決める", "決まる", "変える", "変わる", "通す", "通る", "動かす", "動く", "止める", "止まる",
        "戻す", "戻る", "直す", "直る", "汚す", "汚れる", "増やす", "増える", "減らす", "減る",
        "乗せる", "乗る", "温める", "温まる", "曲げる", "曲がる", "折る", "折れる", "切る", "切れる",
        "伝える", "伝わる", "助ける", "助かる", "乾かす", "乾く", "下げる", "下がる", "回す", "回る",
        "割る", "割れる", "倒す", "倒れる", "冷ます", "冷める", "混ぜる", "混ざる", "流す", "流れる",
        "隠す", "隠れる", "外す", "外れる", "当てる", "当たる", "育てる", "育つ", "沸かす", "沸く",
        "焼く", "焼ける", "壊す", "壊れる", "見つける", "見つかる", "冷やす", "冷える", "届ける", "届く",
        "残す", "残る", "続ける", "続く", "並べる", "並ぶ", "起こす", "起きる", "開ける", "開く",
        "閉める", "閉まる", "始める", "始まる", "集める", "集まる", "落とす", "落ちる",
      ],
      sentenceIds: [
        "sv01", "sv02", "sv03", "sv04", "sv05", "sv06", "sv07", "sv08", "sv09", "sv10", "sv11", "sv12",
        "sv13", "sv14", "sv15", "sv16", "sv17", "sv18", "sv19", "sv20", "sv21", "sv22", "sv23", "sv24",
        "sv25", "sv26", "sv27", "sv28", "sv29", "sv30", "sv31", "sv32", "sv33", "sv34", "sv35", "sv36",
        "sv37", "sv38", "sv39", "sv40", "sv41", "sv42", "sv43", "sv44", "sv45", "sv46", "sv47", "sv48",
        "sv49", "sv50", "sv51", "sv52", "sv53", "sv54", "sv55", "sv56", "sv57", "sv58", "sv59", "sv60",
        "sv61", "sv62",
      ],
    },
  },

  {
    id: "b6-homophones",
    name: "같은 소리 다른 한자",
    intro:
      "あう는 会う(만나다)도 合う(맞다)도 되고, あつい는 暑い·熱い·厚い 셋이에요. 들어서는 똑같아서 한국어 화자가 쓸 때 가장 많이 틀리는 자리. 문장 속 뜻으로 한자를 고르는 연습이에요.",
    sortOrder: 146,
    match: {
      vocabWords: [
        "会う", "合う", "開く", "空く", "暑い", "熱い", "厚い", "暖かい", "温かい", "変わる", "代わる",
        "写す", "映す", "着く", "付く", "立つ", "建つ", "花", "鼻", "葉", "歯", "箸", "橋", "髪", "紙",
        "機会", "機械", "意外", "以外", "正確", "性格", "自信", "地震", "記者", "汽車",
      ],
      sentenceIds: [
        "sh01", "sh02", "sh03", "sh04", "sh05", "sh06", "sh07", "sh08", "sh09", "sh10", "sh11", "sh12",
        "sh13", "sh14", "sh15", "sh16", "sh17", "sh18", "sh19", "sh20", "sh21", "sh22", "sh23", "sh24",
        "sh25", "sh26", "sh27", "sh28", "sh29", "sh30", "sh31", "sh32", "sh33", "sh34", "sh35", "sh36", "sh37", "sh38", "sh39",
      ],
    },
  },

  // ─── C. 문법 패턴 (Grammar) ────────────────────────────────────────────
  {
    id: "c1-polite-want-request",
    name: "정중·욕구·요청",
    intro:
      "〜たい(고 싶다), 〜ましょう(합시다), 〜てください(해 주세요). 일본어 정중체의 입문 묶음. 회화에서 이 셋만 알아도 부탁·제안 다 됨.",
    sortOrder: 210,
    match: {
      grammarIds: [
        "pattern-ni-suru-choice", "pattern-de-ii", "pattern-nai-hou-ga-ii", "pattern-to-itte-ita",
        "pattern-tai",
        "pattern-ga-hoshii",
        "pattern-mashou",
        "pattern-mashou-ka",
        "pattern-te-kudasai",
        "pattern-temo-ii",
        "pattern-kata",
        "pattern-te-iru",
        "pattern-to-omou",
        "pattern-to-iu",
        "pattern-masenka",
        "pattern-ni-iku",
        "pattern-nakereba-naranai",
        "pattern-naide-kudasai",
        "pattern-hou-ga-ii",
        "pattern-nasai",
        "pattern-sasete-kudasai",
        "pattern-te-itadakemasenka", "pattern-tara-dou",
        "pattern-te-sumimasen",
      ],
    },
  },
  {
    id: "c2-conditions-time",
    name: "조건·시간 (たら/ば/なら + 前に·後で·間に·ながら)",
    intro:
      "한국어 \"~면\" 하나가 일본어에선 たら·ば·なら 셋으로 갈라져요. 시간 표현 前に·後で·間に·ながら까지 같이 묶어 *일이 일어나는 시간 축* 표현을 한 번에 잡는 묶음.",
    sortOrder: 220,
    match: {
      grammarIds: [
        "pattern-tara",
        "pattern-ba",
        "pattern-nara",
        "pattern-mae-ni",
        "pattern-ato-de",
        "pattern-aida-ni",
        "pattern-nagara",
        "pattern-te-kara",
        "pattern-toki",
        "pattern-made-ni",
        "pattern-hajimeru",
        "pattern-naide-without",
        "pattern-ba-yokatta",
        "pattern-to-conditional",
        "pattern-te-renketsu",
        "pattern-goro-gurai",
      ],
    },
  },
  {
    id: "c3-intent-guess-scope",
    name: "의도·추측·범위",
    intro:
      "つもり·予定(의도), らしい·そう·でしょう(추측), から·まで·より(범위·비교). 단정하지 않고 말의 *세기*를 조절하는 패턴들 — 이걸 알아야 일본어가 부드러워져요.",
    sortOrder: 230,
    match: {
      grammarIds: [
        "pattern-ga-suru-sense", "pattern-node", "pattern-no-wa-da",
        "pattern-tsumori",
        "pattern-yotei",
        "pattern-bakari",
        "pattern-tameni",
        "pattern-youni",
        "pattern-rashii",
        "pattern-sou-appearance",
        "pattern-deshou",
        "pattern-koto-ga-dekiru",
        "pattern-kara-made",
        "pattern-yori",
        "pattern-dochira",
        "pattern-naka-de-ichiban",
        "pattern-to-onaji",
        "pattern-dake-de-naku",
        "pattern-ni-yoru-to",
        "pattern-kara-reason",
        "pattern-tewa-ikenai",
        "pattern-koto-ga-aru",
        "pattern-te-miru",
        "pattern-te-shimau",
        "pattern-sugiru",
        "pattern-kamoshirenai",
        "pattern-te-oku",
        "pattern-you-to-omou",
        "pattern-mitai",
        "pattern-you-da",
        "pattern-shika-nai",
        "pattern-dake",
        "pattern-te-yokatta",
        "pattern-owaru",
        "pattern-no-ga-suki",
        "pattern-zuni",
        "pattern-ba-ii",
        "pattern-you-ni-iu",
        "pattern-ba-hodo",
        "pattern-wake-dewa-nai",
        "pattern-demo-suggest",
        "pattern-buri",
        "pattern-zutsu",
        "pattern-kanou",
        "pattern-gimonshi-ka",
        "pattern-gimonshi-mo-nai",
        "pattern-gimonshi-demo",
        "pattern-kedo-ga-contrast",
        "pattern-you-na-mitai-na",
        "pattern-darou",
        "pattern-adj-garu",
        "pattern-sou-ni-nai",
        "pattern-juu-chuu",
        "pattern-me-ordinal",
        "pattern-noun-bakari",
        "pattern-suuryou-mo",
        "pattern-mieru-kikoeru",
        "pattern-adv-ku-ni",
        "pattern-to-iu-meishi",
        "pattern-sa-meishi",
      ],
    },
  },

  {
    id: "c4-keigo-basics",
    name: "경어 기초",
    intro:
      "いらっしゃる·召し上がる(존경), 参る·伺う(겸양), お〜になる·お〜する, させていただく. 가게·회사·처음 만난 사람에게 실제로 듣고 쓰는 경어를 *누구를 높이는지* 기준으로 정리해요.",
    sortOrder: 245,
    match: {
      grammarIds: [
        "pattern-sonkeigo-verbs", "pattern-kenjougo-verbs", "pattern-o-ni-naru",
        "pattern-o-suru", "pattern-sasete-itadaku",
      ],
      vocabWords: [
        "いらっしゃる", "おっしゃる", "召し上がる", "なさる", "くださる", "ご覧になる",
        "申す", "参る", "伺う", "拝見する", "頂く", "いたす", "おる", "申し上げる", "差し上げる", "存じる", "お目にかかる",
      ],
      sentenceIds: ["sk01", "sk02", "sk03", "sk04", "sk05", "sk06", "sk07", "sk08", "sk09", "sk10", "sk12", "sk13", "sk15", "sk16"],
      expressionIds: ["e243", "e246", "e247", "e248", "e249", "e250"],
    },
  },

  {
    id: "c6-compound-verbs",
    name: "복합동사",
    intro:
      "ます형 어간에 동사를 하나 더 붙여 뜻을 보태는 말. 〜かける(하다 만)·〜切る(끝까지)·〜直す(다시)·〜合う(서로)·〜出す(갑자기 시작)·〜続ける(계속)·〜込む(안으로)·〜換える(바꿔)·〜忘れる(깜빡)·〜始める·〜終わる. 뒤에 붙는 동사만 알면 처음 보는 복합동사도 뜻이 짐작돼요.",
    sortOrder: 255,
    match: {
      grammarIds: [
        "pattern-kakeru", "pattern-kiru", "pattern-naosu", "pattern-au", "pattern-dasu", "pattern-tsuzukeru",
        "pattern-komu", "pattern-kaeru", "pattern-kireru", "pattern-okureru", "pattern-wasureru",
        "pattern-hajimeru", "pattern-owaru", "pattern-sugiru",
      ],
      vocabWords: [
        "話し合う", "書き直す", "やり直す", "読み切る", "使い切る", "助け合う", "泣き出す",
        "言い出す", "思い出す", "話しかける", "付き合う", "似合う", "取り出す", "見直す", "降り出す",
        "落ち込む", "飛び込む", "振り込む", "飛び出す", "呼び出す", "走り出す", "売り切れる", "乗り遅れる", "言い忘れる", "買い忘れる",
        "書き込む", "申し込む", "考え込む", "話し込む", "乗り換える", "着替える", "取り替える", "切り替える",
        "食べ過ぎる", "買い過ぎる", "通り過ぎる", "飲み忘れる", "食べ終わる", "読み終わる", "書き終わる",
        "降り始める", "使い始める", "歩き始める",
      ],
      sentenceIds: ["sc01", "sc02", "sc03", "sc04", "sc05", "sc06", "sc07", "sc08", "sc09", "sc10", "sc11", "sc12", "sc13", "sc14",
        "sc15", "sc16", "sc17", "sc18", "sc19", "sc20", "sc21", "sc22", "sc23", "sc24",
        "sc25", "sc26", "sc27", "sc28", "sc29", "sc30", "sc31", "sc32", "sc33", "sc34", "sc35", "sc36", "sc37", "sc38"],
    },
  },

  {
    id: "c5-n3-nuance",
    name: "N3 회화 문형",
    intro:
      "〜わけがない(그럴 리 없다)·〜ことはない(할 필요 없다)·〜くせに(~인 주제에)·〜わりに(~에 비해)처럼, 말하는 사람의 판단과 감정을 한 단어로 얹는 N3 문형. 일상 대화에서 자주 들리는 것만 골랐어요.",
    sortOrder: 250,
    match: {
      grammarIds: [
        "pattern-you-to-suru", "pattern-wake-ga-nai", "pattern-koto-wa-nai", "pattern-toori-ni",
        "pattern-kuse-ni", "pattern-kawari-ni", "pattern-wari-ni", "pattern-saichuu-ni",
        "pattern-ta-totan", "pattern-suru-shika-nai", "pattern-sae", "pattern-koto-ni-shite-iru",
        "pattern-wake-da", "pattern-ni-taishite", "pattern-te-tamaranai", "pattern-hodo-nai",
        "pattern-sase-rareru", "pattern-tokoro-datta", "pattern-temo-kamawanai",
        "pattern-tate", "pattern-houdai", "pattern-gachi", "pattern-gimi", "pattern-ppanashi", "pattern-darake", "pattern-oki-ni", "pattern-ni-shite-wa",
        "pattern-koto-ga-aru-sometimes", "pattern-baai-wa", "pattern-wake-ni-wa-ikanai", "pattern-nai-koto-wa-nai", "pattern-beki", "pattern-you-ga-nai",
        "pattern-tara-ii", "pattern-naku-naru", "pattern-to-wa-kagiranai", "pattern-ki-ga-suru", "pattern-ni-kurabete", "pattern-kurai-extent",
        "pattern-ue-ni", "pattern-hazu-datta", "pattern-zu-ni-sumu", "pattern-noni-purpose", "pattern-hodo-extent",
        "pattern-ippou-da", "pattern-ta-tokoro", "pattern-ta-mono-da", "pattern-koto-da", "pattern-furi-o-suru", "pattern-te-kara-de-nai-to",
        "pattern-ni-tsurete", "pattern-muki", "pattern-shidai", "pattern-ni-shite-mo", "pattern-nai-kagiri",
        "pattern-to-shitara", "pattern-koto-ni-natte-iru", "pattern-tara-ii-noni", "pattern-kurai-nara", "pattern-kara-ni-wa", "pattern-dokoro-ka",
        "pattern-ni-kimatte-iru", "pattern-te-shou-ga-nai", "pattern-koso",
        "pattern-rashii-typical", "pattern-wa-mochiron", "pattern-to-iu-koto-da",
        "pattern-ku-mieru", "pattern-te-irai", "pattern-te-miseru", "pattern-sasete-morau", "pattern-te-hajimete", "pattern-koto-wa-kedo", "pattern-ni-chigai-nai",
        "pattern-to-ieba", "pattern-to-iu-yori", "pattern-kara-to-itte", "pattern-osore-ga-aru", "pattern-mono-dakara",
        "pattern-mono-no", "pattern-dokoro-ja-nai", "pattern-kkonai", "pattern-ni-kagiru", "pattern-zu-ni-wa-irarenai",
      ],
    },
  },

  {
    id: "c4-casual-speech",
    name: "반말·회화체",
    intro:
      "〜てる·〜ちゃう·〜じゃん·〜かも·〜でしょ 같은 줄임말과 말끝, 그리고 친구·가족에게 하는 반말 한마디. 교과서 존댓말을 실제 대화 속도로 바꾸는 묶음이에요.",
    sortOrder: 240,
    match: {
      grammarIds: [
        "pattern-casual-teru",
        "pattern-casual-tatte",
        "pattern-casual-nanka",
        "pattern-casual-chau",
        "pattern-casual-nakya",
        "pattern-casual-toku",
        "pattern-casual-chadame",
        "pattern-casual-jan",
        "pattern-casual-kke",
        "pattern-casual-tte",
        "pattern-casual-nda",
        "pattern-casual-kana",
        "pattern-casual-nai-invite",
        "pattern-casual-shi",
        "pattern-casual-kamo",
        "pattern-casual-desho",
        "pattern-casual-yone",
        "pattern-casual-ppoi",
        "pattern-casual-toka",
        "pattern-casual-kedo",
        "pattern-casual-njanai",
        "pattern-casual-nante",
        "pattern-naito",
        "pattern-casual-to-ii",
        "pattern-casual-ou",
        "pattern-casual-te-kurenai",
        "pattern-casual-ba-suggest",
        "pattern-casual-mon",
        "pattern-meireikei",
      ],
      expressionIds: [
        "e002",
        "e019",
        "e020",
        "e021",
        "e022",
        "e023",
        "e027",
        "e028",
        "e030",
        "e035",
        "e036",
        "e037",
        "e038",
        "e039",
        "e040",
        "e041",
        "e042",
        "e101",
        "e102",
        "e110",
        "e120",
        "e123",
        "e124",
        "e125",
        "e127",
        "e128",
        "e140",
        "e141",
        "e142",
        "e150",
        "e151",
        "e152",
        "e155",
        "e167",
        "e170",
        "e175",
        "e176",
        "e177",
        "e178",
        "e179",
        "e180",
        "e181",
        "e193",
        "e194",
        "e195",
        "e198",
        "e199",
        "e200",
        "e201",
        "e202",
        "en13",
        "en14",
        "e055",
        "e056",
        "e057",
        "e061",
        "e062",
        "e063",
        "e064",
        "e076",
        "e080",
        "e081",
        "e082",
        "e228",
        "e229",
        "e230",
        "e231",
        "e232",
        "e233",
        "e234",
        "e235",
        "sv010",
      ],
    },
  },

  // ─── E. 한자 ──────────────────────────────────────────────────────────
  {
    id: "e1-n5-direction-family",
    name: "N5 한자: 방위·가족·사람",
    intro:
      "東西南北과 父母兄弟姉妹 같은 가족·사람·방향 한자. 한국어 한자어 의미와 거의 똑같아 한국 화자에겐 N5 중에서도 가장 부담 적은 진입 묶음이에요.",
    sortOrder: 310,
    match: {
      kanji: ["東", "西", "南", "北", "女", "男", "父", "母", "子", "兄", "姉", "弟", "妹", "友"],
    },
  },
  {
    id: "e2-n5-action-comm",
    name: "N5 한자: 일상 동작·소통",
    intro:
      "食·飲·見·行·来 같은 기초 동작과 聞·読·話·書 같은 소통 한자. 매일 쓰이는 동사의 *어간 한자*라 단어 모드에서도 자주 다시 만나요.",
    sortOrder: 320,
    match: {
      kanji: ["食", "飲", "見", "行", "来", "会", "出", "入", "立", "休", "聞", "読", "話", "言", "語", "書"],
    },
  },
  {
    id: "e3-n5-school-place",
    name: "N5 한자: 학교·장소·기본",
    intro:
      "学·校·駅·道·社 같은 장소·소속 한자와 高·安·長·新·古 같은 기초 형용사 한자. N5 마무리 묶음 — 여기까지 잡히면 일상 표지판·지하철 안내가 절반은 읽힙니다.",
    sortOrder: 330,
    match: {
      kanji: ["学", "校", "生", "先", "国", "外", "駅", "道", "社", "新", "古", "高", "安", "長", "白", "黒", "気", "円", "電"],
    },
  },
  {
    id: "e4-n4-body-action",
    name: "N4 한자: 신체·일상 동작",
    intro:
      "体·頭·顔 같은 신체와 走·乗·起·寝·使·作 같은 일상 동작 한자. 50자 정도로 큰 단위 — 한 번에 다 외우려 하지 말고 박스 1·2 채우면서 천천히 올리세요.",
    sortOrder: 340,
    match: {
      // 신체 + 동작 + 의료 (50자 큰 단위)
      kanji: [
        "体", "頭", "顔", "心", "歩", "走", "乗", "起", "寝", "売", "買",
        "勉", "思", "考", "持", "着", "答", "問", "自", "主",
        "医", "院", "病", "切", "返", "貸", "借",
        "立", "受", "取", "始", "終", "止", "続",
        "入", "出", "上", "下", "前", "後", "右", "左",
        "使", "作", "送", "呼", "押", "引",
      ],
    },
  },
  {
    id: "e5-n4-culture-life",
    name: "N4 한자: 문화·생활·음식",
    intro:
      "歌·映画·音楽·料理 같은 문화·취미 한자와 服·靴·野菜·薬 같은 생활 한자. 한국어 한자어와 동일한 의미가 많아 *읽기*만 익히면 의미는 자연스러워요.",
    sortOrder: 350,
    match: {
      kanji: [
        "歌", "映", "画", "館", "図", "音", "楽", "料", "理",
        "茶", "飯", "肉", "魚", "店", "家", "族", "親", "牛", "鳥",
        "服", "靴", "野", "菜", "果", "水", "薬", "卵",
        "夫", "妻", "弟", "姉", "妹", "兄", "両", "子",
        "趣", "味", "祭", "好", "美", "歩", "旅",
      ],
    },
  },
  {
    id: "e6-n4-abstract-time",
    name: "N4 한자: 추상·자연·시간",
    intro:
      "時·間·朝·昼·夜·曜 같은 시간 표현과 春夏秋冬·雨·雪·海·山 자연, 多·少·強·弱·明·暗 같은 대비 형용사 한자까지. N4의 *추상 어휘 토대*가 되는 묶음이에요.",
    sortOrder: 360,
    match: {
      kanji: [
        "字", "文", "事", "物", "題", "所", "地", "鉄",
        "時", "間", "日", "月", "年", "曜", "週", "朝", "昼", "夜",
        "春", "夏", "秋", "冬", "雪", "風", "海", "山", "川", "雨",
        "数", "度", "回", "色", "近", "遠", "多", "少", "強", "弱",
        "明", "暗", "重", "軽", "広", "狭", "深", "浅", "暑", "寒", "正",
      ],
    },
  },
  {
    id: "e7-n5-numbers-time",
    name: "N5 한자: 숫자·시간",
    intro:
      "一·二·三(いち·に·さん)처럼 숫자 음독은 한국 한자음(일·이·삼)과 거의 같아요. 다만 四·七·九는 よん/し·なな/しち·きゅう/く 두 가지로 읽고, 時·分·年·週·曜는 시간 표현에서 붙어 다니니 함께 외우세요.",
    sortOrder: 370,
    match: {
      kanji: ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十", "百", "千", "万", "日", "月", "年", "時", "分", "今", "毎", "週", "曜", "前", "後", "午", "半"],
    },
  },
  {
    id: "e8-daily-life-kanji",
    name: "생활 한자: 집·몸·물건",
    intro:
      "鍋·缶·瓶·棚·壁·床·畳·扉처럼 집 안에서 보는 물건, 汗·腰·膝·爪 같은 몸, 僕·俺·皆さん 같은 사람 부르는 말. 교과서 순서로는 늦게 나오지만 생활에서는 매일 보는 한자예요.",
    sortOrder: 380,
    match: {
      kanji: ["僕", "俺", "皆", "鍋", "缶", "瓶", "汗", "腰", "爪", "膝", "湿", "悩", "麺", "畳", "扉", "床", "壁", "棚", "贈", "嫁"],
      vocabWords: ["僕", "俺", "皆さん", "鍋", "缶", "瓶", "汗", "腰", "爪", "膝", "湿気", "悩む", "麺", "畳", "扉", "床", "壁", "棚", "贈る", "嫁"],
      sentenceIds: ["sl01", "sl02", "sl03", "sl04", "sl05", "sl06", "sl07", "sl08", "sl09", "sl10", "sl11", "sl12"],
    },
  },
  {
    id: "e9-daily-actions-weather-kanji",
    name: "생활 한자: 손동작·날씨",
    intro:
      "掛ける·塗る·縫う·握る·削る 같은 손동작, 吹く·雷·霧·嵐 같은 날씨, 袖·煙처럼 생활에서 바로 쓰는 한자. 동사는 빈칸 문장으로 쓰임까지 익혀요.",
    sortOrder: 390,
    match: {
      kanji: ["煙", "揚", "掛", "貼", "塗", "伸", "嵐", "雷", "霧", "滝", "袖", "縫", "吹", "叫", "抱", "握", "跳", "恐", "削"],
      vocabWords: ["煙", "揚げる", "掛ける", "貼る", "塗る", "伸びる", "嵐", "雷", "霧", "滝", "袖", "縫う", "吹く", "叫ぶ", "抱く", "握る", "跳ぶ", "恐ろしい", "削る"],
      sentenceIds: ["ss01", "ss02", "ss03", "ss04", "ss05", "ss06", "ss07", "ss08", "ss09", "ss10", "ss11", "ss12", "ss13"],
    },
  },
  {
    id: "e10-food-animals-kanji",
    name: "생활 한자: 음식·동물·부엌",
    intro:
      "柿·桃·芋·餅 같은 먹을거리, 蚊·蜂·猿·亀·蛇 같은 동물, 詰める·挟む·絞る·焦げる·溶ける처럼 부엌과 생활에서 쓰는 동작 한자. 모양이 복잡해도 매일 보는 글자예요.",
    sortOrder: 400,
    match: {
      kanji: ["詰", "抜", "挟", "揺", "振", "絞", "蓋", "蛇", "蚊", "蜂", "亀", "猿", "柿", "桃", "芋", "餅", "粒", "焦", "漬", "溶"],
      vocabWords: ["詰める", "抜く", "挟む", "揺れる", "振る", "絞る", "蓋", "蛇", "蚊", "蜂", "亀", "猿", "柿", "桃", "芋", "餅", "粒", "焦げる", "漬ける", "溶ける"],
      sentenceIds: ["sf01", "sf02", "sf03", "sf04", "sf05", "sf06", "sf07", "sf08", "sf09", "sf10", "sf11", "sf12", "sf13", "sf14", "sf15"],
    },
  },
  {
    id: "e11-feelings-health-kanji",
    name: "생활 한자: 감정·건강·하루",
    intro:
      "悔しい·羨む·憧れる·慌てる 같은 감정, 診察·治療·患者 같은 병원 말, 徹夜·睡眠·朝寝坊·締め切り처럼 하루를 말하는 한자. 일기와 대화에 자주 나와요.",
    sortOrder: 410,
    match: {
      kanji: ["迎", "憧", "憎", "羨", "悔", "慌", "慎", "浸", "誇", "癒", "療", "診", "患", "締", "徹", "睡", "坊", "敷", "鬼", "浜"],
      vocabWords: ["迎える", "憧れる", "憎い", "羨む", "悔しい", "慌てる", "慎重", "浸かる", "誇り", "癒す", "治療", "診察", "患者", "締め切り", "徹夜", "睡眠", "朝寝坊", "敷く", "鬼", "浜"],
      sentenceIds: ["sg01", "sg02", "sg03", "sg04", "sg05", "sg06", "sg07", "sg08", "sg09", "sg10", "sg11", "sg12", "sg13", "sg14", "sg15", "sg16"],
    },
  },

  {
    id: "e12-daily-life-words",
    name: "생활 어휘: 집·병원·교통",
    intro:
      "毛布·引き出し·光熱費 같은 집안 말, 鼻水·目薬·保険証 같은 병원·약국 말, 渋滞·定期券·優先席 같은 출퇴근 말. 교과서엔 잘 안 나오지만 일본에서 살면 매일 듣는 단어예요.",
    sortOrder: 420,
    match: {
      kanji: ["渋", "滞", "扇", "膚", "鑑"],
      vocabWords: ["歯磨き", "毛布", "カーテン", "引き出し", "送料", "有給", "光熱費", "ごみ袋", "再配達", "保険証", "鼻水", "くしゃみ", "目薬", "湿布", "体温計", "二日酔い", "昼寝", "渋滞", "定期券", "満員電車", "優先席", "自販機", "おにぎり", "割り箸", "遅延"],
      sentenceIds: ["sw01", "sw02", "sw03", "sw04", "sw05", "sw06", "sw07", "sw08", "sw09", "sw10", "sw11", "sw12", "sw13", "sw14", "sw15", "sw16"],
    },
  },

  {
    id: "e13-daily-life-words-2",
    name: "생활 어휘: 이사·진료·회사",
    intro:
      "引っ越し·電気代·不在票 같은 생활 행정, 耳鼻科·皮膚科·花粉症·虫歯 같은 진료 말, 通勤·遅刻·早退·印鑑 같은 회사 말. 일본 생활에서 서류와 대화에 자주 나오는 명사예요.",
    sortOrder: 430,
    match: {
      vocabWords: ["引っ越し", "夜更かし", "快速", "運休", "レジ袋", "コインランドリー", "電気代", "水道代", "扇風機", "耳鼻科", "皮膚科", "眼科", "入院", "手術", "花粉症", "虫歯", "腰痛", "肩こり", "健康診断", "燃えるごみ", "不在票", "乗り場", "時刻表", "通勤", "遅刻", "早退", "印鑑"],
      sentenceIds: ["sx01", "sx02", "sx03", "sx04", "sx05", "sx06", "sx07", "sx08", "sx09", "sx10", "sx11", "sx12", "sx13", "sx14", "sx15", "sx16", "sx17", "sx18", "sx19", "sx20", "sx21", "sx22", "sx23", "sx24"],
    },
  },

  {
    id: "e14-daily-verbs-adjectives",
    name: "생활 동사·형용사",
    intro:
      "畳む·刻む·散らかす·譲る·転ぶ·腫れる 같은 집안일·몸의 동사와 肌寒い·面倒くさい·だるい·しょっぱい·図々しい 같은 기분·감각 형용사. 하루를 말할 때 자꾸 필요한 말이에요.",
    sortOrder: 440,
    match: {
      kanji: ["譲", "腫", "肌", "賢", "緩"],
      vocabWords: ["畳む", "刻む", "注ぐ", "散らかす", "結ぶ", "混む", "譲る", "転ぶ", "震える", "吐く", "腫れる", "肌寒い", "面倒くさい", "怪しい", "賢い", "緩い", "きつい", "だるい", "しょっぱい", "頼もしい", "図々しい"],
      sentenceIds: ["sy01", "sy02", "sy03", "sy04", "sy05", "sy06", "sy07", "sy08", "sy09", "sy10", "sy11", "sy12", "sy13", "sy14", "sy15", "sy16", "sy17", "sy18", "sy19", "sy20", "sy21"],
    },
  },
  {
    id: "e15-confusable-words",
    name: "헷갈리는 단어 쌍",
    intro:
      "思う·考える, 知る·分かる, 借りる·貸す, 着る·履く, 忘れる·なくす, 開く·開ける(자동사·타동사), 暑い·熱い처럼 한국어로는 한 단어로 옮겨져서 바꿔 쓰기 쉬운 짝을 나란히 봐요. 카드 뒷면의 「헷갈리면」에 차이와 예문이 있어요.",
    sortOrder: 450,
    match: {
      vocabWords: ["思う", "考える", "知る", "分かる", "楽しい", "うれしい", "寂しい", "悲しい", "習う", "勉強", "帰る", "戻る", "着る", "履く", "借りる", "貸す", "言う", "話す", "上手", "得意", "嫌い", "苦手", "予約", "約束", "理由", "原因", "有名", "人気", "便利", "簡単", "心配する", "不安", "美しい", "きれい", "少し", "ちょっと", "もう", "まだ(副詞)", "料理", "食事", "教える", "伝える", "怖い", "恐ろしい", "たくさん", "多い", "僕", "俺", "見る", "会う", "違う", "間違える", "探す", "調べる", "送る", "届ける", "働く", "勤める", "住む", "暮らす", "たぶん", "きっと", "冷たい", "寒い", "着く", "届く", "忘れる", "なくす", "返す", "戻す", "聞く", "尋ねる", "開く", "開ける", "始まる", "始める", "入る", "入れる", "閉まる", "閉める", "消える", "消す", "止まる", "止める", "出る", "出す", "決まる", "決める", "変わる", "変える", "集まる", "集める", "落ちる", "落とす", "暑い", "熱い", "早い", "速い", "優しい", "易しい", "治る", "直る", "撮る", "取る", "覚える", "思い出す", "値段", "料金", "気持ち", "気分", "遅い", "遅れる", "上がる", "登る", "急ぐ", "慌てる", "割る", "壊す", "押す", "推す", "頼む", "頼る", "暇", "退屈", "やっと", "ついに", "つい", "うっかり"],
    },
  },
  {
    id: "e16-adverbs",
    name: "자주 쓰는 부사",
    intro:
      "ちゃんと·うっかり·せめて·どうせ·まさか·結局·やっぱり처럼 회화에서 말의 느낌을 정하는 부사. 한국어로는 한 단어(제대로·무심코·적어도…)로 옮겨져도 붙는 문장 꼴이 정해진 것(決して〜ない, まさか〜とは, せめて〜だけでも)이 많아서, 예문 빈칸으로 문맥과 함께 익혀요.",
    sortOrder: 460,
    match: {
      vocabWords: ["ずいぶん", "さっそく", "とうとう", "ついに", "しばらく", "たまたま", "わざわざ", "ちゃんと", "きちんと", "しっかり", "そろそろ", "まさか", "どうせ", "せめて", "いきなり", "突然", "結局", "一応", "案外", "意外と", "むしろ", "かなり", "ほぼ", "ほとんど", "なるべく", "できるだけ", "早めに", "思わず", "つい", "うっかり", "すっかり", "ぎりぎり", "ばったり", "ぐっすり", "のんびり", "すっきり", "がっかり", "びっくり", "わくわく", "どきどき", "いらいら", "ぺこぺこ", "ぴったり", "そっくり", "にこにこ", "たいてい", "いつの間にか", "相変わらず", "必ず", "決して", "別に", "さすが", "やはり", "やっぱり", "もしかして", "もちろん", "とりあえず", "そのうち", "なんとか", "どうしても", "たった", "ただ", "少なくとも", "一体", "どうか"],
      sentenceIds: ["sadv01", "sadv02", "sadv03", "sadv04", "sadv05", "sadv06", "sadv07", "sadv08", "sadv09", "sadv10", "sadv11", "sadv12", "sadv13", "sadv14", "sadv15", "sadv16", "sadv17", "sadv18", "sadv19", "sadv20", "sadv21", "sadv22", "sadv23", "sadv24", "sadv25", "sadv26", "sadv27", "sadv28", "sadv29", "sadv30", "sadv31", "sadv32", "sadv33", "sadw01", "sadw02", "sadw03", "sadw04", "sadw05", "sadw06", "sadw07", "sadw08", "sadw09", "sadw10", "sadw11", "sadw12", "sadw13", "sadw14", "sadw15", "sadw16", "sadw17", "sadw18", "sadw19", "sadw20", "sadw21", "sadw22", "sadw23", "sadw24", "sadw25", "sadw26", "sadw27", "sadw28", "sadw29", "sadw30", "sadw31", "sadw32"],
    },
  },

  // ─── 문형: 어느 챕터에도 없던 것들 ─────────────────────────────────────
  {
    id: "c7-change-state",
    name: "변화·상태",
    intro:
      "〜くなる·〜ようになる(저절로 바뀜)와 〜くする·〜ようにする(내가 바꿈), 〜てある·〜まま(그 상태 그대로). 자동사·타동사와 같은 짝이라, 누가 했는지를 기준으로 나란히 보면 덜 헷갈려요.",
    sortOrder: 212,
    match: {
      grammarIds: ["pattern-ku-naru", "pattern-ku-suru", "pattern-you-ni-naru", "pattern-you-ni-suru", "pattern-te-aru", "pattern-mama", "pattern-te-iku-kuru", "pattern-uchi-ni", "pattern-tokoro", "pattern-te-bakari", "pattern-yasui-nikui"],
    },
  },
  {
    id: "c8-give-receive-passive",
    name: "주고받기·수동·사역",
    intro:
      "〜てあげる·〜てくれる·〜てもらう는 누가 누구에게 해 주는지, 〜られる·〜させる는 누가 당하고 누가 시키는지. 한국어로는 「해 주다」「하게 하다」로 뭉뚱그려지는 방향을 하나씩 갈라 봐요.",
    sortOrder: 214,
    match: {
      grammarIds: ["pattern-te-ageru", "pattern-te-kureru", "pattern-te-morau", "pattern-te-hoshii", "pattern-tagaru", "pattern-ukemi", "pattern-shieki"],
    },
  },
  {
    id: "c9-decide-reason",
    name: "결정·확신·이유",
    intro:
      "〜ことにする(내가 정함)와 〜ことになる(그렇게 정해짐), 〜はずだ·〜はずがない(근거 있는 확신), 〜おかげで·〜せいで(덕분·탓). 뜻은 비슷해도 말하는 사람의 태도가 다른 문형이에요.",
    sortOrder: 216,
    match: {
      grammarIds: ["pattern-koto-ni-suru", "pattern-koto-ni-naru", "pattern-hazu", "pattern-hazu-ga-nai", "pattern-okage-de", "pattern-sei-de", "pattern-noni", "pattern-temo", "pattern-nakutemo-ii", "pattern-ka-douka", "pattern-tari-tari", "pattern-sou-hearsay"],
    },
  },
  {
    id: "c10-relation",
    name: "관계를 나타내는 문형",
    intro:
      "〜について·〜にとって·〜によって·〜として처럼 조사 に·と에 동사가 붙어 굳은 말과 〜たびに·〜ついでに. 명사 바로 뒤에 붙어서 문장의 중심을 잡아 줘요.",
    sortOrder: 218,
    match: {
      grammarIds: ["pattern-ni-tsuite", "pattern-ni-totte", "pattern-ni-yotte", "pattern-to-shite", "pattern-tabi-ni", "pattern-tsuide-ni"],
    },
  },
  {
    id: "c11-connectives-adverbs",
    name: "이어 주는 말·부사",
    intro:
      "だから·でも·それから·それに·ところで·それとも로 문장과 문장을 잇고, もう·まだ·やっと·ずっと·なかなか로 시간의 느낌을 더해요. 짧은 대화가 자연스러워지는 가장 빠른 길이에요.",
    sortOrder: 219,
    match: {
      grammarIds: ["pattern-conj-dakara", "pattern-conj-demo", "pattern-conj-sorekara", "pattern-conj-soreni", "pattern-conj-tokorode", "pattern-conj-soretomo", "pattern-conj-jaa", "pattern-adv-zenzen", "pattern-adv-amari", "pattern-adv-nakanaka", "pattern-adv-yatto", "pattern-adv-zutto", "pattern-adv-kitto-tabun", "pattern-adv-mou-mada", "pattern-adv-sekkaku", "pattern-adv-sorosoro"],
    },
  },
  {
    id: "c12-n2-notice",
    name: "N2 문형: 안내문·뉴스",
    intro:
      "〜につき·〜際に·〜に応じて·〜にかかわらず처럼 역의 안내문, 메일, 뉴스에서 만나는 문형. 말로 쓰기보다 읽고 알아듣는 게 먼저라 뜻과 붙는 꼴만 잡아 두면 돼요.",
    sortOrder: 530,
    match: {
      grammarIds: ["pattern-ni-tsuki", "pattern-sai-ni", "pattern-ni-atatte", "pattern-ni-oite", "pattern-ni-kansuru", "pattern-ni-kuwaete", "pattern-ni-tomonatte", "pattern-ni-oujite", "pattern-ni-sotte", "pattern-ni-motozuite", "pattern-ni-hanshite", "pattern-ni-kakawarazu", "pattern-o-towazu", "pattern-sashitsukae-nai"],
    },
  },
  {
    id: "c13-n2-cause",
    name: "N2 문형: 계기·이유·결과",
    intro:
      "〜をきっかけに·〜ことから·〜だけあって·〜ばかりに·〜あげく. 왜 그렇게 되었는지, 그 결과가 좋은지 나쁜지까지 문형 하나에 담겨요.",
    sortOrder: 540,
    match: {
      grammarIds: ["pattern-o-kikkake-ni", "pattern-o-tsuujite", "pattern-o-moto-ni", "pattern-o-komete", "pattern-koto-kara", "pattern-dake-atte", "pattern-bakari-ni", "pattern-ijou-wa", "pattern-ageku", "pattern-sue-ni", "pattern-ue-de", "pattern-kiri", "pattern-to-tomo-ni", "pattern-tsutsu-aru"],
    },
  },
  {
    id: "c14-n2-attitude",
    name: "N2 문형: 어쩔 수 없음·가능성",
    intro:
      "〜ざるを得ない(어쩔 수 없이)·〜かねない(그럴지도)·〜かねる(하기 어렵다)·〜がたい(믿기 어렵다). 비슷하게 생긴 부정형이 많아서 서로 견주며 외우는 게 좋아요.",
    sortOrder: 550,
    match: {
      grammarIds: ["pattern-zaru-o-enai", "pattern-kanenai", "pattern-kaneru", "pattern-gatai", "pattern-eru", "pattern-mono-nara", "pattern-nai-koto-niwa", "pattern-te-irarenai", "pattern-made-mo-nai", "pattern-to-iu-mono-dewa-nai"],
    },
  },
  {
    id: "c15-n2-contrast",
    name: "N2 문형: 대비·관점",
    intro:
      "〜一方で·〜反面·〜にもかかわらず·〜はともかく로 두 가지를 맞대어 보고, 〜から見ると·〜にかけては로 누구의 눈인지, 무엇에 관해서인지를 밝혀요.",
    sortOrder: 560,
    match: {
      grammarIds: ["pattern-ippou-de", "pattern-hanmen", "pattern-nimo-kakawarazu", "pattern-wa-tomokaku", "pattern-bakari-ka", "pattern-tsutsu-mo", "pattern-koto-naku", "pattern-kara-suru-to", "pattern-ni-kakete-wa", "pattern-nuku", "pattern-yara-yara"],
    },
  },

  // ─── 생활 어휘 (vocab-basic-gaps) ──────────────────────────────────────
  {
    id: "e17-school-events",
    name: "생활 어휘: 학교·시험·배움",
    intro:
      "受験·点数·満点·不合格 같은 시험 말과 入学式·運動会·文化祭 같은 학교 행사. 드라마와 만화에 자주 나와서 귀에 먼저 익는 단어들이에요.",
    sortOrder: 470,
    match: {
      vocabWords: ["教師", "担任", "教科書", "授業中", "中学", "体育館", "正門", "研究室", "入学式", "卒業式", "運動会", "文化祭", "受験", "点数", "満点", "不合格", "学習", "学力", "学費", "学者", "暗記", "解答", "算数", "化学", "語学", "実験", "論文", "専攻", "読書", "要約"],
      sentenceIds: ["sbase367", "sbase191", "sbase075", "sbase370", "sbase198", "sbase371", "sbase162", "sbase011", "sbase369", "sbase368", "sbase372", "sbase373", "sbase374", "sbase376", "sbase377", "sbase375", "sbase050", "sbase052", "sbase366", "sbase051", "sbase023", "sbase045", "sbase112", "sbase047", "sbase098", "sbase118", "sbase323", "sbase167", "sbase231", "sbase399"],
    },
  },
  {
    id: "e18-time-words",
    name: "생활 어휘: 때를 나타내는 말",
    intro:
      "昨夜·昨晩·今夜·早朝·深夜·真夜中로 하루를, 前日·当日·後日·先日로 약속 날을, 年末·真夏·真冬로 한 해를 나눠 봐요. 한자를 알면 뜻이 거의 그대로 보여요.",
    sortOrder: 480,
    match: {
      vocabWords: ["昨夜", "昨晩", "今夜", "早朝", "深夜", "真夜中", "夜明け", "朝日", "夜空", "本日", "前日", "当日", "後日", "先日", "初日", "毎週", "毎回", "前回", "次回", "以前", "過去", "一日中", "年中", "年末", "年末年始", "祝日", "記念日", "真夏", "真冬"],
      sentenceIds: ["sbase107", "sbase395", "sbase327", "sbase397", "sbase150", "sbase396", "sbase303", "sbase386", "sbase384", "sbase394", "sbase391", "sbase227", "sbase392", "sbase393", "sbase390", "sbase002", "sbase332", "sbase333", "sbase334", "sbase028", "sbase053", "sbase335", "sbase247", "sbase246", "sbase383", "sbase382", "sbase074", "sbase387", "sbase388"],
    },
  },
  {
    id: "e19-body-health-words",
    name: "생활 어휘: 몸·건강",
    intro:
      "微熱·高熱·食中毒·体力·血液와 額·足首·指先·前髪. 병원과 약국, 미용실에서 바로 쓰는 말들이에요.",
    sortOrder: 490,
    match: {
      vocabWords: ["全身", "手足", "右手", "左手", "両手", "片手", "足首", "指先", "薬指", "額", "皮膚", "前髪", "髪型", "髪の毛", "息", "血液", "痛み", "疲れ", "微熱", "高熱", "食中毒", "体力", "調子", "状態", "回復", "異常", "正常", "予防", "水分", "眠気"],
      sentenceIds: ["sbase168", "sbase214", "sbase357", "sbase358", "sbase355", "sbase356", "sbase359", "sbase409", "sbase081", "sbase260", "sbase261", "sbase346", "sbase347", "sbase061", "sbase024", "sbase083", "sbase029", "sbase209", "sbase360", "sbase361", "sbase362", "sbase363", "sbase203", "sbase141", "sbase044", "sbase026", "sbase160", "sbase309", "sbase156", "sbase245"],
    },
  },
  {
    id: "e20-news-words",
    name: "뉴스에서 듣는 말",
    intro:
      "発生·接近·上昇·低下·首相·選手·優勝·引退처럼 뉴스와 신문 제목에 되풀이되는 한자어. 한국어 한자어와 거의 같아서, 읽기만 익히면 뉴스가 갑자기 들리기 시작해요.",
    sortOrder: 500,
    match: {
      vocabWords: ["首相", "大統領", "国会", "外交", "首都", "地方", "住民", "団体", "代表", "専門家", "発生", "接近", "上昇", "低下", "死亡", "盗難", "混乱", "恐怖", "差別", "平等", "平和", "産業", "工業", "石油", "失業", "大会", "選手", "優勝", "引退", "出場", "観客", "記事", "広告"],
      sentenceIds: ["sbase133", "sbase180", "sbase100", "sbase403", "sbase134", "sbase195", "sbase132", "sbase188", "sbase181", "sbase380", "sbase251", "sbase164", "sbase140", "sbase216", "sbase127", "sbase226", "sbase102", "sbase077", "sbase110", "sbase264", "sbase278", "sbase013", "sbase012", "sbase163", "sbase122", "sbase176", "sbase166", "sbase297", "sbase033", "sbase136", "sbase064", "sbase072", "sbase093"],
    },
  },
  {
    id: "e21-digital-words",
    name: "스마트폰·신청서에서 보는 말",
    intro:
      "電源·入力·更新·受信·投稿·録画와 申込書·用紙·性別·合計·送金. 화면과 서류에 짧게 적혀 있어서 문맥 없이도 알아봐야 하는 단어들이에요.",
    sortOrder: 510,
    match: {
      vocabWords: ["携帯", "電源", "入力", "受信", "更新", "投稿", "撮影", "録画", "編集", "自動", "操作", "電子", "通信", "完了", "有効", "申込書", "用紙", "見本", "性別", "日時", "人数", "合計", "金額", "代金", "送金", "券", "担当者", "参加者", "管理", "駐車", "通行", "徒歩"],
      sentenceIds: ["sbase337", "sbase338", "sbase398", "sbase342", "sbase341", "sbase340", "sbase339", "sbase322", "sbase279", "sbase124", "sbase172", "sbase222", "sbase208", "sbase070", "sbase296", "sbase294", "sbase305", "sbase288", "sbase159", "sbase237", "sbase242", "sbase092", "sbase079", "sbase177", "sbase365", "sbase086", "sbase379", "sbase378", "sbase069", "sbase199", "sbase207", "sbase235"],
    },
  },
  {
    id: "e22-feelings-people-words",
    name: "마음·사람 사이의 말",
    intro:
      "恋·出会い·別れ·友情·愛情와 不満·失望·感情·信用. 노래 가사와 드라마 대사에 가장 많이 나오는 단어들이에요.",
    sortOrder: 520,
    match: {
      vocabWords: ["恋", "恋愛", "愛情", "友情", "友人", "出会い", "出会う", "別れ", "交際", "婚約", "離婚", "人生", "人間", "他人", "父親", "母親", "感情", "悲しみ", "笑い", "不満", "失望", "不幸", "幸運", "信用", "関心", "意志", "理想", "礼儀", "常識", "欠点", "長所", "短所"],
      sentenceIds: ["sbase089", "sbase319", "sbase019", "sbase298", "sbase236", "sbase212", "sbase213", "sbase325", "sbase094", "sbase101", "sbase312", "sbase149", "sbase241", "sbase187", "sbase194", "sbase256", "sbase066", "sbase060", "sbase326", "sbase272", "sbase123", "sbase267", "sbase090", "sbase151", "sbase067", "sbase025", "sbase313", "sbase317", "sbase139", "sbase084", "sbase200", "sbase201"],
    },
  },
  {
    id: "e23-loanwords-daily",
    name: "외래어: 음식·옷·집",
    intro:
      "カレー·チーズ·ワンピース·シーツ. 뜻은 바로 알지만 소리와 표기가 한국어와 조금씩 달라서(커피는 コーヒー, 버터는 バター), 장음 ー과 작은 ッ의 자리를 눈에 익히는 게 전부예요.",
    sortOrder: 610,
    match: {
      vocabWords: ["カレー", "スープ", "チーズ", "バター", "パスタ", "バナナ", "オレンジ", "チョコレート", "ハンバーガー", "ヨーグルト", "トースト", "ミルク", "ワイン", "アルコール", "ガム", "ソース", "レシピ", "グラス", "ペットボトル", "ワンピース", "ドレス", "ブラウス", "ワイシャツ", "ジーンズ", "マフラー", "ベルト", "パジャマ", "レインコート", "ウール", "シーツ", "カーペット", "バケツ", "ブラシ", "ペンキ", "ガス", "スイッチ", "コード", "ビニール"],
      sentenceIds: ["smore185", "smore216", "smore237", "smore259", "smore258", "smore262", "smore177", "smore240", "smore265", "smore303", "smore245", "smore298", "smore318", "smore167", "smore183", "smore231", "smore312", "smore193", "smore285", "smore319", "smore250", "smore284", "smore317", "smore211", "smore296", "smore288", "smore260", "smore311", "smore172", "smore210", "smore179", "smore257", "smore283", "smore289", "smore181", "smore215", "smore199", "smore270"],
    },
  },
  {
    id: "e24-loanwords-town",
    name: "외래어: 거리·운동·놀이",
    intro:
      "ビル·ポスト·トラック와 サッカー·スキー·キャンプ. ガソリンスタンド(주유소)·バイク(오토바이)처럼 영어와도 한국어와도 뜻이 다른 말을 특히 조심해요.",
    sortOrder: 620,
    match: {
      vocabWords: ["ビル", "ポスト", "ロビー", "カウンター", "カード", "ガソリンスタンド", "オートバイ", "バイク", "トラック", "タイヤ", "エンジン", "ハンドル", "ブレーキ", "シートベルト", "ヘルメット", "スピード", "サッカー", "バスケットボール", "ゴルフ", "スキー", "スケート", "マラソン", "ボール", "ラケット", "チーム", "コーチ", "メンバー", "トレーニング", "ハイキング", "キャンプ", "テント", "ピクニック", "ダンス", "カラオケ", "デート", "クリスマス", "オリンピック"],
      sentenceIds: ["smore271", "smore291", "smore316", "smore180", "smore178", "smore182", "smore174", "smore252", "smore248", "smore234", "smore173", "smore264", "smore280", "smore209", "smore287", "smore227", "smore205", "smore261", "smore202", "smore217", "smore218", "smore297", "smore292", "smore306", "smore238", "smore198", "smore301", "smore249", "smore256", "smore186", "smore244", "smore267", "smore236", "smore184", "smore241", "smore195", "smore176"],
    },
  },
  {
    id: "e25-loanwords-media",
    name: "외래어: 일·방송·화면",
    intro:
      "メッセージ·システム·リスト와 ドラマ·アニメ·インタビュー. 회사와 방송, 스마트폰 화면에서 하루에도 몇 번씩 보는 말이에요.",
    sortOrder: 630,
    match: {
      vocabWords: ["オフィス", "コンピューター", "システム", "ソフト", "クリック", "メッセージ", "リスト", "グラフ", "プラン", "プリント", "アイデア", "デザイン", "サンプル", "スピーチ", "リーダー", "ベテラン", "プロ", "バイト", "クラス", "クラブ", "サークル", "ドラマ", "アニメ", "アナウンサー", "インタビュー", "コマーシャル", "マスコミ", "チャンネル", "タイトル", "ストーリー", "シリーズ", "ファン", "モデル", "ステージ", "リズム", "スピーカー", "マイク"],
      sentenceIds: ["smore175", "smore203", "smore212", "smore232", "smore196", "smore300", "smore309", "smore194", "smore278", "smore279", "smore162", "smore243", "smore207", "smore226", "smore307", "smore286", "smore281", "smore255", "smore191", "smore192", "smore204", "smore247", "smore166", "smore165", "smore171", "smore200", "smore294", "smore239", "smore233", "smore223", "smore214", "smore274", "smore302", "smore222", "smore308", "smore225", "smore293"],
    },
  },
  {
    id: "e26-verbs-change",
    name: "동사: 바꾸고 옮기고 다루기",
    intro:
      "強める·弱める, 広げる·広まる, 固める·固まる처럼 꼬리만 다른 짝과 担ぐ·砕く·挟まる 같은 손동작. 〜を로 받는지 〜が로 받는지를 예문에서 확인하며 봐요.",
    sortOrder: 640,
    match: {
      vocabWords: ["合わせる", "替える", "移す", "薄める", "強める", "強まる", "弱める", "弱まる", "固める", "固まる", "緩める", "緩む", "広げる", "広まる", "広める", "近づける", "溶かす", "煮える", "砕く", "崩す", "潰れる", "散らす", "染まる", "混じる", "満ちる", "満たす", "盛る", "組む", "担ぐ", "持ち上げる", "引っ張る", "挟まる", "取れる", "抜ける", "取り付ける", "締める", "離す", "転がす", "刺す", "刺さる"],
      sentenceIds: ["smore002", "smore011", "smore006", "smore004", "smore050", "smore049", "smore097", "smore096", "smore013", "smore012", "smore094", "smore093", "smore073", "smore074", "smore075", "smore044", "smore053", "smore063", "smore020", "smore019", "smore048", "smore045", "smore038", "smore079", "smore083", "smore084", "smore092", "smore021", "smore014", "smore090", "smore072", "smore070", "smore059", "smore066", "smore058", "smore034", "smore071", "smore027", "smore030", "smore029"],
    },
  },
  {
    id: "e27-verbs-people",
    name: "동사: 사람과 마음",
    intro:
      "招く·導く·薦める처럼 남에게 하는 일과 憎む·苦しむ·裏切る처럼 마음에 남는 일. 〜に를 쓰는지 〜を를 쓰는지에 따라 누가 누구에게인지가 갈려요.",
    sortOrder: 650,
    match: {
      vocabWords: ["招く", "薦める", "導く", "責める", "裏切る", "憎む", "驚かす", "可愛がる", "気に入る", "好む", "苦しむ", "恵まれる", "亡くす", "去る", "追いつく", "逆らう", "禁じる", "加わる", "受かる", "就く", "見つめる", "見上げる", "見下ろす", "立ち上がる", "立ち止まる", "呼び止める", "泊める", "降ろす", "盛り上がる", "流行る"],
      sentenceIds: ["smore080", "smore035", "smore085", "smore036", "smore007", "smore065", "smore009", "smore015", "smore017", "smore024", "smore022", "smore088", "smore061", "smore033", "smore008", "smore028", "smore018", "smore023", "smore003", "smore047", "smore086", "smore081", "smore082", "smore039", "smore040", "smore095", "smore055", "smore010", "smore091", "smore060"],
    },
  },
  {
    id: "e28-adverbs-2",
    name: "자주 쓰는 부사 2",
    intro:
      "何度も·全く·少しも·間もなく·同時に처럼 뉴스와 책에서도 두루 쓰는 부사. 少しも〜ない, 単に〜だけ처럼 뒤에 올 말이 정해진 것은 짝째로 외워요.",
    sortOrder: 660,
    match: {
      vocabWords: ["何度も", "何となく", "全く", "少しも", "大分", "最も", "約", "一度に", "同時に", "次々", "続々", "間もなく", "再び", "常に", "絶えず", "当分", "多少", "一層", "今更", "改めて", "単に", "正に", "実に", "自然に", "意外に", "思い切り", "仮に", "果たして", "万一", "自ら", "共に", "元々"],
      sentenceIds: ["smore147", "smore148", "smore151", "smore137", "smore139", "smore320", "smore156", "smore130", "smore144", "smore133", "smore138", "smore154", "smore149", "smore143", "smore141", "smore145", "smore140", "smore131", "smore132", "smore157", "smore142", "smore150", "smore135", "smore136", "smore129", "smore134", "smore158", "smore159", "smore152", "smore153", "smore146", "smore155"],
    },
  },
  {
    id: "e29-pointing-asking",
    name: "가리키고 묻는 말",
    intro:
      "これ(나 가까이)·それ(상대 가까이)·あれ(둘 다에게서 멀리)와 どの·なぜ·もし. おじいさん·おばさん 같은 부르는 말까지, 대화의 첫머리에 서는 말들이에요.",
    sortOrder: 213,
    match: {
      vocabWords: ["これ", "それ", "あれ", "どの", "こんな", "そんな", "そちら", "あちら", "なぜ", "もし", "おじいさん", "おばあさん", "おじさん", "おばさん", "かかる", "やる", "おかげ", "きっかけ", "なるほど", "まあまあ"],
      sentenceIds: ["skana001", "skana002", "skana003", "skana004", "skana007", "skana008", "skana009", "skana010", "skana005", "skana006", "skana011", "skana012", "skana013", "skana014", "skana049", "skana050", "skana079", "skana078", "skana044", "skana041"],
    },
  },
  {
    id: "e30-mimetic",
    name: "소리와 모양을 흉내 낸 말",
    intro:
      "きらきら·ふわふわ·じろじろ처럼 두 번 겹치는 말과 じっと·そっと·ぼんやり. 한국어 의태어처럼 느낌으로 외우고, 어떤 동사와 붙는지(じっと見る, そっと閉める)까지 함께 봐요.",
    sortOrder: 670,
    match: {
      vocabWords: ["きらきら", "ふわふわ", "ふらふら", "ぶらぶら", "ばらばら", "じろじろ", "ぎっしり", "じっと", "そっと", "さっと", "じっくり", "ぼんやり", "めちゃくちゃ", "ますます", "まるで", "ふと", "せいぜい", "しょっちゅう", "ちっとも", "あちこち", "なんだか", "そのまま", "それぞれ", "すべて"],
      sentenceIds: ["skana034", "skana035", "skana036", "skana037", "skana038", "skana032", "skana033", "skana028", "skana029", "skana030", "skana031", "skana039", "skana042", "skana022", "skana023", "skana040", "skana047", "skana027", "skana043", "skana048", "skana045", "skana020", "skana016", "skana015"],
    },
  },
  {
    id: "e31-home-animals",
    name: "생활 어휘: 부엌·몸·동물",
    intro:
      "じゃがいも·きゅうり·こしょう, まぶた·ひげ, うさぎ·からす·せみ. 한자가 있어도 보통 가나로 적는 이름들이라 소리로 바로 떠올라야 해요.",
    sortOrder: 680,
    match: {
      vocabWords: ["じゃがいも", "きゅうり", "トマト", "キャベツ", "レタス", "レモン", "きのこ", "こしょう", "みそ", "おかず", "はさみ", "ひも", "ほこり", "ぬいぐるみ", "おむつ", "うがい", "しゃっくり", "ためいき", "ひげ", "まぶた", "うさぎ", "ねずみ", "きりん", "ライオン", "ペンギン", "かえる", "はと", "からす", "せみ"],
      sentenceIds: ["skana088", "skana089", "skana090", "skana091", "skana092", "skana093", "skana094", "skana095", "skana096", "skana074", "skana083", "skana084", "skana082", "skana085", "skana076", "skana073", "skana080", "skana081", "skana086", "skana087", "skana097", "skana098", "skana099", "skana100", "skana101", "skana102", "skana103", "skana104", "skana105"],
    },
  },
  {
    id: "e32-collocation-daily",
    name: "짝지어 쓰는 말: 매일",
    intro:
      "薬を飲む(약을 먹다)·傘をさす(우산을 쓰다)·風邪を引く(감기에 걸리다). 한국어를 그대로 옮기면 어색해지는 짝이라, 명사와 동사를 한 덩어리로 외워요.",
    sortOrder: 675,
    match: {
      vocabWords: ["薬を飲む", "風邪を引く", "傘をさす", "電話に出る", "電話をかける", "電話を切る", "シャワーを浴びる", "お風呂に入る", "眼鏡をかける", "帽子をかぶる", "靴を履く", "ネクタイを締める", "辞書を引く", "写真を撮る", "歯を磨く", "けがをする", "熱が出る", "お腹が空く", "のどが渇く", "お金を下ろす", "お金を払う", "夢を見る", "目が覚める", "お茶を入れる", "お湯を沸かす", "ご飯を炊く", "電気をつける", "電気を消す", "鍵をかける", "音楽をかける", "目覚ましをかける", "アイロンをかける", "掃除機をかける", "汗をかく", "いびきをかく", "ピアノを弾く", "くしゃみが出る", "お腹を壊す", "髪を切る", "ひげをそる"],
      sentenceIds: ["sphr001", "sphr002", "sphr003", "sphr004", "sphr005", "sphr006", "sphr007", "sphr008", "sphr009", "sphr010", "sphr011", "sphr012", "sphr013", "sphr014", "sphr015", "sphr021", "sphr022", "sphr023", "sphr024", "sphr025", "sphr026", "sphr028", "sphr029", "sphr030", "sphr031", "sphr032", "sphr033", "sphr034", "sphr052", "sphr053", "sphr055", "sphr056", "sphr057", "sphr058", "sphr059", "sphr062", "sphr066", "sphr067", "sphr069", "sphr070"],
    },
  },
  {
    id: "e33-collocation-social",
    name: "짝지어 쓰는 말: 밖에서",
    intro:
      "約束を守る·迷惑をかける·お世話になる처럼 사람과 일에 쓰는 짝. 友達に会う, バスに乗る는 조사도 한국어(을·를)와 달라요.",
    sortOrder: 676,
    match: {
      vocabWords: ["年を取る", "約束を守る", "約束を破る", "うそをつく", "ため息をつく", "味をみる", "席を外す", "列に並ぶ", "連絡を取る", "試験を受ける", "授業に出る", "会社を休む", "会社を辞める", "アルバイトを探す", "道に迷う", "道が込む", "角を曲がる", "バスに乗る", "友達に会う", "彼女ができる", "子供が生まれる", "迷惑をかける", "心配をかける", "時間がかかる", "興味を持つ", "計画を立てる", "将棋を指す", "お世話になる", "犬を飼う", "体を壊す", "席を取る", "雪が積もる", "花が咲く", "席を譲る", "腹が立つ", "腹を立てる"],
      sentenceIds: ["sphr152", "sphr016", "sphr017", "sphr018", "sphr019", "sphr020", "sphr027", "sphr035", "sphr036", "sphr037", "sphr038", "sphr039", "sphr040", "sphr041", "sphr042", "sphr043", "sphr044", "sphr045", "sphr046", "sphr047", "sphr048", "sphr049", "sphr050", "sphr051", "sphr054", "sphr060", "sphr061", "sphr063", "sphr064", "sphr065", "sphr068", "sphr071", "sphr072", "sphr073", "sphr074", "sphr075"],
    },
  },
  {
    id: "e34-idiom-ki",
    name: "관용구: 気",
    intro:
      "気が合う·気になる·気にする·気をつける. 気 하나로 마음, 느낌, 주의, 성미를 다 말해요. が인지 に인지 を인지가 뜻을 가르니 조사째로 외워요.",
    sortOrder: 677,
    match: {
      vocabWords: ["気が合う", "気がする", "気がつく", "気になる", "気にする", "気をつける", "気を使う", "気が短い", "気が長い", "気が重い", "気が変わる", "気が済む", "気が進まない", "気を失う"],
      sentenceIds: ["sphr076", "sphr077", "sphr078", "sphr079", "sphr080", "sphr081", "sphr082", "sphr083", "sphr084", "sphr085", "sphr086", "sphr087", "sphr088", "sphr089"],
    },
  },
  {
    id: "e35-idiom-body",
    name: "관용구: 몸",
    intro:
      "顔が広い(발이 넓다), 口が堅い(입이 무겁다), 足を洗う(손을 씻다). 한국어와 몸의 자리가 바뀌는 것이 많아서 비교하며 외우면 오래 남아요.",
    sortOrder: 678,
    match: {
      vocabWords: ["手が離せない", "手を貸す", "手に入れる", "手に入る", "手を抜く", "手がかかる", "手が足りない", "手が空く", "目が高い", "目がない", "目が回る", "目を通す", "目を離す", "目に浮かぶ", "人目を気にする", "耳が痛い", "耳が遠い", "耳にする", "耳を傾ける", "口が堅い", "口が軽い", "口に合う", "口を出す", "口が滑る", "顔が広い", "顔を出す", "頭に来る", "頭が固い", "頭が上がらない", "首になる", "首を長くする", "肩を落とす", "胸がいっぱいになる", "胸を張る", "腹を割る", "お腹がいっぱい", "足を運ぶ", "足を引っ張る", "足が棒になる", "足を洗う", "腕がいい", "鼻が高い"],
      sentenceIds: ["sphr090", "sphr091", "sphr092", "sphr093", "sphr094", "sphr095", "sphr096", "sphr097", "sphr098", "sphr099", "sphr100", "sphr101", "sphr102", "sphr103", "sphr104", "sphr105", "sphr106", "sphr107", "sphr108", "sphr109", "sphr110", "sphr111", "sphr112", "sphr113", "sphr114", "sphr115", "sphr116", "sphr117", "sphr118", "sphr119", "sphr120", "sphr121", "sphr122", "sphr123", "sphr124", "sphr125", "sphr126", "sphr127", "sphr128", "sphr129", "sphr130", "sphr131"],
    },
  },
  {
    id: "e36-idiom-life",
    name: "관용구: 마음과 일상",
    intro:
      "水に流す·息が合う·猫の手も借りたい처럼 그림이 그려지는 말. 뜻만 외우지 말고 어떤 장면에서 쓰는지 예문으로 봐요.",
    sortOrder: 679,
    match: {
      vocabWords: ["息が合う", "心を込める", "心に残る", "言うまでもない", "仕方がない", "話が合う", "猫の手も借りたい", "水に流す", "話に花が咲く", "一息つく", "音を上げる", "お世辞を言う", "愚痴をこぼす", "けりがつく", "様子を見る", "間が空く", "息を抜く", "白黒つける", "迷子になる", "世話をする"],
      sentenceIds: ["sphr132", "sphr133", "sphr134", "sphr135", "sphr136", "sphr137", "sphr138", "sphr139", "sphr140", "sphr141", "sphr142", "sphr143", "sphr144", "sphr145", "sphr146", "sphr147", "sphr148", "sphr149", "sphr150", "sphr151"],
    },
  },
  {
    id: "e37-false-friends",
    name: "한국어와 뜻이 다른 한자어",
    intro:
      "工夫는 공부가 아니라 궁리, 模様는 모양이 아니라 무늬. 한자음으로 짐작하면 틀리는 말만 모았어요. 단어 뒷면의 「뜻 주의」 줄을 꼭 읽어요.",
    sortOrder: 690,
    match: {
      vocabWords: ["工夫", "大丈夫", "丈夫", "来日", "都合", "人事", "大勢", "物件", "中止", "大家", "真面目", "生徒", "学生", "気分", "適当", "微妙", "大変", "文章", "主人", "浪人", "ぜひ", "にんじん", "用意", "旅館", "文句", "模様", "自慢", "電車", "上品", "一方", "愛人", "八方美人", "家内", "用心", "始末", "一人前", "薬味"],
      sentenceIds: ["sfalse001", "sfalse002", "sfalse003", "sfalse004", "sfalse005", "sfalse006", "sfalse007"],
    },
  },
  {
    id: "e38-grammar-talk",
    name: "회화에서 자주 듣는 문형",
    intro:
      "お待ちください·〜たつもり·〜そうになった·〜ってば처럼 교과서 뒤쪽에 숨어 있지만 매일 들리는 문형. 비슷한 짝(〜ないで와 〜なくて, 〜つもり와 〜たつもり)을 견줘 가며 봐요.",
    sortOrder: 700,
    match: {
      grammarIds: ["pattern-o-kudasai", "pattern-nakute", "pattern-tochuu-de", "pattern-temo-shou-ga-nai", "pattern-ta-tsumori", "pattern-sou-ni-naru", "pattern-wasureru", "pattern-nai-kana", "pattern-to-iu-ka", "pattern-datte", "pattern-tteba", "pattern-makuru", "pattern-to-omottara", "pattern-janai-desu-ka", "pattern-you-ni-natte-iru"],
    },
  },
  // 한자 넓히기
  {
    id: "e39-nature-words",
    name: "한자 넓히기: 하늘과 물가",
    intro:
      "雨는 雨雲에서는 あま, 風는 秋風·潮風에서 かぜ. 아는 한자가 다른 글자와 붙으면 읽기가 어떻게 바뀌는지 보면서 익혀요.",
    sortOrder: 710,
    match: {
      vocabWords: ["雨雲", "雷雨", "霧雨", "雨粒", "吹雪", "秋風", "潮風", "夕涼み", "太陽光", "半島", "本州", "砂浜", "川岸", "港町", "山脈", "谷間", "溶岩", "夜桜", "竹林", "雑草", "新芽", "熟す", "田畑", "田んぼ", "農村", "白熊", "金魚", "暗闇"],
      sentenceIds: ["skw002", "skw059", "skw060", "skw052", "skw165", "skw197", "skw214", "skw195", "skw118", "skw003", "skw187", "skw027", "skw095", "skw115", "skw218", "skw045", "skw042", "skw028", "skw038", "skw040", "skw023", "skw124", "skw010", "skw228", "skw037", "skw201", "skw047", "skw066"],
    },
  },
  {
    id: "e40-food-words",
    name: "한자 넓히기: 먹고 마시기",
    intro:
      "かき氷·枝豆·卵焼き·漬物처럼 일본 식탁과 이자카야 메뉴판에서 그대로 만나는 말.",
    sortOrder: 720,
    match: {
      vocabWords: ["かき氷", "枝豆", "卵焼き", "焼き芋", "串焼き", "菓子パン", "漬物", "梅干し", "干し柿", "洋梨", "麺類", "新米", "餅つき", "珍味", "塩味", "濃厚", "麦茶", "瓶詰め", "空き缶", "土鍋", "炭火", "箸置き", "猫舌", "胃腸", "胃薬"],
      sentenceIds: ["skw008", "skw029", "skw035", "skw051", "skw220", "skw087", "skw100", "skw144", "skw205", "skw202", "skw210", "skw097", "skw194", "skw196", "skw127", "skw090", "skw098", "skw101", "skw055", "skw208", "skw009", "skw126", "skw213", "skw022", "skw140"],
    },
  },
  {
    id: "e41-wear-colors",
    name: "한자 넓히기: 옷과 색",
    intro:
      "長袖·半袖·厚着로 옷차림을, 紺色·緑色·紫色로 색을 말해요. 色는 뒤에 붙으면 いろ로 읽어요.",
    sortOrder: 730,
    match: {
      vocabWords: ["長袖", "半袖", "厚着", "私服", "裸足", "日傘", "腕時計", "膝掛け", "靴底", "衣替え", "寸法", "毛糸", "織物", "手芸", "裁縫", "包装", "花嫁", "眉毛", "紺色", "緑色", "紫色", "虹色", "鮮やか"],
      sentenceIds: ["skw061", "skw062", "skw076", "skw034", "skw065", "skw091", "skw088", "skw209", "skw128", "skw134", "skw160", "skw039", "skw171", "skw132", "skw161", "skw156", "skw058", "skw064", "skw067", "skw117", "skw070", "skw069", "skw081"],
    },
  },
  {
    id: "e42-home-things",
    name: "한자 넓히기: 집과 거리의 물건",
    intro:
      "爪切り·水筒·灰皿·定規처럼 손에 잡히는 물건과, 電柱·街灯·標識처럼 길에서 보이는 것.",
    sortOrder: 740,
    match: {
      vocabWords: ["学習机", "筆箱", "定規", "風船", "針金", "綿棒", "爪切り", "水筒", "灰皿", "通帳", "封", "羽毛布団", "肘掛け", "壁紙", "蛍光灯", "蚊取り線香", "風鈴", "縁側", "裏庭", "裏側", "隅々", "拭き掃除", "泡立てる", "学生寮", "排水溝", "電柱", "街灯", "看板", "標識", "歩道橋", "上り坂"],
      sentenceIds: ["skw198", "skw116", "skw173", "skw073", "skw017", "skw032", "skw056", "skw084", "skw119", "skw112", "skw083", "skw044", "skw227", "skw057", "skw224", "skw204", "skw054", "skw049", "skw150", "skw151", "skw211", "skw168", "skw025", "skw048", "skw225", "skw007", "skw141", "skw121", "skw143", "skw114", "skw110"],
    },
  },
  {
    id: "e43-learn-play",
    name: "한자 넓히기: 배우고 즐기기",
    intro:
      "春休み·校庭·班長 같은 학교 말부터 芸能人·脇役·伴奏까지. 絵本은 えほん, 版画는 はんが로 뒤 글자 소리가 달라져요.",
    sortOrder: 750,
    match: {
      vocabWords: ["春休み", "冬休み", "校庭", "班長", "委員会", "私立", "挙手", "空欄", "縦書き", "枚数", "丸", "入賞", "鬼ごっこ", "弓道", "水族館", "絵本", "昔話", "詩集", "聖書", "週刊誌", "夕刊", "版画", "似顔絵", "描写", "口笛", "伴奏", "弟子", "芸能人", "脇役", "謎解き", "幻想的"],
      sentenceIds: ["skw004", "skw106", "skw113", "skw215", "skw111", "skw033", "skw146", "skw226", "skw016", "skw072", "skw096", "skw135", "skw026", "skw043", "skw099", "skw024", "skw006", "skw186", "skw159", "skw123", "skw175", "skw079", "skw108", "skw162", "skw011", "skw157", "skw137", "skw131", "skw223", "skw222", "skw221"],
    },
  },
  {
    id: "e44-people-mind",
    name: "한자 넓히기: 사람과 마음",
    intro:
      "口癖·猫舌처럼 사람의 버릇을, 冷や汗·深呼吸처럼 몸의 반응을 말하는 말. 悩み·傷つく는 고민을 나눌 때 바로 써요.",
    sortOrder: 760,
    match: {
      vocabWords: ["誰も", "僕ら", "君たち", "夫妻", "一人娘", "初孫", "恩人", "偉人", "悪魔", "幹事", "大声", "叫び声", "沈黙", "口癖", "姿勢", "腕枕", "腰掛ける", "揺らす", "深呼吸", "冷や汗", "奥歯", "肺炎", "看病", "喫煙", "衛生", "悩み", "傷つく", "頑固", "頭脳", "裕福", "多忙", "老後", "暇つぶし", "宣言", "勧誘"],
      sentenceIds: ["skw199", "skw206", "skw207", "skw068", "skw036", "skw019", "skw012", "skw089", "skw105", "skw174", "skw001", "skw164", "skw163", "skw219", "skw212", "skw203", "skw103", "skw166", "skw122", "skw102", "skw082", "skw018", "skw120", "skw085", "skw075", "skw104", "skw125", "skw086", "skw154", "skw138", "skw080", "skw139", "skw092", "skw183", "skw182"],
    },
  },
  {
    id: "e45-society-words",
    name: "한자 넓히기: 사회와 역사",
    intro:
      "改革·条約·人権처럼 한국어 한자음 그대로 뜻이 통하는 말이 많아요. 空き巣(빈집털이)·銭湯(대중목욕탕)은 일본에서만 쓰는 말이에요.",
    sortOrder: 770,
    match: {
      vocabWords: ["都道府県", "国旗", "区域", "各地", "沿線", "仏教", "墓参り", "門松", "銭湯", "競馬", "日本刀", "武器", "兵士", "史上", "条約", "改革", "人権", "賛否", "規律", "罪", "殺人", "空き巣", "落とし穴", "財産", "株価", "業績", "貨物", "漁船", "欠航", "発射", "改良", "開幕", "反則", "強敵", "批評", "教訓", "要因", "旧姓"],
      sentenceIds: ["skw147", "skw021", "skw188", "skw148", "skw185", "skw030", "skw031", "skw217", "skw158", "skw046", "skw041", "skw169", "skw181", "skw179", "skw078", "skw013", "skw189", "skw190", "skw191", "skw077", "skw192", "skw020", "skw015", "skw094", "skw014", "skw176", "skw177", "skw142", "skw129", "skw184", "skw130", "skw152", "skw170", "skw155", "skw153", "skw178", "skw193", "skw172"],
    },
  },
  {
    id: "e46-amount-place",
    name: "한자 넓히기: 때와 양과 자리",
    intro:
      "上旬·翌朝로 때를, 二倍·大量·大幅로 양을, 街角·南口·東側로 자리를 말해요.",
    sortOrder: 780,
    match: {
      vocabWords: ["秒速", "上旬", "翌朝", "近頃", "永久", "二倍", "数億", "大量", "大幅", "四捨五入", "簡潔", "光栄", "町中", "街角", "周囲", "東側", "南口", "その他"],
      sentenceIds: ["skw229", "skw050", "skw149", "skw053", "skw074", "skw200", "skw216", "skw136", "skw071", "skw167", "skw093", "skw145", "skw005", "skw133", "skw180", "skw107", "skw063", "skw109"],
    },
  },
  // 빠져 있던 일상 단어
  {
    id: "e47-first-words",
    name: "날마다 쓰는 기본 말",
    intro:
      "はい·いいえ·うん·ううん, 색 이름, もうすぐ·この前처럼 하루에도 몇 번씩 나오는 말. 大きな·小さな는 명사 앞에만 와요.",
    sortOrder: 790,
    match: {
      vocabWords: ["十", "赤", "青", "白", "黒", "黄色", "大きな", "小さな", "早く", "もうすぐ", "この前", "はい", "いいえ", "うん", "ううん", "あなた", "この方", "字", "ない", "彼ら", "お客さん", "ご主人", "ご存じ", "うそ", "たばこ", "地下", "郵便番号", "おやつ", "お正月", "お年玉", "バレンタイン", "ハロウィン", "ゴールデンウィーク"],
      sentenceIds: ["sday001", "sday002", "sday003", "sday004", "sday005", "sday006", "sday007", "sday008", "sday009", "sday010", "sday011", "sday012", "sday013", "sday014", "sday015", "sday016", "sday017", "sday018", "sday019", "sday020", "sday021", "sday022", "sday023", "sday024", "sday025", "sday026", "sday027", "sday028", "sday029", "sday030", "sday031", "sday032", "sday033", "sday120"],
    },
  },
  {
    id: "e48-menu",
    name: "일본 식당 메뉴",
    intro:
      "そば·天ぷら·お好み焼き처럼 메뉴판에서 만나는 음식 이름과, お会計·おすすめ·ラストオーダー처럼 가게에서 오가는 말.",
    sortOrder: 800,
    match: {
      vocabWords: ["そば", "刺身", "天ぷら", "とんかつ", "焼き肉", "ハンバーグ", "たこ焼き", "お好み焼き", "焼きそば", "すき焼き", "しゃぶしゃぶ", "おでん", "丼", "ギョーザ", "えび", "かに", "たこ", "まぐろ", "のり", "わさび", "ごま", "もやし", "とうもろこし", "大根", "ほうれん草", "すいか", "メロン", "キムチ", "アイスクリーム", "クッキー", "プリン", "生ビール", "ケチャップ", "マヨネーズ", "おしぼり", "お会計", "おすすめ", "日替わり", "ラストオーダー", "個室", "禁煙席"],
      sentenceIds: ["sday034", "sday035", "sday036", "sday037", "sday038", "sday039", "sday040", "sday041", "sday042", "sday043", "sday044", "sday045", "sday046", "sday047", "sday048", "sday049", "sday050", "sday051", "sday052", "sday053", "sday054", "sday055", "sday056", "sday057", "sday058", "sday059", "sday060", "sday061", "sday062", "sday063", "sday064", "sday065", "sday066", "sday067", "sday068", "sday069", "sday070", "sday071", "sday072", "sday073", "sday074"],
    },
  },
  {
    id: "e49-friends-talk",
    name: "친구끼리 쓰는 말",
    intro:
      "やばい·しんどい·推し처럼 친구 사이에서 쓰는 말과 사람 사이의 관계를 말하는 단어. うざい·びびる는 편한 사이에서만 쓰세요.",
    sortOrder: 810,
    match: {
      vocabWords: ["やばい", "しんどい", "うざい", "ださい", "痛い目にあう", "びびる", "ググる", "推し", "オタク", "自撮り", "配信", "スタンプ", "親友", "幼なじみ", "同い年", "片思い", "両思い", "元カレ", "合コン", "女子会", "二次会", "子育て", "反抗期", "給料日", "食費", "ガス代", "ローン", "大人買い"],
      sentenceIds: ["sday075", "sday076", "sday077", "sday078", "sday079", "sday080", "sday081", "sday082", "sday083", "sday084", "sday085", "sday086", "sday087", "sday088", "sday089", "sday090", "sday091", "sday092", "sday093", "sday094", "sday095", "sday096", "sday097", "sday098", "sday099", "sday100", "sday101", "sday102"],
    },
  },
  {
    id: "e50-town-body",
    name: "동네와 몸",
    intro:
      "가게 이름에는 花屋·肉屋처럼 屋가 붙어요. ごみを出す·洗濯物を干す 같은 집안일과 몸 상태를 말하는 단어도 함께 익혀요.",
    sortOrder: 820,
    match: {
      vocabWords: ["花屋", "パン屋", "魚屋", "肉屋", "ドラッグストア", "待合室", "精算", "まつげ", "へそ", "かかと", "筋肉痛", "インフルエンザ", "かゆみ", "浴衣", "洗濯物を干す", "ごみを出す"],
      sentenceIds: ["sday103", "sday104", "sday105", "sday106", "sday107", "sday108", "sday109", "sday111", "sday112", "sday113", "sday114", "sday115", "sday116", "sday117", "sday118", "sday119"],
    },
  },
  {
    id: "e51-quick-replies",
    name: "친구 말에 바로 받아치기",
    intro:
      "まじで？·それな·そうかもね처럼 듣자마자 나오는 짧은 말. 모두 친한 사이의 반말이에요.",
    sortOrder: 830,
    match: {
      expressionIds: ["cc01", "cc02", "cc03", "cc04", "cc05", "cc06", "cc07", "cc08", "cc09", "cc10", "cc11", "cc12", "cc13", "cc14", "cc15", "cc16", "cc17", "cc18", "cc19", "cc20", "cc21"],
    },
  },
  {
    id: "e52-day-with-friends",
    name: "친구와 보내는 하루",
    intro:
      "割り勘にしよう·もう一回やろう·既読スルー처럼 같이 놀고 연락하며 쓰는 말. 끝의 세 개는 동료에게 쓰는 존댓말이에요.",
    sortOrder: 840,
    match: {
      expressionIds: ["cc22", "cc23", "cc24", "cc25", "cc26", "cc27", "cc28", "cc29", "cc30", "cc31", "cc32", "cc33", "cc34", "cc35", "cc36", "cc37", "cc38", "cc39", "cc40", "cc41", "cc42", "cc43", "cc44", "cc45", "cc46", "cc47"],
    },
  },
  {
    id: "e53-feel-act",
    name: "표정과 몸짓을 말하는 동사",
    intro:
      "うつむく·にらむ·つぶやく처럼 사람의 표정과 몸짓을 그리는 동사. 소설이나 드라마에서 자주 만나요.",
    sortOrder: 850,
    match: {
      vocabWords: ["あきれる", "いじる", "うつむく", "かじる", "ごまかす", "しみる", "すする", "すねる", "すれ違う", "座り込む", "せかす", "そらす", "ちぎる", "つねる", "つぶやく", "つまむ", "どく", "どける", "とぼける", "なつく", "にらむ", "ねだる", "のぞく", "はかどる", "はしゃぐ", "はみ出す", "へこむ", "またぐ", "まねる", "もたれる", "もてる", "もめる"],
      sentenceIds: ["sdly001", "sdly002", "sdly003", "sdly004", "sdly005", "sdly006", "sdly007", "sdly008", "sdly009", "sdly010", "sdly011", "sdly012", "sdly013", "sdly014", "sdly015", "sdly016", "sdly017", "sdly018", "sdly019", "sdly020", "sdly021", "sdly022", "sdly023", "sdly024", "sdly025", "sdly026", "sdly027", "sdly028", "sdly029", "sdly030", "sdly031", "sdly032"],
    },
  },
  {
    id: "e54-house-tasks",
    name: "집안일과 생활 물건",
    intro:
      "フライパン·まな板·ほうき 같은 물건과, 裏返す·仕上げる처럼 손을 움직이는 동사를 함께 익혀요.",
    sortOrder: 860,
    match: {
      vocabWords: ["割り込む", "引っかかる", "取り戻す", "組み合わせる", "見慣れる", "持ち込む", "立ち寄る", "仕上げる", "片付く", "引き止める", "差し出す", "裏返す", "仲直りする", "胃がもたれる", "やり取り", "換気", "洗い物", "物置", "フライパン", "やかん", "まな板", "ラップ", "スポンジ", "ほうき", "乾電池", "懐中電灯", "ゴキブリ", "化粧品", "口紅", "香水", "日焼け止め", "ベビーカー", "つえ"],
      sentenceIds: ["sdly033", "sdly034", "sdly035", "sdly036", "sdly037", "sdly038", "sdly039", "sdly040", "sdly041", "sdly042", "sdly043", "sdly044", "sdly045", "sdly046", "sdly047", "sdly048", "sdly049", "sdly050", "sdly051", "sdly052", "sdly053", "sdly054", "sdly055", "sdly056", "sdly057", "sdly058", "sdly059", "sdly060", "sdly061", "sdly062", "sdly063", "sdly064", "sdly065"],
    },
  },
  {
    id: "e55-play-festivals",
    name: "놀이와 명절",
    intro:
      "じゃんけん·しりとり 같은 놀이부터 節分·七夕·大みそか까지. 일본의 한 해에 무엇을 하는지도 보여요.",
    sortOrder: 870,
    match: {
      vocabWords: ["じゃんけん", "しりとり", "なぞなぞ", "かくれんぼ", "トランプ", "ブランコ", "滑り台", "折り紙", "縄跳び", "くじ引き", "屋台", "盆踊り", "おみくじ", "お守り", "鳥居", "お参り", "節分", "七夕", "ひな祭り", "母の日", "父の日", "成人式", "大みそか", "おせち"],
      sentenceIds: ["sdly066", "sdly067", "sdly068", "sdly069", "sdly070", "sdly071", "sdly072", "sdly073", "sdly074", "sdly075", "sdly076", "sdly077", "sdly078", "sdly079", "sdly080", "sdly081", "sdly082", "sdly083", "sdly084", "sdly085", "sdly086", "sdly087", "sdly088", "sdly089"],
    },
  },
  {
    id: "e56-campus-words",
    name: "학교생활에서 쓰는 말",
    intro:
      "進路·休講·卒論처럼 학교에서 쓰는 말과, 音読み·訓読み·部首처럼 한자를 배울 때 쓰는 말.",
    sortOrder: 880,
    match: {
      vocabWords: ["進学", "進路", "専門学校", "大学院", "教授", "家庭教師", "学園祭", "修学旅行", "合宿", "休講", "前期", "後期", "留年", "卒論", "カンニング", "音読み", "訓読み", "部首", "送り仮名", "宿題を出す"],
      sentenceIds: ["sdly090", "sdly091", "sdly092", "sdly093", "sdly094", "sdly095", "sdly096", "sdly097", "sdly098", "sdly099", "sdly100", "sdly101", "sdly102", "sdly103", "sdly104", "sdly105", "sdly106", "sdly107", "sdly108", "sdly109"],
    },
  },
  {
    id: "e57-proverbs",
    name: "속담",
    intro:
      "猿も木から落ちる(원숭이도 나무에서 떨어진다)처럼 한국 속담과 짝이 맞는 것이 많아요. 비슷한 것끼리 연결하면 금방 외워져요.",
    sortOrder: 890,
    match: {
      vocabWords: ["猿も木から落ちる", "花より団子", "石の上にも三年", "七転び八起き", "急がば回れ", "ちりも積もれば山となる", "百聞は一見にしかず", "猫に小判", "馬の耳に念仏", "棚からぼたもち", "二度あることは三度ある", "三日坊主", "井の中のかわず", "出るくいは打たれる", "早起きは三文の徳", "時は金なり", "笑う門には福来たる", "失敗は成功のもと", "住めば都", "口は災いのもと", "うわさをすれば影", "隣の芝生は青い", "郷に入っては郷に従え", "類は友を呼ぶ", "善は急げ", "後悔先に立たず", "灯台下暗し", "雨降って地固まる", "知らぬが仏", "千里の道も一歩から", "泣きっ面に蜂", "朝飯前"],
      sentenceIds: ["scul001", "scul002", "scul003", "scul004", "scul005", "scul006", "scul007", "scul008", "scul009", "scul010", "scul011", "scul012", "scul013", "scul014", "scul015", "scul016", "scul017", "scul018", "scul019", "scul020", "scul021", "scul022", "scul023", "scul024", "scul025", "scul026", "scul027", "scul028", "scul029", "scul030", "scul031", "scul032"],
    },
  },
  {
    id: "e58-four-kanji",
    name: "사자성어",
    intro:
      "一石二鳥·自業自得처럼 한국어와 같은 것이 많고, 一期一会·四苦八苦처럼 일본어에서 자주 쓰는 것도 있어요.",
    sortOrder: 900,
    match: {
      vocabWords: ["一石二鳥", "十人十色", "一期一会", "自業自得", "半信半疑", "以心伝心", "臨機応変", "試行錯誤", "四苦八苦", "一喜一憂", "意気投合", "優柔不断", "自由自在", "日進月歩", "右往左往", "前代未聞", "十中八九", "一長一短", "適材適所", "喜怒哀楽", "心機一転", "無我夢中", "自給自足", "単刀直入", "暴飲暴食", "老若男女", "衣食住", "春夏秋冬", "完全無欠"],
      sentenceIds: ["scul033", "scul034", "scul035", "scul036", "scul037", "scul038", "scul039", "scul040", "scul041", "scul042", "scul043", "scul044", "scul045", "scul046", "scul047", "scul048", "scul049", "scul050", "scul051", "scul052", "scul053", "scul054", "scul055", "scul056", "scul057", "scul058", "scul059", "scul060", "scul061"],
    },
  },
  {
    id: "e59-mimetic-touch",
    name: "의태어: 몸·날씨·맛",
    intro:
      "さくさく(바삭바삭), じめじめ(눅눅)처럼 몸으로 느끼는 말. 음식 이야기와 날씨 이야기에 꼭 나와요.",
    sortOrder: 910,
    match: {
      vocabWords: ["へとへと", "ぐったり", "くらくら", "がんがん", "ひりひり", "むかむか", "ぽかぽか", "じめじめ", "ひんやり", "しとしと", "ぽつぽつ", "びしょびしょ", "つるつる", "ざらざら", "べたべた", "ねばねば", "ふかふか", "さくさく", "ぱりぱり", "もちもち", "しっとり", "とろとろ", "あつあつ", "ごくごく", "もぐもぐ", "ぺろり"],
      sentenceIds: ["scul062", "scul063", "scul064", "scul065", "scul066", "scul067", "scul068", "scul069", "scul070", "scul071", "scul072", "scul073", "scul074", "scul075", "scul076", "scul077", "scul078", "scul079", "scul080", "scul081", "scul082", "scul083", "scul084", "scul085", "scul086", "scul087"],
    },
  },
  {
    id: "e60-mimetic-act",
    name: "의태어: 사람의 모습",
    intro:
      "てきぱき(척척), しょんぼり(풀이 죽음)처럼 사람의 움직임과 기분을 그리는 말이에요.",
    sortOrder: 920,
    match: {
      vocabWords: ["のろのろ", "てきぱき", "だらだら", "きょろきょろ", "にやにや", "くすくす", "げらげら", "しくしく", "もやもや", "うきうき", "しょんぼり", "すやすや", "ぐうぐう", "すらすら", "ひそひそ", "がやがや", "わいわい", "ぶかぶか", "ぼろぼろ", "ぐちゃぐちゃ", "ぎゅうぎゅう", "こつこつ", "ちらっと", "はっと", "どっと"],
      sentenceIds: ["scul088", "scul089", "scul090", "scul091", "scul092", "scul093", "scul094", "scul095", "scul096", "scul097", "scul098", "scul099", "scul100", "scul101", "scul102", "scul103", "scul104", "scul105", "scul106", "scul107", "scul108", "scul109", "scul110", "scul111", "scul112"],
    },
  },
  {
    id: "e61-hobby-culture",
    name: "덕질·경기·일본 문화",
    intro:
      "推し活·ネタバレ·決勝 같은 취미 이야기와, こたつ·駅弁·茶道 같은 일본 문화에서 만나는 말.",
    sortOrder: 930,
    match: {
      vocabWords: ["推し活", "聖地巡礼", "ネタバレ", "最終回", "主人公", "声優", "漫画家", "連載", "新刊", "新曲", "グッズ", "アンコール", "前売り券", "当日券", "整理券", "開演", "観戦", "逆転", "決勝", "延長戦", "得点", "課金", "攻略", "対戦", "動画配信", "回転寿司", "こたつ", "座布団", "花火大会", "忘年会", "新年会", "駅弁", "コインロッカー", "免税", "書道", "茶道", "俳句", "漫才"],
      sentenceIds: ["scul113", "scul114", "scul115", "scul116", "scul117", "scul118", "scul119", "scul120", "scul121", "scul122", "scul123", "scul124", "scul125", "scul126", "scul127", "scul128", "scul129", "scul130", "scul131", "scul132", "scul133", "scul134", "scul135", "scul136", "scul137", "scul138", "scul139", "scul140", "scul141", "scul142", "scul143", "scul144", "scul145", "scul146", "scul147", "scul148", "scul149", "scul150"],
    },
  },
  {
    id: "e62-out-and-about",
    name: "공항·미용실·부동산에서",
    intro:
      "공항에서 자리를 부탁하고, 미용실에서 원하는 머리를 말하고, 집주인에게 고장을 알리는 말. 그대로 통째로 외워 쓰세요.",
    sortOrder: 940,
    match: {
      expressionIds: ["ns01", "ns02", "ns03", "ns04", "ns05", "ns06", "ns07", "ns08", "ns09", "ns10", "ns11", "ns12", "ns13", "ns14", "ns15", "ns16", "ns17", "ns18", "ns19", "ns20", "ns21", "ns22", "ns23", "ns24", "ns25", "ns26"],
    },
  },
  {
    id: "e63-work-play-heart",
    name: "일터·취미·마음",
    intro:
      "아르바이트 첫인사부터 콘서트와 게임, 고백과 화해까지. 사람 사이에서 쓰는 말이에요.",
    sortOrder: 950,
    match: {
      expressionIds: ["ns27", "ns28", "ns29", "ns30", "ns31", "ns32", "ns33", "ns34", "ns35", "ns36", "ns37", "ns38", "ns39", "ns40", "ns41", "ns42", "ns43", "ns44", "ns45", "ns46", "ns47", "ns48", "ns49", "ns50", "ns51", "ns52", "ns53"],
    },
  },
];
