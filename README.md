# jikari

한국어 화자를 위한 조용한 일본어 학습 웹앱 (개인 사용). 일상/회화 일본어를 한자·단어·문장·조사·활용·형용사·문법·일상표현 8개 과목으로 공부하고, Leitner 방식 간격 반복(SRS)과 실력 기반 난이도 조절로 출제합니다.

디자인 규칙은 [`DESIGN.md`](./DESIGN.md), 프로젝트 컨벤션은 [`CLAUDE.md`](./CLAUDE.md), 남은 할 일은 [`TODOS.md`](./TODOS.md)에 있습니다.

## 라우트

- `/` 홈 (오늘의 한마디, 일일 목표 진행선, 복습 CTA → `/review`)
- `/review` 복습 — 기한 도래한 8개 과목 카드를 섞어서 한 세션으로 (한 번에 일일 목표 수까지)
- `/mix` 종합 퀴즈 — 8개 과목을 섞은 한 판 (약한 카드 우선)
- `/build` 문장 만들기 — 조립(조각을 골라 문장을 만들기, 조사 분리 옵션) · 작문(한국어 뜻을 보고 일본어를 직접 쓰기, 한자/가나 표기 모두 인정)
- `/listening` 듣기 — 탭: 단어(발음 듣고 뜻 고르기, SRS 영향 없음) · 문장(천천히 재생) · 받아쓰기(가나로 적기) · 말하기(소리 내어 말하기)
- `/search` 검색 — 한자·단어·문장·표현·문법 통합 조회 (히라가나 입력 포함). 활용형(行った・食べなかった・静かじゃない)으로 쳐도 원형 단어가 나옵니다
- `/progress` 진행, `/settings` 설정 (일일 목표, 백업/복원, 초기화)
- 과목: `/kanji` `/vocab` `/sentence` `/expressions` `/grammar` `/particle` `/conjugation` `/adjective` `/chapters`

## 주요 기능

