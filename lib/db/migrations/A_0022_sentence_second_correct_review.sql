-- 예문 퀴즈 원어민 검수 (2026-12-10): 오답 선지가 실제로도 자연스러운 정답이던 경우를
-- 분명히 틀린 꼴로 교체 (けが人に店長を呼ぶ 등).
-- 숫자·자타동사 예문은 문맥만으로 답이 하나로 정해지도록 문장을 고침 (会議は→会議が, 金額·시각 근거 추가).
-- 데이터 전용: id는 그대로 (learning_states 유지).


UPDATE sentence_cards
  SET distractors = JSON_ARRAY('へ', 'を', 'で')
  WHERE id = 'p001';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('が', 'へ', 'で')
  WHERE id = 'p026';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'で', 'へ')
  WHERE id = 'p044';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'で', 'の')
  WHERE id = 'p054';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'で', 'の')
  WHERE id = 'p055';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('へ', 'に', 'で')
  WHERE id = 'p089';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消防車', '泥棒', '家具')
  WHERE id = 's616';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('現金', '作品', '頭痛')
  WHERE id = 's706';

UPDATE sentence_cards
  SET sentence_ruby = '{約束|やくそく}の{時間|じかん}をもう{十分|じゅっぷん}＿＿＿います。'
  WHERE id = 's486';

UPDATE sentence_cards
  SET sentence = '四百円のパンを二つ買って、全部で＿＿＿でした。',
      sentence_ruby = '{四百円|よんひゃくえん}のパンを{二|ふた}つ{買|か}って、{全部|ぜんぶ}で＿＿＿でした。',
      translation = '400엔짜리 빵을 두 개 사서 모두 800엔이었습니다.'
  WHERE id = 'sn21';

UPDATE sentence_cards
  SET sentence = '千円のシャツを三枚買うと、＿＿＿です。',
      sentence_ruby = '{千円|せんえん}のシャツを{三枚|さんまい}{買|か}うと、＿＿＿です。',
      translation = '천 엔짜리 셔츠를 세 장 사면 3000엔입니다.'
  WHERE id = 'sn22';

UPDATE sentence_cards
  SET sentence = '卵は一個六十円です。十個で＿＿＿です。',
      sentence_ruby = '{卵|たまご}は{一個|いっこ}{六十円|ろくじゅうえん}です。{十個|じゅっこ}で＿＿＿です。',
      translation = '달걀은 한 개에 60엔입니다. 열 개에 600엔입니다.'
  WHERE id = 'sn23';

UPDATE sentence_cards
  SET sentence = '三時半に家を出て、一時間歩きました。今、＿＿＿です。',
      sentence_ruby = '{三時半|さんじはん}に{家|いえ}を{出|で}て、{一時間|いちじかん}{歩|ある}きました。{今|いま}、＿＿＿です。',
      translation = '3시 반에 집을 나와서 한 시간 걸었습니다. 지금은 4시 반입니다.'
  WHERE id = 'sn24';

UPDATE sentence_cards
  SET sentence = '三月十九日の次の日は三月＿＿＿です。',
      sentence_ruby = '{三月|さんがつ}{十九日|じゅうくにち}の{次|つぎ}の{日|ひ}は{三月|さんがつ}＿＿＿です。',
      translation = '3월 19일 다음 날은 3월 20일입니다.'
  WHERE id = 'sn31';

UPDATE sentence_cards
  SET sentence = '会議が九時に＿＿＿。',
      sentence_ruby = '{会議|かいぎ}が{九時|くじ}に＿＿＿。',
      translation = '회의가 9시에 시작됩니다.'
  WHERE id = 'sv03';

UPDATE sentence_cards
  SET sentence = '多すぎて、料理を少し＿＿＿しまった。',
      sentence_ruby = '{多|おお}すぎて、{料理|りょうり}を{少|すこ}し＿＿＿しまった。',
      translation = '너무 많아서 요리를 조금 남겨 버렸다.'
  WHERE id = 'sv60';

-- e021(もうすぐ着くよ)과 상황 문구가 같아 정답이 둘이던 표현 카드.
UPDATE expression_cards
  SET situation_ko = '10분 뒤 도착한다고 알릴 때'
  WHERE id = 'en14';
