-- 정답만 유독 길거나 짧아 문장을 안 읽고도 고를 수 있던 예문 4개 — 오답 길이를 맞춘다.
-- 데이터 전용: id는 그대로.

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('冷たい', '新しい', '黄色い')
  WHERE id = 's223';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('なさいます', 'くださいます', '召し上がります')
  WHERE id = 's239';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('いただいて', '伺って', '申し上げて')
  WHERE id = 's240';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('スーツケース', 'ハンバーガー', 'ショッピングモール')
  WHERE id = 's550';
