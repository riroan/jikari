/**
 * 헷갈리는 쌍 대조 — static contrast notes for near-equivalent grammar
 * patterns and particles. Keyed by grammar card id ("grammar") or by the
 * blanked particle ("particle"). Same shape of data as lib/particle-info.ts.
 *
 * Examples mark the contrasted part with [[ ]] (rendered by RubyText) and stay
 * inside 常用漢字. Pairs flagged REVIEW are the ones whose Korean wording or
 * nuance deserves a second look from a native/advanced reader.
 */

import { VOCAB_NUANCES } from "./vocab-nuance";

export type ConfusableKind = "grammar" | "particle" | "vocab";

export interface ConfusableSide {
  /** grammar card id, or the particle character */
  ref: string;
  /** Short heading shown on the row, e.g. "〜ために" */
  label: string;
  /** One-line Korean difference */
  diff: string;
  /** Tiny example, contrasted part in [[ ]] */
  jp: string;
  ko: string;
}

export interface ConfusablePair {
  kind: ConfusableKind;
  a: ConfusableSide;
  b: ConfusableSide;
}

const g = (a: ConfusableSide, b: ConfusableSide): ConfusablePair => ({ kind: "grammar", a, b });
const p = (a: ConfusableSide, b: ConfusableSide): ConfusablePair => ({ kind: "particle", a, b });

