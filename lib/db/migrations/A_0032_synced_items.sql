-- 기기에만 있던 기록·설정(짧은 글 진도, 카드 위치, 메모, 오답 노트, 답변 기록, 화면 설정 …)을 항목 단위로 담는다 (lib/device-sync.ts).
-- value NULL = 지워진 항목. seq = 바뀔 때마다 커지는 번호 — 기기는 마지막으로 받은 seq 뒤만 받아 간다.
-- 이진 비교(utf8mb4_bin): か/が, 대소문자가 같은 항목으로 뭉치지 않게.

CREATE TABLE IF NOT EXISTS synced_items (
  store VARCHAR(32) NOT NULL,
  item VARCHAR(191) NOT NULL,
  value MEDIUMTEXT NULL,
  changed_at BIGINT NOT NULL,
  seq BIGINT NOT NULL,
  PRIMARY KEY (store, item),
  KEY synced_items_seq (seq)
) CHARACTER SET utf8mb4 COLLATE utf8mb4_bin;
