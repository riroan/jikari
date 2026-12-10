-- 문법 퀴즈 선지의 "티" 수정 (2026-12-09). 정답만 한자이거나(予定です vs つもりです…)
-- 정답만 글자 수가 튀면(守らなければならない vs 守りたい) 읽지 않고도 고를 수 있었다.
-- (pattern-you-to-omou는 아직 DB에 없는 batch7이라 시드 수정만으로 충분하다.)
-- 바꾸기 전 값이 그대로일 때만 바꾼다. id는 그대로 (learning_states 유지).

UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{飲|の}みたがっている', '{飲|の}まないでください', '{飲|の}みはじめている'))
  WHERE id = 'pattern-nakereba-naranai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = '{飲|の}みたがる';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{守|まも}らなくてもいい', '{守|まも}ろうとしている', '{守|まも}ってはいけない'))
  WHERE id = 'pattern-nakereba-naranai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].distractors[0]')) = '{守|まも}りたい';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('あるはずがない', 'あってはいけない', 'あったことがある'))
  WHERE id = 'pattern-kamoshirenai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].distractors[0]')) = 'あってみる';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors[0]', 'と{言|い}います')
  WHERE id = 'pattern-to-omou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[0]')) = 'ことです';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors[2]', '{場合|ばあい}です')
  WHERE id = 'pattern-yotei'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].distractors[2]')) = 'らしいです';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors[2]', '{場合|ばあい}だ')
  WHERE id = 'pattern-yotei'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].distractors[2]')) = 'そうだ';
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors[2]', '{場合|ばあい}です')
  WHERE id = 'pattern-yotei'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].distractors[2]')) = 'らしいです';

-- 표현: 願에 후리가나가 빠져 있었다
UPDATE expression_cards SET ruby = 'サインをお{願|ねが}いします。' WHERE id = 'e113';
