-- 상용한자 2,136자 훈음을 읽으며 고친 것 (2026-12-26): 훈은 관형형으로, 易는 '쉬울 이' 먼저.
UPDATE kanji_cards SET korean_meaning = '마칠' WHERE id = '了';
UPDATE kanji_cards SET korean_meaning = '속일' WHERE id = '詐';
UPDATE kanji_cards SET korean_meaning = '속일' WHERE id = '欺';
UPDATE kanji_cards SET korean_meaning = '거만할' WHERE id = '慢';
UPDATE kanji_cards SET korean_meaning = '거칠' WHERE id = '荒';
UPDATE kanji_cards SET korean_meaning = '더할' WHERE id = '添';
UPDATE kanji_cards SET korean_meaning = '목마를' WHERE id = '渇';
UPDATE kanji_cards SET korean_sound = JSON_ARRAY('이', '역') WHERE id = '易';
