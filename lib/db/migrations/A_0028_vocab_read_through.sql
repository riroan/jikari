-- 단어 5,000여 개를 읽으며 고친 뜻과 품사 (2026-12-26). id는 그대로.
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('음력설') WHERE id = '旧正月';              -- お正月(양력 설)와 구별
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('고구마나 감자') WHERE id = '芋';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('알아들음', '승낙') WHERE id = '承知';      -- 承知しました
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('정지') WHERE id = '停止';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('만나기로 하다') WHERE id = '待ち合わせる';  -- 会う와 구별
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('적당하다', '대충 하다'), adj_group = 'na_adj' WHERE id = '適当';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('쾌적하다'), adj_group = 'na_adj' WHERE id = '快適';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('가능하다'), adj_group = 'na_adj' WHERE id = '可能';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('반드시 ~인 것은 아님') WHERE id = '必ずしも';  -- 必ず와 구별
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('연기가 맵다') WHERE id = '煙い';            -- 辛い와 구별
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('영향을 미치다') WHERE id = '及ぼす';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('시간이나 돈을 들이다') WHERE id = '費やす';
UPDATE vocab_cards SET korean_meanings = JSON_ARRAY('대신 내 주다') WHERE id = '立て替える';