export const CONFUSABLES: ConfusablePair[] = [
  // ---- grammar patterns ----
  g(
    { ref: "pattern-tameni", label: "〜ために", diff: "스스로 하는 행동의 목적. 앞뒤 주어가 같고, 의지로 하는 동사가 옴.", jp: "日本へ行く[[ために]]、お金をためる。", ko: "일본에 가기 위해 돈을 모은다." },
    { ref: "pattern-youni", label: "〜ように", diff: "어떤 상태·결과가 되기를 바라는 목적. 가능형·부정형·무의지 동사가 옴.", jp: "わすれない[[ように]]、メモします。", ko: "잊지 않도록 메모해요." },
  ),
  // REVIEW: ば の 뒤 제약("명령·의지가 어색")은 완화해서 표현함
  g(
    { ref: "pattern-ba", label: "〜ば", diff: "일반적·필연적인 조건('〜하면 (으레) 〜다'). 뒤에 의지·명령은 어색해지기 쉬움.", jp: "春になれ[[ば]]、花がさきます。", ko: "봄이 되면 꽃이 펴요." },
    { ref: "pattern-tara", label: "〜たら", diff: "개인적인 가정, '〜한 뒤에'. 뒤에 부탁·의지·명령을 자유롭게 쓸 수 있음.", jp: "時間があっ[[たら]]、来てください。", ko: "시간이 있으면 와 주세요." },
  ),
  // REVIEW: なら = 상대 발언·상황을 받는 '그렇다면' 용법만 강조
  g(
    { ref: "pattern-tara", label: "〜たら", diff: "일이 일어난 뒤의 행동. '〜하면(〜하고 나서)'.", jp: "駅に着い[[たら]]、電話してください。", ko: "역에 도착하면 전화해 주세요." },
    { ref: "pattern-nara", label: "〜なら", diff: "상대의 말이나 상황을 받아 '그렇다면'. 조언·판단이 뒤따름.", jp: "駅へ行く[[なら]]、この道が近いですよ。", ko: "역에 갈 거면 이 길이 가까워요." },
  ),
  g(
    { ref: "pattern-mae-ni", label: "〜前に", diff: "동사 기본형에 붙음. 시제와 상관없이 항상 기본형.", jp: "ねる[[前に]]、歯をみがきます。", ko: "자기 전에 이를 닦아요." },
    { ref: "pattern-ato-de", label: "〜後で", diff: "동사 た형에 붙음. 앞 동작이 끝난 뒤.", jp: "食事をした[[後で]]、薬をのみます。", ko: "식사를 한 뒤에 약을 먹어요." },
  ),
  g(
    { ref: "pattern-aida-ni", label: "〜間に", diff: "계속되는 기간 '동안에' 어떤 일이 한 번 일어남.", jp: "子どもがねている[[間に]]、買い物をします。", ko: "아이가 자는 동안에 장을 봐요." },
    { ref: "pattern-nagara", label: "〜ながら", diff: "같은 사람이 두 동작을 동시에 함. 뒤가 주된 동작.", jp: "音楽をき[[ながら]]、歩きます。", ko: "음악을 들으면서 걸어요." },
  ),
  g(
    { ref: "pattern-nagara", label: "〜ながら", diff: "두 동작을 동시에 함. 한쪽은 곁들이는 동작.", jp: "テレビを見[[ながら]]、ごはんを食べる。", ko: "TV를 보면서 밥을 먹는다." },
    { ref: "pattern-te-iru", label: "〜ている", diff: "한 동작의 진행 중, 또는 결과가 이어지는 상태.", jp: "いま、ごはんを食べて[[いる]]。", ko: "지금 밥을 먹고 있다." },
  ),
  g(
    { ref: "pattern-tai", label: "〜たい", diff: "지금 느끼는 바람. '하고 싶다'(주로 말하는 사람 본인).", jp: "すしが食べ[[たい]]です。", ko: "초밥이 먹고 싶어요." },
    { ref: "pattern-tsumori", label: "〜つもり", diff: "이미 마음먹은 계획·의도. '할 작정'.", jp: "来月、国へ帰る[[つもり]]です。", ko: "다음 달에 고향에 돌아갈 생각이에요." },
  ),
  // REVIEW: 予定 설명(주변 일정·공적 계획에도 쓰임)
  g(
    { ref: "pattern-tsumori", label: "〜つもり", diff: "말하는 사람의 의향. 내가 그렇게 하려고 마음먹음.", jp: "あした、友だちに会う[[つもり]]です。", ko: "내일 친구를 만날 생각이에요." },
    { ref: "pattern-yotei", label: "〜予定", diff: "정해진 일정·계획. 남의 일정이나 공적인 일에도 씀.", jp: "会議は三時からの[[予定]]です。", ko: "회의는 3시부터 예정이에요." },
  ),
  // REVIEW: でしょう 설명(말하는 사람의 짐작·올려 말하면 확인)
  g(
    { ref: "pattern-to-omou", label: "〜と思う", diff: "'나는 〜라고 생각한다'. 내 의견임을 분명히 함.", jp: "あしたは雨だ[[と思います]]。", ko: "내일은 비가 올 거라고 생각해요." },
    { ref: "pattern-deshou", label: "〜でしょう", diff: "'〜일 거예요'. 말하는 사람 자신의 짐작. 끝을 올리면 '〜죠?' 하고 확인.", jp: "あしたは雨[[でしょう]]。", ko: "내일은 비가 오겠죠." },
  ),
  // REVIEW: らしい = 전언·들은 근거 추정
  g(
    { ref: "pattern-deshou", label: "〜でしょう", diff: "말하는 사람이 짐작함('아마 〜일 거다').", jp: "田中さんは来ない[[でしょう]]。", ko: "다나카 씨는 안 오겠죠." },
    { ref: "pattern-rashii", label: "〜らしい", diff: "듣거나 읽은 정보에 근거한 판단. '〜라고 한다, 〜인 모양이다'.", jp: "田中さんは来ない[[らしい]]です。", ko: "다나카 씨는 안 온대요." },
  ),
  g(
    { ref: "pattern-rashii", label: "〜らしい", diff: "들은 정보·평판이 근거. 직접 본 게 아님.", jp: "この店は人気がある[[らしい]]です。", ko: "이 가게는 인기가 있대요." },
    { ref: "pattern-sou-appearance", label: "〜そう", diff: "눈앞에서 본 모습으로 느낌. '〜해 보인다'.", jp: "このケーキ、おいし[[そう]]ですね。", ko: "이 케이크 맛있어 보이네요." },
  ),
  g(
    { ref: "pattern-mashou", label: "〜ましょう", diff: "함께 하자고 제안하는 권유. 끝을 내려 말함.", jp: "いっしょに行き[[ましょう]]。", ko: "같이 가요." },
    { ref: "pattern-mashou-ka", label: "〜ましょうか", diff: "'〜할까요?'. 상대의 의향을 물으며 제안·도움을 제의함.", jp: "手伝い[[ましょうか]]。", ko: "도와드릴까요?" },
  ),
  g(
    { ref: "pattern-koto-ni-shite-iru", label: "〜ことにしている", diff: "내가 스스로 정해서 지키는 습관.", jp: "{毎朝|まいあさ}{走|はし}る[[ことにしている]]。", ko: "매일 아침 달리기로 하고 있다." },
    { ref: "pattern-koto-ni-natte-iru", label: "〜ことになっている", diff: "규칙·약속으로 정해져 있음 (내가 정한 게 아님).", jp: "{会社|かいしゃ}では{毎朝|まいあさ}{会議|かいぎ}をする[[ことになっている]]。", ko: "회사에서는 매일 아침 회의를 하게 되어 있다." },
  ),
  g(
    { ref: "pattern-temo-ii", label: "〜てもいい", diff: "허가. '〜해도 된다'.", jp: "ここで写真をとっ[[てもいい]]です。", ko: "여기서 사진을 찍어도 돼요." },
    { ref: "pattern-tewa-ikenai", label: "〜てはいけない", diff: "금지. '〜하면 안 된다'.", jp: "ここでたばこをすっ[[てはいけません]]。", ko: "여기서 담배를 피우면 안 돼요." },
  ),
  g(
    { ref: "pattern-tewa-ikenai", label: "〜てはいけない", diff: "금지. 하는 것이 안 됨.", jp: "学校でねて[[はいけません]]。", ko: "학교에서 자면 안 돼요." },
    { ref: "pattern-nakereba-naranai", label: "〜なければならない", diff: "의무. 하지 않으면 안 됨, 곧 '해야 한다'.", jp: "薬をのまなけれ[[ばなりません]]。", ko: "약을 먹어야 해요." },
  ),
  g(
    { ref: "pattern-kara-reason", label: "〜から(이유)", diff: "문장 뒤에 붙어 '〜니까'. 이유를 말함.", jp: "あつい[[から]]、窓をあけます。", ko: "더우니까 창문을 열어요." },
    { ref: "pattern-kara-made", label: "〜から〜まで", diff: "명사 뒤에서 시작점. 끝나는 점이 まで.", jp: "九時[[から]]五時[[まで]]はたらく。", ko: "9시부터 5시까지 일한다." },
  ),
  g(
    { ref: "pattern-bakari", label: "〜たばかり", diff: "방금 막 끝남. 직후라는 느낌.", jp: "いま、起きた[[ばかり]]です。", ko: "지금 막 일어났어요." },
    { ref: "pattern-ato-de", label: "〜後で", diff: "순서만 말함. 앞 일이 끝난 뒤.", jp: "ふろに入った[[後で]]、ねます。", ko: "목욕한 뒤에 자요." },
  ),

  g(
    { ref: "pattern-nakute", label: "〜なくて", diff: "〜하지 않아서. 앞이 이유가 되어 뒤의 기분·결과가 됨.", jp: "{朝|あさ}ご{飯|はん}を{食|た}べ[[なくて]]、おなかがすいた。", ko: "아침을 안 먹어서 배고프다." },
    { ref: "pattern-naide-without", label: "〜ないで", diff: "〜하지 않고. 안 한 채로 다른 행동을 함.", jp: "{朝|あさ}ご{飯|はん}を{食|た}べ[[ないで]]{学校|がっこう}へ{行|い}った。", ko: "아침을 안 먹고 학교에 갔다." },
  ),
  g(
    { ref: "pattern-ta-tsumori", label: "〜たつもり", diff: "〜한 줄 알았다. 이미 했다고 믿었지만 사실은 다름.", jp: "{鍵|かぎ}をかけ[[たつもり]]だった。", ko: "문을 잠근 줄 알았다." },
    { ref: "pattern-tsumori", label: "〜つもり", diff: "〜할 생각. 앞으로 하려는 마음.", jp: "{明日|あした}{行|い}く[[つもり]]だ。", ko: "내일 갈 생각이다." },
  ),
  g(
    { ref: "pattern-temo-shou-ga-nai", label: "〜てもしょうがない", diff: "〜해도 소용없다. 해 봐야 달라지지 않음.", jp: "{泣|な}い[[てもしょうがない]]よ。", ko: "울어도 소용없어." },
    { ref: "pattern-te-shou-ga-nai", label: "〜てしょうがない", diff: "너무 〜하다. 참기 힘들 만큼 정도가 심함.", jp: "{眠|ねむ}く[[てしょうがない]]。", ko: "졸려 죽겠다." },
  ),
  g(
    { ref: "pattern-sou-ni-naru", label: "〜そうになる", diff: "〜할 뻔하다. 눈물·졸음처럼 몸의 반응에도 씀.", jp: "{泣|な}き[[そうになった]]。", ko: "울 뻔했다." },
    { ref: "pattern-tokoro-datta", label: "〜ところだった", diff: "하마터면 〜할 뻔했다. 결국 안 일어나 다행이라는 느낌.", jp: "{電車|でんしゃ}に{遅|おく}れる[[ところだった]]。", ko: "전철을 놓칠 뻔했다." },
  ),
  g(
    { ref: "pattern-you-ni-natte-iru", label: "〜ようになっている", diff: "기계나 구조가 그렇게 움직이게 만들어져 있음.", jp: "ドアは{自動|じどう}で{閉|し}まる[[ようになっている]]。", ko: "문은 자동으로 닫히게 되어 있다." },
    { ref: "pattern-koto-ni-natte-iru", label: "〜ことになっている", diff: "규칙·약속으로 사람이 정해 둔 것.", jp: "{九時|くじ}に{集|あつ}まる[[ことになっている]]。", ko: "9시에 모이기로 되어 있다." },
  ),
  g(
    { ref: "pattern-tochuu-de", label: "〜途中で", diff: "아직 덜 끝난 단계에서 다른 일이 생김. 이동에도 씀.", jp: "{帰|かえ}る[[{途中|とちゅう}で]]{雨|あめ}が{降|ふ}った。", ko: "돌아오는 도중에 비가 왔다." },
    { ref: "pattern-saichuu-ni", label: "〜最中に", diff: "한창 하고 있는 바로 그 순간에 끼어듦.", jp: "{会議|かいぎ}の[[{最中|さいちゅう}に]]{電話|でんわ}が{鳴|な}った。", ko: "한창 회의 중에 전화가 울렸다." },
  ),
  g(
    { ref: "pattern-wake-ga-nai", label: "〜わけがない", diff: "말하는 사람의 강한 부정. 이치로 따져 '그럴 리 없다'. 회화에선 「わけない」.", jp: "あの店が安い[[わけがない]]。", ko: "그 가게가 쌀 리가 없어." },
    { ref: "pattern-hazu-ga-nai", label: "〜はずがない", diff: "근거가 있어서 '그럴 리 없다'고 판단. 뜻은 거의 같고 조금 더 객관적.", jp: "鍵をかけたから、開いている[[はずがない]]。", ko: "열쇠를 잠갔으니 열려 있을 리가 없다." },
  ),
  g(
    { ref: "pattern-koto-wa-nai", label: "〜ことはない", diff: "'할 필요 없다'고 상대를 안심시키거나 말림. 말하는 사람의 판단이 강함.", jp: "心配する[[ことはない]]よ。", ko: "걱정할 필요 없어." },
    { ref: "pattern-nakutemo-ii", label: "〜なくてもいい", diff: "'안 해도 된다'는 허락. 담담하게 선택지를 줌.", jp: "明日は来[[なくてもいい]]です。", ko: "내일은 안 와도 됩니다." },
  ),
  g(
    { ref: "pattern-kuse-ni", label: "〜くせに", diff: "상대를 탓하는 불만. 비난이 강해서 윗사람에겐 쓰지 않음.", jp: "知っている[[くせに]]教えてくれない。", ko: "알면서 안 가르쳐 준다." },
    { ref: "pattern-noni", label: "〜のに", diff: "기대와 다른 결과에 대한 아쉬움·의외. 자기 일에도 씀.", jp: "勉強した[[のに]]、忘れてしまった。", ko: "공부했는데 잊어버렸다." },
  ),
  g(
    { ref: "pattern-sonkeigo-verbs", label: "いらっしゃる・召し上がる", diff: "존경어: 상대·윗사람의 행동을 높인다. 내 행동에 쓰면 자기를 높이는 셈.", jp: "先生は何時に[[いらっしゃいますか]]。", ko: "선생님은 몇 시에 오십니까?" },
    { ref: "pattern-kenjougo-verbs", label: "参る・申す", diff: "겸양어: 내 쪽 행동을 낮춰 상대를 높인다. 상대의 행동에는 쓰지 않음.", jp: "明日、三時に[[参ります]]。", ko: "내일 3시에 가겠습니다." },
  ),
  g(
    { ref: "pattern-o-ni-naru", label: "お〜になる", diff: "상대가 하는 행동 (존경). お待ちになる = 기다리시다.", jp: "部長はもうお帰り[[になりました]]。", ko: "부장님은 벌써 돌아가셨습니다." },
    { ref: "pattern-o-suru", label: "お〜する", diff: "내가 상대를 위해 하는 행동 (겸양). お待ちする = 기다려 드리다.", jp: "私がお持ち[[します]]。", ko: "제가 들어 드리겠습니다." },
  ),
  g(
    { ref: "pattern-sasete-itadaku", label: "〜させていただく", diff: "허락받아 하겠다는 겸손한 *선언*. 안내·인사에 많음.", jp: "本日は休ませて[[いただきます]]。", ko: "오늘은 쉬겠습니다." },
    { ref: "pattern-sasete-kudasai", label: "〜させてください", diff: "하게 해 달라는 *부탁*. 상대의 대답을 기다린다.", jp: "私にも手伝わせて[[ください]]。", ko: "저도 돕게 해 주세요." },
  ),
  g(
    { ref: "pattern-to-conditional", label: "〜と", diff: "앞의 일이 일어나면 *늘·자동으로* 뒤가 일어남. 뒤에 부탁·의지는 못 옴.", jp: "春になる[[と]]、花が咲く。", ko: "봄이 되면 꽃이 핀다." },
    { ref: "pattern-tara", label: "〜たら", diff: "한 번의 가정·'〜하고 나면'. 뒤에 부탁·의지도 자유롭게.", jp: "駅に着い[[たら]]、電話してください。", ko: "역에 도착하면 전화해 주세요." },
  ),
  g(
    { ref: "pattern-tokoro-datta", label: "〜ところだった", diff: "하마터면 〜할 뻔했다. 실제로는 일어나지 않음.", jp: "もう少しで遅れる[[ところだった]]。", ko: "하마터면 늦을 뻔했다." },
    { ref: "pattern-tokoro", label: "〜ところだ", diff: "막 〜하려는 참 (사전형)·〜하는 중 (ている)·막 〜했다 (た형).", jp: "今から出かける[[ところだ]]。", ko: "지금 막 나가려는 참이다." },
  ),
  g(
    { ref: "pattern-dasu", label: "〜出す", diff: "예고 없이 갑자기 시작됨. 비·울음·웃음처럼 저절로 터지는 일에 잘 쓴다.", jp: "急に雨が降り[[出した]]。", ko: "갑자기 비가 내리기 시작했다." },
    { ref: "pattern-hajimeru", label: "〜はじめる", diff: "시작 시점을 담담하게 말함. 계획한 일·습관에도 자연스럽다.", jp: "四月から日本語を習い[[はじめた]]。", ko: "4월부터 일본어를 배우기 시작했다." },
  ),
  g(
    { ref: "pattern-gimi", label: "〜気味", diff: "실제로 그런 기운이 조금 있음. 지금의 상태.", jp: "今日は風邪[[気味]]だ。", ko: "오늘은 감기 기운이 있다." },
    { ref: "pattern-gachi", label: "〜がち", diff: "자주 그렇게 되기 쉬운 경향. 주로 좋지 않은 버릇.", jp: "冬は風邪を引き[[がち]]だ。", ko: "겨울엔 감기에 걸리기 쉽다." },
  ),
  g(
    { ref: "pattern-koto-ga-aru-sometimes", label: "〜ることがある", diff: "사전형 + ことがある. 가끔 그럴 때가 있다 (빈도).", jp: "朝ごはんを食べない[[ことがある]]。", ko: "아침을 안 먹을 때가 있다." },
    { ref: "pattern-koto-ga-aru", label: "〜たことがある", diff: "た형 + ことがある. 해 본 적이 있다 (경험).", jp: "富士山に登った[[ことがある]]。", ko: "후지산에 올라간 적이 있다." },
  ),
  g(
    { ref: "pattern-tara-ii", label: "〜たらいい", diff: "방법·조언을 묻고 답하는 회화의 기본형. 「どうしたらいい？」", jp: "どう行っ[[たらいい]]ですか。", ko: "어떻게 가면 되나요?" },
    { ref: "pattern-ba-ii", label: "〜ばいい", diff: "뜻은 거의 같지만 '그것만 하면 된다'는 조건 쪽에 힘이 실린다.", jp: "ボタンを押せ[[ばいい]]です。", ko: "버튼만 누르면 돼요." },
  ),
  g(
    { ref: "pattern-node", label: "〜ので", diff: "이유를 객관적·정중하게. 부탁·사과·변명에 잘 어울린다. 명사·な형용사는 「なので」.", jp: "頭が痛い[[ので]]、早く帰ります。", ko: "머리가 아파서 일찍 돌아가겠습니다." },
    { ref: "pattern-kara-reason", label: "〜から", diff: "말하는 사람의 주관적인 이유. 친구 사이·명령·권유와 잘 어울린다.", jp: "危ない[[から]]、触らないで。", ko: "위험하니까 만지지 마." },
  ),
  g(
    { ref: "pattern-nai-hou-ga-ii", label: "〜ないほうがいい", diff: "ない형 + ほうがいい. 하지 않는 게 좋다.", jp: "無理をし[[ないほうがいい]]よ。", ko: "무리하지 않는 게 좋아." },
    { ref: "pattern-hou-ga-ii", label: "〜たほうがいい", diff: "た형 + ほうがいい. 하는 게 좋다. 사전형이 아니라 た형이 기본.", jp: "早く寝[[たほうがいい]]よ。", ko: "일찍 자는 게 좋아." },
  ),
  g(
    { ref: "pattern-noni-purpose", label: "〜のに (용도)", diff: "사전형 + のに + 便利だ·使う·要る. '〜하는 데'. 뒤에 쓰임·필요가 온다.", jp: "旅行に行く[[のに]]便利だ。", ko: "여행 가는 데 편리하다." },
    { ref: "pattern-noni", label: "〜のに (역접)", diff: "'〜인데도'. 기대와 다른 결과에 대한 불만·놀라움이 뒤에 온다.", jp: "約束した[[のに]]来なかった。", ko: "약속했는데 안 왔다." },
  ),
  g(
    { ref: "pattern-hodo-extent", label: "〜ほど", diff: "정도를 강조. 조금 더 문어적이고 세게 들린다.", jp: "涙が出る[[ほど]]笑った。", ko: "눈물이 날 만큼 웃었다." },
    { ref: "pattern-kurai-extent", label: "〜くらい", diff: "뜻은 거의 같고 회화에서 더 흔하다. 「これくらい」처럼 가벼운 정도에도.", jp: "泣きたい[[くらい]]疲れた。", ko: "울고 싶을 만큼 지쳤다." },
  ),
  // ---- particles (keyed by blanked particle) ----
  p(
    { ref: "は", label: "は", diff: "이미 화제가 된 것. '〜은/는', 다른 것과 대비.", jp: "田中さん[[は]]学生です。", ko: "다나카 씨는 학생이에요." },
    { ref: "が", label: "が", diff: "새로 알리는 주어, 의문사의 주어. '누가/무엇이'에 초점.", jp: "だれ[[が]]来ましたか。", ko: "누가 왔어요?" },
  ),
  p(
    { ref: "に", label: "に", diff: "있는 곳(ある·いる), 도착점, 시각.", jp: "公園[[に]]犬がいます。", ko: "공원에 개가 있어요." },
    { ref: "で", label: "で", diff: "동작이 일어나는 장소, 수단.", jp: "公園[[で]]あそびます。", ko: "공원에서 놀아요." },
  ),
  p(
    { ref: "を", label: "を", diff: "동작의 대상. 타동사의 목적어.", jp: "テレビ[[を]]見ます。", ko: "TV를 봐요." },
    { ref: "が", label: "が", diff: "好き·わかる·できる 같은 감정·능력의 대상.", jp: "ねこ[[が]]すきです。", ko: "고양이를 좋아해요." },
  ),
  // REVIEW: へ=방향 / に=도달점 구분은 현대어에서 겹침
  p(
    { ref: "へ", label: "へ", diff: "향하는 방향. '〜쪽으로'.", jp: "駅[[へ]]むかいます。", ko: "역 쪽으로 향해요." },
    { ref: "に", label: "に", diff: "도착하는 지점. 着く처럼 도달을 말할 때는 に.", jp: "駅[[に]]着きました。", ko: "역에 도착했어요." },
  ),
  p(
    { ref: "と", label: "と", diff: "나열한 것이 전부. 그것만.", jp: "りんご[[と]]みかんを買いました。", ko: "사과와 귤을 샀어요." },
    { ref: "や", label: "や", diff: "예를 든 것. 그 밖에도 있음('〜나 〜 같은 것').", jp: "りんご[[や]]みかんを買いました。", ko: "사과나 귤 같은 걸 샀어요." },
  ),
  p(
    { ref: "は", label: "は", diff: "화제를 제시하거나 다른 것과 대비.", jp: "わたし[[は]]行きます。", ko: "저는 가요." },
    { ref: "も", label: "も", diff: "앞과 같은 것을 더함. '〜도'.", jp: "田中さん[[も]]行きます。", ko: "다나카 씨도 가요." },
  ),
  p(
    { ref: "ね", label: "ね", diff: "상대와 공감·확인. '〜네요, 〜죠'.", jp: "いい天気です[[ね]]。", ko: "날씨 좋네요." },
    { ref: "よ", label: "よ", diff: "상대가 모르는 것을 알려 줌. '〜요, 〜거든요'.", jp: "あの店は安い[[よ]]。", ko: "저 가게 싸요." },
  ),
];

export interface ConfusableView {
  self: ConfusableSide;
  other: ConfusableSide;
}

/** First pair containing `ref`, oriented so the card's own side comes first. */
export function confusableFor(kind: ConfusableKind, ref: string): ConfusableView | null {
  for (const pair of kind === "vocab" ? VOCAB_NUANCES : CONFUSABLES) {
    if (pair.kind !== kind) continue;
    if (pair.a.ref === ref) return { self: pair.a, other: pair.b };
    if (pair.b.ref === ref) return { self: pair.b, other: pair.a };
  }
  return null;
}
