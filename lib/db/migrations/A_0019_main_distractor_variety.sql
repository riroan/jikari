-- 메인 예문 파일에서 같은 오답(手紙·電話·寝る·歌って 등)이 카드 30~45%에 반복돼
-- 문장을 안 읽고 소거할 수 있던 문제. 반복된 단어만 문맥에 맞지 않는 같은 품사로 교체.
-- 데이터 전용: id는 그대로.

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('肉', '教室', '机')
  WHERE id = 's82';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('空', '天気', '公園')
  WHERE id = 's86';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('野菜', '牛乳', '漢字')
  WHERE id = 's88';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('最後', '最近', '帽子')
  WHERE id = 's90';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('鍵', '理由', '番号')
  WHERE id = 's102';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('留学', '卵', '番号')
  WHERE id = 's103';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('番号', '宿題', '財布')
  WHERE id = 's104';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('車', '屋根', '電車')
  WHERE id = 's105';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('空', '帽子', '公園')
  WHERE id = 's107';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('約束', '意見', '答え')
  WHERE id = 's109';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('天気', '魚', '電話')
  WHERE id = 's110';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('時計', '約束', '階段')
  WHERE id = 's111';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('車', '手紙', '鉛筆')
  WHERE id = 's112';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('電話', '絵', '牛乳')
  WHERE id = 's114';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('手紙', '机', '自分')
  WHERE id = 's115';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('色', '自転車', '野菜')
  WHERE id = 's117';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('野菜', '色', '手紙')
  WHERE id = 's119';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('走る', '泣く', '歩く')
  WHERE id = 's154';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('終わる', '寝る', '売る')
  WHERE id = 's155';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('習う', '洗う', '閉める')
  WHERE id = 's156';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('起きる', '降る', '泳ぐ')
  WHERE id = 's157';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗う', '寝る', '読む')
  WHERE id = 's158';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('遊ぶ', '書く', '閉める')
  WHERE id = 's160';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗って', '泣いて', '履いて')
  WHERE id = 's255';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗って', '歌って', '走って')
  WHERE id = 's256';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('咲いて', '眠って', '笑って')
  WHERE id = 's258';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('泳いで', '飛んで', '笑って')
  WHERE id = 's263';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降って', '履いて', '泳いで')
  WHERE id = 's266';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('歌って', '遊んで', '泳いで')
  WHERE id = 's270';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗って', '飛んで', '履いて')
  WHERE id = 's272';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗って', '歌って', '咲いて')
  WHERE id = 's275';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降って', '笑って', '泳いで')
  WHERE id = 's281';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降って', '眠って', '笑って')
  WHERE id = 's283';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降る', '作る', '乗る')
  WHERE id = 's37';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('降る', '聞く', '話す')
  WHERE id = 's41';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('咲く', '寝る', '持つ')
  WHERE id = 's48';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('食べる', '動く', '咲く')
  WHERE id = 's52';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('仕事', '車', '階段')
  WHERE id = 's57';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('雲', '駅', '病院')
  WHERE id = 's73';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('鍵', '台所', '手紙')
  WHERE id = 's75';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('車', '公園', '帽子')
  WHERE id = 's78';
