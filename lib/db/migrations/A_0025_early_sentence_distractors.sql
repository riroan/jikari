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

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('食べる', '煮る', '焼く')
  WHERE id = 's183';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('描く', '聞く', '届く')
  WHERE id = 's184';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('飲む', '呼ぶ', '混む')
  WHERE id = 's185';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('開く', '閉まる', '慣れる')
  WHERE id = 's187';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('冷たい', '暑い', '暖かい')
  WHERE id = 's189';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運転', '運動', '勉強')
  WHERE id = 's195';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('約束', '運転', '散歩')
  WHERE id = 's198';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運動', '散歩', '勉強')
  WHERE id = 's199';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('帽子', '上着', '眼鏡')
  WHERE id = 's322';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('泳ぐ', '脱ぐ', '騒ぐ')
  WHERE id = 's325';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('着る', '届く', '置く')
  WHERE id = 's327';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('浅い', '短い', '薄い')
  WHERE id = 's330';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('拾う', '育てる', '建てる')
  WHERE id = 's334';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('雲', '空', '風')
  WHERE id = 's338';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('熱い', '厚い', '寒い')
  WHERE id = 's341';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('風', '雨', '線')
  WHERE id = 's348';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消えて', '閉めて', '貸して')
  WHERE id = 's354';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('涙', '血', '水')
  WHERE id = 'sl01';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('焼く', '煮る', '炊く')
  WHERE id = 'ss01';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('敷く', '漬ける', '縫う')
  WHERE id = 'ss03';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('雪', '霧', '虹')
  WHERE id = 'ss05';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('塗った', '泣いた', '乗った')
  WHERE id = 'ss07';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('拭いて', '聞いて', '置いて')
  WHERE id = 'ss08';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('塗る', '漬ける', '注ぐ')
  WHERE id = 'sf03';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降った', '登った', '払った')
  WHERE id = 'sf05';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('塗る', '焼く', '煮る')
  WHERE id = 'sf12';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('焦げて', '揺れて', '晴れて')
  WHERE id = 'sf13';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('楽しい', '懐かしい', '明るい')
  WHERE id = 'sg03';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('貴重', '重要', '有名')
  WHERE id = 'sg05';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('助かった', '勝った', '光った')
  WHERE id = 'sg06';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('試験', '授業', '招待')
  WHERE id = 'sg08';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('早退', '結婚', '留学')
  WHERE id = 'sg13';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('悩んだ', '頼んだ', '叫んだ')
  WHERE id = 'sg16';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('時刻表', '乗り場', '定期券')
  WHERE id = 'sx03';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('皮膚科', '歯医者', '宿題')
  WHERE id = 'sx10';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('耳鼻科', '歯医者', '引っ越し')
  WHERE id = 'sx11';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('耳鼻科', '歯医者', '快速')
  WHERE id = 'sx12';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('早退', '入院', '通勤')
  WHERE id = 'sx23';