- **발음(TTS):** 정답을 공개한 뒤와 학습 카드에서 ja-JP 발음 버튼. Web Speech API라 기기에 일본어 음성이 있어야 합니다.
- **세션 요약:** 퀴즈 한 판이 끝나면 정답률·최장 연속·틀린 항목을 보여주고, 틀린 것만 다시 풀 수 있습니다.
- **공부 카드:** 한자·단어·문장·표현은 하단의 `다시 학습 / 알고있음 (N일 후 복습)`으로 복습 일정에 기록합니다(되돌리기 가능). `다시 학습`한 카드는 3장 뒤에 한 번 더 나옵니다. 눈 아이콘으로 뜻·읽기를 가리고 탭해서 확인합니다. 데스크톱은 `1`/`2`와 `←`/`→`.
- **판 안 재학습:** 퀴즈에서 틀린 문제는 같은 판에서 3문제 뒤에 한 번 더 나옵니다(설정에서 끌 수 있음). 그 답은 정답률·복습 일정에 넣지 않습니다.
- **오답 설명:** 틀린 선지를 고르면 그 선지가 실제로 무엇인지 한 줄로 보여 줍니다. 혼동 기록은 기기에 남아 다음 선지와 오답 노트에 쓰입니다.
- **한자 구성:** 공부·정답 면에 부품(語 = 言 + 吾)과 같은 부품을 쓰는 한자를 보여 주고, 익숙한 한자는 `읽기 → 한자`, `부품 → 한자` 문제로도 나옵니다. 검색도 부품으로 됩니다.
- **같은 소리:** 같은 소리 부품을 쓰고 음독도 같은 한자(晴 → せい 青·清·精)를 묶어 보여 주고, 익숙한 한자는 가끔 「府·付·符의 공통 음독은?」으로 나옵니다. 단어 공부 카드엔 같은 한자를 쓰는 다른 단어(店員 → 店長·喫茶店)가 붙습니다.
- **오답 설명:** 틀리게 고른 것이 무엇인지 알려 줍니다 — 다른 문형(「行ったことがあります → 〜たことがある」), 이 한자의 다른 읽기(「なま — 이 한자의 훈독이에요」), 숫자 듣기의 읽기와 소리. 복습·단원·혼합 퀴즈에도 같은 설명과 정답 면이 나옵니다.
- **획순:** 한자 공부 카드에 획수와 `보기`가 있어, 한 획씩 그려지는 획순(번호 포함)을 볼 수 있습니다. 그림을 누르면 다시 그립니다.
- **후리가나 줄이기:** 설정의 `아는 한자는 후리가나 숨기기`를 켜면 4단계 이상 익힌 한자의 음독·훈독(연탁·촉음 포함)으로 읽히는 말은 후리가나를 빼고, 今日·友達처럼 특별한 읽기와 모르는 한자는 남깁니다. 단어 자체를 배우는 카드에선 읽기를 그대로 둡니다.
- **활용 연습:** 활용·형용사 퀴즈는 위의 칩으로 한 형만 골라 연습할 수 있습니다(`?form=te`). 틀리면 입력한 것이 어떤 형인지(「て형이에요」)와 만드는 법(「む・ぶ・ぬ → んで」)을 보여 주고, 공부 표에도 형마다 만드는 법이 붙습니다. 단어 퀴즈에선 익숙한 동사·형용사(상자 3+)가 가끔 「慣れない → 원형은?」「高くなかった → 원형은?」으로 나옵니다. 힌트도 만드는 법을 먼저 보여 주고, 그다음에 글자를 엽니다. `/progress`의 WEAK FORMS는 최근 30일에 자주 틀린 형을 보여 주고 그 형 연습으로 바로 보냅니다.
- **필터·덱:** 단어는 품사(`?pos=`), 표현은 말투(`?register=`)로 좁힙니다. `?weak=1`은 약한 카드, `?new=1`은 아직 안 본 카드만.
- **답변 기록:** 답할 때마다 기기에 기록(최근 5000개, 백업 포함)이 쌓이고, `/progress`의 LAST 7 DAYS에 쓰입니다.
- **약한 카드 복습:** `/progress`에서 과목별 약한 카드 목록을 보고 `?weak=1` 덱으로 바로 풉니다.
- **일일 목표:** 설정에서 10/20/30/50/100장 중 고릅니다. 타이핑 시작 박스를 0으로 두면 타이핑 없이 항상 4지선다로 풉니다.
- **밀린 복습 정리:** 기한이 많이 밀리면 홈에 링크가 뜨고, 설정에서 밀린 카드를 7/14/30일에 나눠 다시 배치합니다. 한 번 되돌리기가 가능합니다.
- **백업/복원:** 설정의 백업/복원 다이얼로그. 복원 전에 마지막 백업 시점과 덮어쓸 내용을 보여주고 확인을 받습니다. 독립 실행(standalone) PWA에서는 공유 시트로 내보냅니다.
- **오프라인 지원:** 홈 화면에 설치하면 서비스 워커가 앱 셸과 진행 기록을 캐시해 연결이 없어도 열립니다. 오프라인 풀이는 기기에 대기시켰다가 연결되면 서버와 병합해 저장합니다. 자세한 내용은 [`docs/offline.md`](./docs/offline.md).
- **PWA 설치:** 웹 매니페스트와 아이콘이 있어 홈 화면에 추가할 수 있습니다.
- **저장 상태:** 진행 기록 저장이 실패하면 백오프로 자동 재시도하고, 화면 하단에 `저장 대기 중 / 오프라인 / 저장 실패`를 한 줄로 표시합니다.

## 실행

MySQL이 필요합니다. 학습 기록과 카드는 모두 DB에 저장됩니다.

```bash
bun install
cp .env.example .env.local      # DB 접속 정보 수정
bun run db:migrate              # 마이그레이션 적용 (DDL 먼저, 데이터 수정 A_* 나중)
bun dev                         # http://localhost:3000
```

`bun run build`는 프로덕션 빌드, `bun run verify`는 typecheck + lint + 테스트입니다.
스크립트가 쓰는 DB를 바꾸려면 `JIKARI_DB=remote`와 `.env.remote.local`을 씁니다(어느 DB를 쓰는지 실행 때 출력됩니다).

## 콘텐츠 넣기

시드는 `data/seeds/`(문법은 `data/`)에 JSON으로 있고, 아래 스크립트로 DB에 넣습니다. **이미 DB에 있는 id는 건너뛰므로** 여러 번 실행해도 안전하지만, 이미 들어간 카드의 내용은 바뀌지 않습니다. 시드 파일끼리 id가 겹치면 `import-all.ts`가 가져오기 전에 오류를 냅니다. 기존 카드를 고치려면 `lib/db/migrations/A_*.sql`에 데이터 수정을 추가합니다.

모든 시드를 한 번에 넣으려면 (한자 → 단어 → 문장·조사 → 표현 → 문법 → 단원 동기화 순):

```bash
bun run db:import                       # 로컬 DB
JIKARI_DB=remote bun run db:import      # 원격 DB
bun scripts/import-all.ts --dry-run     # 실행할 명령만 출력
```

