-- 콘텐츠 검토 반영 (2026-12-09). 오답 선지가 문맥상 정답으로도 자연스러운 문제
-- (私は肉＿食べません의 は, 海で＿의 寝る 등)를 문맥에 맞지 않는 같은 품사로 바꾸고,
-- 문장 오류(運んでてもらえますか → 運んでもらえますか)와 어색한 해석을 고친다.
-- 데이터 전용: id는 그대로 (learning_states FK 유지).

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'で', 'に')
  WHERE id = 'p002';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('が', 'に', 'へ')
  WHERE id = 'p003';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'に', 'が')
  WHERE id = 'p013';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'や', 'の')
  WHERE id = 'p020';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('を', 'に', 'が')
  WHERE id = 'p028';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('一人', '一匹', '一階')
  WHERE id = 'sn15';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('おっしゃいます', '召し上がります', '申します')
  WHERE id = 's238';

UPDATE sentence_cards
  SET blank = '出して',
      blank_ruby = '{出|だ}して',
      translation = '구청에서 주민등록등본을 발급받았어요.'
  WHERE id = 's263';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('咲く', '閉める', '貸す')
  WHERE id = 's39';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('似る', '咲く', '知る')
  WHERE id = 's42';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('寒い', '暑い', '忙しい')
  WHERE id = 's49';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('番号', '銀行', '階段')
  WHERE id = 's66';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('新しい', '古い', '安い')
  WHERE id = 's69';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('理由', '意見', '生活')
  WHERE id = 's83';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('切符', '果物', '鍵')
  WHERE id = 's84';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('理由', '番号', '午前')
  WHERE id = 's85';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('雨', '空', '冬')
  WHERE id = 's91';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('公園', '銀行', '傘')
  WHERE id = 's92';

UPDATE sentence_cards
  SET sentence = 'この言葉の＿＿＿を知っていますか。',
      sentence_ruby = 'この{言葉|ことば}の＿＿＿を{知|し}っていますか。',
      translation = '이 말의 뜻을 알아요?'
  WHERE id = 's97';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('手紙', '理由', '番号')
  WHERE id = 's102';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('留学', '電話', '番号')
  WHERE id = 's103';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('泳ぐ', '寝る', '降る')
  WHERE id = 's128';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('速い', '青い', '丸い')
  WHERE id = 's142';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('払う', '決める', '貸す')
  WHERE id = 's144';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('電話', '手紙', '宿題')
  WHERE id = 's147';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('払う', '閉める', '習う')
  WHERE id = 's159';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('傘', '花', '色')
  WHERE id = 's164';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('忙しい', '古い', '難しい')
  WHERE id = 's180';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運転', '卒業', '散歩')
  WHERE id = 's304';

UPDATE sentence_cards
  SET translation = '선생님이 소개장을 써 주셨다.'
  WHERE id = 's307';

UPDATE sentence_cards
  SET sentence = 'この荷物を二階まで＿＿＿もらえますか。',
      sentence_ruby = 'この{荷物|にもつ}を{二階|にかい}まで＿＿＿もらえますか。'
  WHERE id = 's309';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('親切な', '新鮮な', '静かな')
  WHERE id = 's315';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗えない', '運べない', '泳げない')
  WHERE id = 's358';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('電池', '辞書', '財布')
  WHERE id = 's370';
