-- 메인 문법 퀴즈 검수 (2026-12-09): 오답 선지가 실제로도 자연스러운 정답인 경우를 교체.
-- (〜ので+의뢰, 〜たところ, AとBなど, 〜ないために, 〜によると〜ようだ, 駅へ着く 등)
-- 바꾸기 전 값이 그대로일 때만 바꾼다. id는 그대로 (learning_states 유지).

UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('してから', 'しながら', 'しないで'))
  WHERE id = 'pattern-ba'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].distractors[0]')) = 'したら';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('まま', 'ながら', 'まで'))
  WHERE id = 'pattern-bakari'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[0]')) = 'ところ';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('まま', 'はず', 'つもり'))
  WHERE id = 'pattern-bakari'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = 'ところ';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('のに', 'ながら', 'まで'))
  WHERE id = 'particle-kara-node'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[0]')) = 'ので';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('のに', 'ながら', 'まで'))
  WHERE id = 'particle-kara-node'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = 'から';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('を', 'に', 'で'), '$.quizzes[1].sentence', 'りんご＿＿＿みかんなどがあります。')
  WHERE id = 'particle-to-ya'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = 'と';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('が', 'に', 'で'), '$.quizzes[2].sentence', '{本|ほん}＿＿＿ノートなどを{持|も}ってくる。')
  WHERE id = 'particle-to-ya'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].distractors[0]')) = 'と';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ので', 'ながら', 'ても'))
  WHERE id = 'pattern-youni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[0]')) = 'ために';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('を', 'で', 'から'))
  WHERE id = 'particle-he-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[0]')) = 'へ';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('ので', 'のに', 'までに'))
  WHERE id = 'pattern-you-ni-suru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = 'ために';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ところです', 'つもりです', 'ばかりです'))
  WHERE id = 'pattern-sou-hearsay'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[0]')) = 'ようです';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.examples[1].jp', '{用事|ようじ}がありますから、{帰|かえ}ります', '$.examples[1].ko', '볼일이 있으니까 돌아가겠습니다')
  WHERE id = 'particle-kara-node'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.examples[1].jp')) = '{急|いそ}ぎますから、{帰|かえ}ります';