파일 하나만 넣을 때는 각 스크립트를 직접 씁니다.

```bash
bun scripts/add-kanji.ts      data/seeds/kanji-n4-batch3.json
bun scripts/add-vocab.ts      data/seeds/vocab-daily-batch1.json
bun scripts/add-sentence.ts   data/seeds/sentences-daily-batch1.json
bun scripts/add-expression.ts data/seeds/expressions-batch2.json
bun scripts/add-grammar.ts    data/grammar-daily-batch1.json [--dry-run]
bun scripts/import-chapters.ts   # 챕터 ↔ 카드 매핑 (data/chapters.config.ts)
```

콘텐츠 규칙:

- **상용한자(常用漢字) 안에서만** 씁니다. 범위 밖 글자는 가나로 적습니다. 한자 카드의 읽기도 상용한자표의 읽기만 씁니다. 둘 다 `data/joyo.json`(常用漢字表, 2010)으로 테스트가 검사합니다.
- 한자가 있는 항목은 후리가나 마크업 `{漢字|かんじ}`을 함께 씁니다. 테스트가 마크업을 벗기면 원문과 같은지, 후리가나가 가나뿐인지 확인합니다.
- 문장 빈칸의 오답은 그 문맥에서 **성립하지 않는** 같은 품사 단어로 고르고, 몇 단어에 쏠리지 않게 합니다.
- 같은 id를 두 시드 파일에 넣지 않습니다. `data/seeds/`의 vocab 파일끼리도 id가 겹치면 안 됩니다(테스트가 막습니다). 먼저 import한 쪽만 남기 때문입니다.

## 데이터 출처

- `data/joyo.json`: 常用漢字表 (2010, 문화청)
- `data/kanji-parts.json`: 한자 구성요소. [KanjiVG](https://kanjivg.tagaini.net/) © Ulrich Apel, CC BY-SA 3.0 — 자세한 내용은 `data/kanji-parts.NOTICE.md`
- `data/kanji-strokes/`: 상용한자 획순. 같은 KanjiVG 데이터, CC BY-SA 3.0 — `data/kanji-strokes/NOTICE.md`

## 테스트

```bash
bun run test        # vitest 단위 테스트 (시드 데이터 검증 포함)
bun run e2e         # playwright 스모크 (개발 서버를 3333 포트로 띄움)
```

`bun test`는 bun 내장 러너라서 쓰지 마세요.

## 배포

`vX.Y.Z` 태그를 push하면 GitHub Actions(`.github/workflows/release-image.yml`)가 arm64 Docker 이미지를 빌드해 `registry.gitlab.com/riroan/riroan/jikari:<태그>`로 올립니다. 저장소 시크릿 `GITLAB_REGISTRY_USERNAME`, `GITLAB_REGISTRY_TOKEN`이 필요합니다. 이미지 푸시 뒤 `deploy` 잡이 `KUBECONFIG` 시크릿(base64)으로 `jikari` 네임스페이스의 `jikari-web` 디플로이먼트를 새 태그로 롤아웃하고 마이그레이션을 실행합니다(실패하면 `rollout undo`). 컨테이너는 `DB_*` 환경 변수를 받습니다.

- 이미지 이름은 워크플로 `IMAGE`(`registry.gitlab.com/riroan/riroan/jikari`)와 배포 매니페스트의 `image`가 같아야 합니다. 매니페스트는 이 저장소 밖에 있으니 직접 확인합니다.
- `git pull` 후에는 `bun run db:migrate`를 실행합니다. 최근 마이그레이션: `0013_daily_goal`(`app_settings.daily_goal`), `A_0012_kanji_joyo_readings`, `A_0013_content_audit_fixes`.
- 새 이미지를 롤아웃한 뒤에는 클러스터에서 마이그레이션을 한 번 실행합니다.

  ```bash
  kubectl exec -n jikari deploy/jikari-web -- bun scripts/migrate.ts
  ```

- 콘텐츠 import는 시드가 이미지에 없으므로 노트북에서 원격 DB로 실행합니다: `JIKARI_DB=remote bun run db:import` (마이그레이션 먼저).

서비스 워커는 프로덕션 빌드에서만 등록됩니다. 캐시가 꼬였으면 아무 URL에 `?nosw=1`을 붙여 여세요. 서비스 워커를 해제하고 캐시를 지운 뒤 꺼진 상태를 기억합니다. `?nosw=0`으로 다시 켭니다.
