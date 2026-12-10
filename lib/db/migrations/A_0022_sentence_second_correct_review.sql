-- 예문 퀴즈 원어민 검수 (2026-12-10): 오답 선지가 실제로도 자연스러운 정답이던 경우를
-- 분명히 틀린 꼴로 교체 (けが人に店長を呼ぶ 등).
-- 바꾸기 전 값이 그대로일 때만 바꾼다. id는 그대로 (learning_states 유지).


UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消防車', '泥棒', '家具')
  WHERE id = 's616';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('現金', '作品', '頭痛')
  WHERE id = 's706';
