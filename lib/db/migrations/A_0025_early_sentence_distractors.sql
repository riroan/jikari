-- 예문 빈칸 오답 강화 (2026-12-10): 보기만 보고 지울 수 있던 오답을 모양이 닮은 말·같은 짝 동사·
-- 학습자가 자주 헷갈리는 말로 교체. 문맥상 정답은 하나로 유지.
-- 데이터 전용: id는 그대로 (learning_states 유지).


UPDATE sentence_cards
  SET distractors = JSON_ARRAY('乗せる', '降りる', '通う')
  WHERE id = 's31';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('見せる', '見える', '読む')
  WHERE id = 's45';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('分ける', '知る', '覚える')
  WHERE id = 's71';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('履く', '着く', '閉める')
  WHERE id = 's98';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('注文', '注射', '電話')
  WHERE id = 's124';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('試す', '借りる', '閉める')
  WHERE id = 's127';
