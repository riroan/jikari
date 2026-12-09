-- sentences-n4-batch4: 오답이 거의 다 傘/花/色이라 문장을 안 읽고도 고를 수 있었다.
-- 문맥에 맞지 않는 다양한 2자 명사로 교체. 데이터 전용: id는 그대로.

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('建物', '鉛筆', '封筒')
  WHERE id = 's162';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('屋根', '財布', '靴下')
  WHERE id = 's163';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('帽子', '封筒', '切符')
  WHERE id = 's164';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('眼鏡', '階段', '玄関')
  WHERE id = 's165';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('財布', '野菜', '番号')
  WHERE id = 's166';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('牛乳', '屋根', '切手')
  WHERE id = 's167';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('鉛筆', '台所', '靴下')
  WHERE id = 's168';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('時計', '眼鏡', '電話')
  WHERE id = 's169';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('屋根', '野菜', '封筒')
  WHERE id = 's170';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('財布', '台所', '電話')
  WHERE id = 's171';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('階段', '切手', '玄関')
  WHERE id = 's172';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('帽子', '時計', '番号')
  WHERE id = 's173';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('鉛筆', '天気', '靴下')
  WHERE id = 's174';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('牛乳', '階段', '玄関')
  WHERE id = 's175';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('帽子', '台所', '番号')
  WHERE id = 's176';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('建物', '野菜', '牛乳')
  WHERE id = 's177';
