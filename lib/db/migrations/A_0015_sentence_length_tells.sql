-- 문장 빈칸 선지의 길이 "티" 수정 (2026-12-09). 정답만 글자 수가 튀면
-- (追いつく vs 売る·歌う·泳ぐ) 읽지 않고도 고를 수 있었다. 비슷한 길이의 같은 품사로.
-- 데이터 전용: id는 그대로 (learning_states FK 유지).

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('引っ越す', '生まれる', '間違える')
  WHERE id = 's247';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('掃除する', '洗濯する', '練習する')
  WHERE id = 's282';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('スーツケース', 'アルバイト', 'ランニング')
  WHERE id = 's550';
