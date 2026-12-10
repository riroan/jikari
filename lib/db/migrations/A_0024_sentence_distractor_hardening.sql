-- 예문 빈칸 오답 강화 (2026-12-10): 보기만 보고 지울 수 있던 오답을 모양이 닮은 말·같은 짝 동사·
-- 학습자가 자주 헷갈리는 말로 교체. 문맥상 정답은 하나로 유지.
-- 데이터 전용: id는 그대로 (learning_states 유지).


UPDATE sentence_cards
  SET distractors = JSON_ARRAY('出発', '運転', '通勤')
  WHERE id = 's932';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('拍手', '参加', '期待')
  WHERE id = 's933';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('性格', '種類', '割合')
  WHERE id = 's934';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('有名', '便利', '特別')
  WHERE id = 's935';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('修理', '計算', '延期')
  WHERE id = 's936';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('価格', '制服', '校長')
  WHERE id = 's937';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('手術', '芸術', '習慣')
  WHERE id = 's938';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('中止', '開始', '目的')
  WHERE id = 's939';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('注意', '誤解', '名刺')
  WHERE id = 's940';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('趣味', '効果', '人気')
  WHERE id = 's941';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('先週', '先月', '去年')
  WHERE id = 's943';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('松', '竹', '芽')
  WHERE id = 's944';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('尊敬', '心配', '招待')
  WHERE id = 's945';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('想像', '予約', '延期')
  WHERE id = 's946';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('予定', '予約', '性格')
  WHERE id = 's947';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('給料', '原因', '期限')
  WHERE id = 's948';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('授業', '卒業', '営業')
  WHERE id = 's949';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('価格', '資格', '規則')
  WHERE id = 's950';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('政府', '政党', '内閣')
  WHERE id = 's951';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('権利', '自由', '希望')
  WHERE id = 's952';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('特別', '確か', '適当')
  WHERE id = 's953';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('製造', '社員', '規則')
  WHERE id = 's955';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('正直', '熱心', '親切')
  WHERE id = 's956';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('夫婦', '結婚', '老人')
  WHERE id = 's957';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('努力', '協力', '疑問')
  WHERE id = 's958';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('相談', '遠慮', '延期')
  WHERE id = 's959';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('犯罪', '事故', '被害')
  WHERE id = 's960';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('具合', '仲', '頭')
  WHERE id = 's961';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('輸出', '貿易', '販売')
  WHERE id = 's963';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('灰色', '茶色', '緑')
  WHERE id = 's967';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('先週', '先月', '資料')
  WHERE id = 's968';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('溶けて', '沸いて', '燃えて')
  WHERE id = 's970';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('中止', '予約', '録音')
  WHERE id = 's972';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('紫', '茶色', '緑')
  WHERE id = 's973';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('患者', '漁師', '老人')
  WHERE id = 's974';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('腕', '腰', '胃')
  WHERE id = 's976';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('骨', '牛肉', '肺')
  WHERE id = 's977';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('感謝', '感動', '安心')
  WHERE id = 's978';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('理解', '尊敬', '招待')
  WHERE id = 's979';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('筋肉', '肌', '血')
  WHERE id = 's980';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('汗', '熱', '腸')
  WHERE id = 's982';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('鉛筆', '箸', '刀')
  WHERE id = 's983';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('歯', '耳', '針')
  WHERE id = 's984';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('生活', '成績', '門')
  WHERE id = 's985';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('本当', '当然', '予定')
  WHERE id = 's986';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('平日', '毎日', '再来週')
  WHERE id = 's988';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('全然', '決して', '絶対')
  WHERE id = 's990';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('録音', '発表', '輸入')
  WHERE id = 's991';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('迷惑', '反対', '誤解')
  WHERE id = 's992';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('遅刻', '欠席', '注意')
  WHERE id = 's993';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('経験', '歴史', '生活')
  WHERE id = 's994';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('料金', '送料', '費用')
  WHERE id = 's996';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('柿', '竹', '松')
  WHERE id = 's997';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('卒業', '入学', '退院')
  WHERE id = 's998';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('文法', '方法', '料金')
  WHERE id = 's999';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('目印', '費用', '期間')
  WHERE id = 's1000';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('衣類', '番組', '中央')
  WHERE id = 's1002';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('戦争', '協力', '運動')
  WHERE id = 's1003';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('手術', '武士', '電車')
  WHERE id = 's1005';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('空', '森', '墓')
  WHERE id = 's1006';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('送料', '給料', '期間')
  WHERE id = 's1008';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('発音', '演奏', '延期')
  WHERE id = 's1011';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('歯', '胃', '鼻水')
  WHERE id = 's1013';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('一度', '一生', '一部')
  WHERE id = 's1123';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('冷蔵庫', '財布', '北極')
  WHERE id = 's1124';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('童話', '老人', '大陸')
  WHERE id = 's1125';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('交通', '同じ', '国境')
  WHERE id = 's1126';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('苦手', '卒業', '完成')
  WHERE id = 's1127';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('社会', '会話', '会議')
  WHERE id = 's1128';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('欠席', '卒業', '早退')
  WHERE id = 's1129';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('成功', '成長', '反省')
  WHERE id = 's1133';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('天井', '屋根', '芽')
  WHERE id = 's1134';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('枝', '草', '芽')
  WHERE id = 's1137';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('有名', '名詞', '名刺')
  WHERE id = 's1141';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('国境', '国語', '国際')
  WHERE id = 's1142';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('救いました', '守りました', '染めました')
  WHERE id = 's1143';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('落ち込んで', '疲れて', '染めて')
  WHERE id = 's1145';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('感謝', '感動', '安心')
  WHERE id = 's1146';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('積みました', '並びました', '囲みました')
  WHERE id = 's1147';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('世界', '時代', '国境')
  WHERE id = 's1148';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('空気', '空席', '永遠')
  WHERE id = 's1150';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('草', '芋', '底')
  WHERE id = 's1151';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('親指', '指導', '国境')
  WHERE id = 's1152';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('島', '大学', '社会')
  WHERE id = 's1153';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('血液型', '血', '法律')
  WHERE id = 's1154';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('出発', '出張', '演奏')
  WHERE id = 's1157';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('朝食', '朝寝坊', '家族')
  WHERE id = 's1158';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('国民', '国際', '玄関')
  WHERE id = 's1159';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('安全', '栄養', '健康')
  WHERE id = 's1161';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('計算', '反省', '興奮')
  WHERE id = 's1163';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('出発', '出演', '出張')
  WHERE id = 's1166';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('丁寧', '静か', '単純')
  WHERE id = 's1168';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('肺', '腸', '心配')
  WHERE id = 's1171';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('岩', '電池', '金属')
  WHERE id = 's1172';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('複雑', '面倒', '乱暴')
  WHERE id = 's1173';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('腸', '骨', '潮')
  WHERE id = 's1176';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('会議', '会計', '消防署')
  WHERE id = 's1177';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('緊張', '反省', '心配')
  WHERE id = 's1178';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('時期', '時刻', '種類')
  WHERE id = 's1180';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('守って', '縮んで', '異なって')
  WHERE id = 's1183';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('減らして', '失って', '染めて')
  WHERE id = 's1186';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('湖', '池', '芽')
  WHERE id = 's1189';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('利用', '権利', '視力')
  WHERE id = 's1192';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('巣', '声', '卵')
  WHERE id = 's1194';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('植えて', '掃いて', '述べて')
  WHERE id = 's1195';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('印象', '視力', '金属')
  WHERE id = 's1197';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('試合', '都合', '具合')
  WHERE id = 's1202';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('綿', '絹', '革')
  WHERE id = 's1204';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('指輪', '迷惑', '直径')
  WHERE id = 's1205';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('道路', '水道', '歩道')
  WHERE id = 's1207';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('金属', '木', '紙')
  WHERE id = 's1210';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('確認', '正確', '視力')
  WHERE id = 's1211';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('追加', '演奏', '拡大')
  WHERE id = 's1212';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('指輪', '指定', '直径')
  WHERE id = 's1218';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('工場', '市場', '駐車場')
  WHERE id = 's1220';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('文法', '方法', '視力')
  WHERE id = 's1221';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('利益', '利用', '直径')
  WHERE id = 's1222';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('金属', '紙', '革')
  WHERE id = 's1223';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('資料', '資格', '直径')
  WHERE id = 's1224';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('果物', '動物', '金属')
  WHERE id = 's1225';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('評判', '劇場', '県庁')
  WHERE id = 's1226';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('反対', '被害', '予報')
  WHERE id = 's1227';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('努力', '協力', '穀物')
  WHERE id = 's1228';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('料理', '修理', '演奏')
  WHERE id = 's1231';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('失礼', '否定', '省略')
  WHERE id = 's1232';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('修理', '演奏', '製造')
  WHERE id = 's1234';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('出演', '修理', '処理')
  WHERE id = 's1235';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('高校', '最高', '恩')
  WHERE id = 's1236';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('医者', '患者', '若者')
  WHERE id = 's1237';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('政府', '政治', '恩')
  WHERE id = 's1239';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('予定', '指定', '演奏')
  WHERE id = 's1242';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('豊か', '盛ん', '貴重')
  WHERE id = 's1244';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('群れ', '声', '絹')
  WHERE id = 's1249';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('直接', '正直', '韓国')
  WHERE id = 's1251';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('病院', '喫茶店', '神社')
  WHERE id = 's519';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('図書館', '映画館', '美容院')
  WHERE id = 's520';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('本屋', '床屋', '喫茶店')
  WHERE id = 's522';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('交通', '交換', '屋根')
  WHERE id = 's523';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ベッド', '机', '鏡')
  WHERE id = 's525';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('氷', '水', 'お湯')
  WHERE id = 's526';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('お湯', '塩', '砂糖')
  WHERE id = 's527';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('パン', '牛乳', '卵')
  WHERE id = 's528';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消防署', '病院', '美容院')
  WHERE id = 's530';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('売り場', '駐車場', 'エレベーター')
  WHERE id = 's531';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('病気', '失敗', '練習')
  WHERE id = 's532';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('意味', '給料', '怪我')
  WHERE id = 's533';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('料金', '値段', '趣味')
  WHERE id = 's534';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('給料', '家賃', '気分')
  WHERE id = 's535';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('家賃', 'お釣り', '名刺')
  WHERE id = 's536';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('喉', '歯', '耳')
  WHERE id = 's540';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('指', '歯', '腕')
  WHERE id = 's541';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('息子', '娘', '弟')
  WHERE id = 's543';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗濯機', '冷蔵庫', '電子レンジ')
  WHERE id = 's546';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('貸しました', '払いました', '脱ぎました')
  WHERE id = 's565';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('着て', '頼んで', '冷まして')
  WHERE id = 's566';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('厳しく', '怖く', '詳しく')
  WHERE id = 's570';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('文化', '作文', '番組')
  WHERE id = 's717';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('文化', '名刺', '市場')
  WHERE id = 's718';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('市場', '売り場', '遠足')
  WHERE id = 's719';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('八百屋', '喫茶店', '遠足')
  WHERE id = 's720';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('都合', '社会', '会社')
  WHERE id = 's721';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('全然', '姉妹', '屋根')
  WHERE id = 's722';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('申す', '拝見する', 'なくす')
  WHERE id = 's726';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('申しました', '拝見しました', 'なくしました')
  WHERE id = 's727';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('参りました', '申しました', '出発しました')
  WHERE id = 's728';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('文字', '番号', '品物')
  WHERE id = 's730';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('借り', '植え', '浴び')
  WHERE id = 's734';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('あげました', '返しました', 'なくしました')
  WHERE id = 's735';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消して', '返して', 'しかって')
  WHERE id = 's737';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('砂糖', 'みそ汁', '石けん')
  WHERE id = 's751';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('最後', '最近', '屋根')
  WHERE id = 's752';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('毎日', '半年', '名刺')
  WHERE id = 's754';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('晴れ', '誤解', '品物')
  WHERE id = 's755';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('豚肉', '牛肉', '名刺')
  WHERE id = 's757';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('会社員', '外食', '屋根')
  WHERE id = 's768';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('中学生', '売り場', '市場')
  WHERE id = 's769';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('指定席', '急行', '特急')
  WHERE id = 's578';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('転ぶ', '溶ける', '拭く')
  WHERE id = 's595';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('祈って', '畳んで', '断って')
  WHERE id = 's596';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('包みました', '祝いました', '断りました')
  WHERE id = 's597';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('掃いて', '断って', '吹いて')
  WHERE id = 's598';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('誘いました', '包みました', '喜びました')
  WHERE id = 's599';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('申し込む', '預ける', '包む')
  WHERE id = 's601';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('取り消す', '通り過ぎる', '落ち込む')
  WHERE id = 's602';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('冷房', '扇風機', '冷蔵庫')
  WHERE id = 's611';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('風邪', '怪我', '休憩')
  WHERE id = 's615';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('知り合い', '突き当たり', '満席')
  WHERE id = 's624';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('珍しい', '硬い', '浅い')
  WHERE id = 's625';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('厳しい', 'しょっぱい', '辛い')
  WHERE id = 's627';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('硬く', '厳しく', '冷たく')
  WHERE id = 's629';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('濃い', '深い', '汚い')
  WHERE id = 's630';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('浅い', '薄い', '柔らかい')
  WHERE id = 's631';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('浅い', '硬い', 'ずるい')
  WHERE id = 's633';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('なくしました', '集めました', 'あげました')
  WHERE id = 's776';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('もらって', '集めて', '褒めて')
  WHERE id = 's777';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('集めて', 'しかって', '消して')
  WHERE id = 's778';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('申す', 'なさる', '召し上がる')
  WHERE id = 's779';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('おっしゃる', 'いたす', '召し上がる')
  WHERE id = 's780';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('たぶん', '一生', '決して')
  WHERE id = 's781';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ドライブ', 'ランニング', 'ソファ')
  WHERE id = 's782';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ベンチ', 'ランニング', 'バス')
  WHERE id = 's783';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('立派', '特別', '高級')
  WHERE id = 's785';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('派手', '丈夫', '盛ん')
  WHERE id = 's786';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('幸せ', '丁寧', '安全')
  WHERE id = 's788';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('危険', '丁寧', '素直')
  WHERE id = 's789';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('発見', '見学', '試験')
  WHERE id = 's793';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('集める', '閉まる', '間違える')
  WHERE id = 's794';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('校長', '年上', '店員')
  WHERE id = 's796';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('乗車券', '広場', '終点')
  WHERE id = 's797';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('発見', '見学', '開始')
  WHERE id = 's800';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ぜひ', '一生', '全部')
  WHERE id = 's801';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('大体', 'ぜひ', '一緒')
  WHERE id = 's802';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('以下', '年上', '以内')
  WHERE id = 's804';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('数学', '英語', '食品')
  WHERE id = 's808';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('英語', '学期', '英会話')
  WHERE id = 's809';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運転手', '店長', '社長')
  WHERE id = 's812';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('屋上', '学期', '衣類')
  WHERE id = 's815';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('一生', '大体', '一度')
  WHERE id = 's825';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('集めました', '探しました', '落としました')
  WHERE id = 's826';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('集めました', '立てました', 'しかりました')
  WHERE id = 's829';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('考え方', '朝食', '改札')
  WHERE id = 's831';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('乗車券', '一部', '外食')
  WHERE id = 's832';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('全国', '以内', '全部')
  WHERE id = 's834';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('一部', '全国', '以外')
  WHERE id = 's835';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('バス', 'ベンチ', 'パン')
  WHERE id = 's857';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('池', '鼻', '耳')
  WHERE id = 's873';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('具合', '都合', '試合')
  WHERE id = 's874';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('湖', '池', '岩')
  WHERE id = 's876';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('湖', '川', '池')
  WHERE id = 's878';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('茶色', '毛', '太陽')
  WHERE id = 's898';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('毛', '糸', '皮')
  WHERE id = 's899';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('進める', '曲がる', '止まる')
  WHERE id = 's900';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('中心', '中止', '予想')
  WHERE id = 's907';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('交番', '映画館', '本屋')
  WHERE id = 's928';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('帽子', '手袋', '眼鏡')
  WHERE id = 's379';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('靴下', '手袋', 'シャツ')
  WHERE id = 's381';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消えて', 'つけて', '売って')
  WHERE id = 's382';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('脱いで', '着て', '消して')
  WHERE id = 's383';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('静か', '不便', '暇')
  WHERE id = 's389';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('近い', '細い', '低い')
  WHERE id = 's390';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('寒く', '冷たく', '狭く')
  WHERE id = 's395';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('暑く', '狭く', '細く')
  WHERE id = 's396';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('多い', '細い', '狭い')
  WHERE id = 's399';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('階段', 'ベッド', 'チケット')
  WHERE id = 's406';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('褒めました', '喜びました', '驚きました')
  WHERE id = 's468';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('怒りました', '悲しみました', '逃げました')
  WHERE id = 's469';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('吹いて', '打って', '踊って')
  WHERE id = 's470';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('落として', '捨てて', '弾いて')
  WHERE id = 's472';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('届けて', '渡して', '比べて')
  WHERE id = 's478';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('消して', '光って', '逃げて')
  WHERE id = 's479';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗いました', '植えました', '比べました')
  WHERE id = 's480';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('怒りました', '喜びました', '比べました')
  WHERE id = 's482';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('咲く', '散る', '逃げる')
  WHERE id = 's485';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('遅れます', '着きます', '取り替えます')
  WHERE id = 's487';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('渡って', '曲がって', '光って')
  WHERE id = 's488';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('冷めて', '増やして', '曲げて')
  WHERE id = 's491';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('増える', '冷ます', '曲げる')
  WHERE id = 's492';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('曲がる', '冷ます', '増やす')
  WHERE id = 's493';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('取り替えます', '着きます', '寄ります')
  WHERE id = 's494';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('渡って', '寄って', '曲がって')
  WHERE id = 's496';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('重い', '深い', '怖い')
  WHERE id = 's508';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('浅い', '薄い', '厚い')
  WHERE id = 's510';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('長く', '厚く', '深く')
  WHERE id = 's512';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('奥', '突き当たり', '中心')
  WHERE id = 's664';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('向かい', '中心', '突き当たり')
  WHERE id = 's665';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('期間', '日付', '料金')
  WHERE id = 's670';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('時刻', '窓口', '料金')
  WHERE id = 's671';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('無料', '送料', '料金')
  WHERE id = 's677';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('有料', '送料', '定食')
  WHERE id = 's678';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('観光客', '駅員', '店長')
  WHERE id = 's680';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('切手', '住所', '名刺')
  WHERE id = 's684';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('封筒', '切手', '住所')
  WHERE id = 's685';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('塩', '酢', 'しょうゆ')
  WHERE id = 's688';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('豆腐', '白菜', 'にんじん')
  WHERE id = 's689';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('白菜', '小麦粉', '米')
  WHERE id = 's690';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('豆腐', '卵', '米')
  WHERE id = 's691';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('恋人', '売り切れ', '部屋番号')
  WHERE id = 's692';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('住所', '名字', '場合')
  WHERE id = 's695';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('性格', '文化', '名字')
  WHERE id = 's696';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('洗濯機', '冷蔵庫', '電子レンジ')
  WHERE id = 's697';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('夫', '妻', '名字')
  WHERE id = 's699';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('郊外', '現金', '期待')
  WHERE id = 's700';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('期待', '予約', '心配')
  WHERE id = 's702';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('拭いて', '磨いて', '配って')
  WHERE id = 's709';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('訪ねました', '配りました', '掃きました')
  WHERE id = 's710';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('燃やします', '溶けます', '沈みます')
  WHERE id = 's1015';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('混雑', '複雑', '穴')
  WHERE id = 's1018';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('差し上げました', '召し上がりました', '申しました')
  WHERE id = 's1020';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('生活', '一生', '誕生日')
  WHERE id = 's1022';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('快速', '基本', '秘密')
  WHERE id = 's1027';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('検討', '提出', '通訳')
  WHERE id = 's1029';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('成長', '成功', '態度')
  WHERE id = 's1037';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('破れる', '割る', '沈む')
  WHERE id = 's1041';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('着ました', '履きました', '破りました')
  WHERE id = 's1045';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('中', '側', '犯罪')
  WHERE id = 's1052';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('現金', '表現', '主人')
  WHERE id = 's1073';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('温度', '態度', '直接')
  WHERE id = 's1077';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('外国人', '外国語', '会話')
  WHERE id = 's427';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ラーメン', '食べ物', '肉')
  WHERE id = 's439';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('ラーメン', '食べ物', '朝ご飯')
  WHERE id = 's440';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運転', '辞書', '自動車')
  WHERE id = 's443';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('高校生', '中学生', '小学生')
  WHERE id = 's444';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('外国人', '中学生', '町')
  WHERE id = 's448';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('耳', '口', '足')
  WHERE id = 's462';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('目', '足', '口')
  WHERE id = 's463';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('飲み物', '紅茶', 'お水')
  WHERE id = 's465';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('外国', '外国語', '自動車')
  WHERE id = 's466';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('止めた', '決まった', '閉まった')
  WHERE id = 's357';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('落として', '拾って', '買って')
  WHERE id = 's360';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('故障', '準備', '名刺')
  WHERE id = 's367';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('簡単で', '親切で', '丈夫で')
  WHERE id = 's373';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('明るく', '広く', '丸く')
  WHERE id = 's374';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('悪く', '深く', '暗く')
  WHERE id = 's375';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('運転', '事故', '地震')
  WHERE id = 's308';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('漢字', '字幕', '硬貨')
  WHERE id = 's1258';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('変化', '訓練', '投票')
  WHERE id = 's1259';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('机', '箱', '窓')
  WHERE id = 's1098';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('笛', '刀', '炭')
  WHERE id = 's1100';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('栃木', '埼玉', '静岡')
  WHERE id = 's1118';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('埼玉', '茨城', '岐阜')
  WHERE id = 's1121';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('眼科', '踏切', '封筒')
  WHERE id = 's652';
