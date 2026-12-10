-- 문법·예문 퀴즈 원어민 검수 (2026-12-09): 오답 선지가 실제로도 자연스러운 정답이던 경우를
-- 분명히 틀린 꼴로 교체 (一緒に行きたい, 薬を食べる前に飲む, 食べちゃうから, 試験の後で 등).
-- 바꾸기 전 값이 그대로일 때만 바꾼다. id는 그대로 (learning_states 유지).

UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('でる', 'とく', 'なきゃ'))
  WHERE id = 'pattern-casual-teru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ちょっと{待|ま}って、{今|いま}ご{飯|はん}{食|た}べ＿＿＿から。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ちゃう', 'とく', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('でる', 'とく', 'なきゃ'))
  WHERE id = 'pattern-casual-teru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{窓|まど}が{開|あ}い＿＿＿よ。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ちゃう', 'とく', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('じゃった', 'でる', 'どく'))
  WHERE id = 'pattern-casual-chau'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{電車|でんしゃ}で{寝|ね}＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('とこう', 'なきゃ', 'ちゃダメ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ちゃった', 'てる', 'どく'))
  WHERE id = 'pattern-casual-chau'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{友達|ともだち}のジュースを{飲|の}ん＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ちゃった', 'でる', 'どく');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ちゃダメ', 'どく', 'なきゃ'))
  WHERE id = 'pattern-casual-toku'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{明日|あした}の{分|ぶん}も{買|か}っ＿＿＿ね。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ちゃダメ', 'てる', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('じゃダメ', 'なきゃ', 'どいた'))
  WHERE id = 'pattern-casual-toku'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{部屋|へや}、{掃除|そうじ}し＿＿＿よ。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('ちゃダメ', 'なきゃ', 'たい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('といて', 'でる', 'ちゃう'))
  WHERE id = 'pattern-casual-toku'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'この{本|ほん}、{明日|あした}までに{読|よ}ん＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('といて', 'でる', 'じゃう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('とく', 'なきゃ', 'じゃダメ'))
  WHERE id = 'pattern-casual-chadame'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{授業中|じゅぎょうちゅう}にスマホを{見|み}＿＿＿よ。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('とく', 'なきゃ', 'てる');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('どく', 'じゃダメ', 'なきゃ'))
  WHERE id = 'pattern-casual-chadame'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'このボタンは{押|お}し＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('とく', 'てる', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('っけ', 'なきゃ', 'ちゃう'))
  WHERE id = 'pattern-casual-jan'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{簡単|かんたん}＿＿＿、こんなの。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('っけ', 'かな', 'ちゃう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('なきゃ', 'ちゃう', 'とく'))
  WHERE id = 'pattern-casual-kke'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'この{店|みせ}、{前|まえ}にも{来|き}た＿＿＿?'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('じゃん', 'ちゃう', 'とく');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('っけ', 'とく', 'なきゃ'))
  WHERE id = 'pattern-casual-tte'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{部長|ぶちょう}、{明日|あした}{休|やす}む＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('っけ', 'じゃん', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('てる', 'なきゃ', 'とく'))
  WHERE id = 'pattern-casual-kana'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{彼|かれ}、もう{着|つ}いた＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('じゃん', 'なきゃ', 'とく');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('とく', 'なきゃ', 'ちゃう'))
  WHERE id = 'pattern-casual-kana'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'このケーキ、おいしい＿＿＿?'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('じゃん', 'なきゃ', 'ちゃう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('じゃダメ', 'どく', 'でる'))
  WHERE id = 'pattern-casual-nai-invite'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{今日|きょう}、{一緒|いっしょ}にご{飯|はん}{食|た}べ＿＿＿?'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ちゃダメ', 'とく', 'なきゃ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{行|い}ったことがいます', '{行|い}きたことがあります', '{行|い}くたことがあります'))
  WHERE id = 'pattern-koto-ga-aru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{京都|きょうと}に＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{行|い}くことができます', '{行|い}きたいです', '{行|い}っています');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{食|た}べたことがいます', '{食|た}べるたことがあります', '{食|た}べてことがあります'))
  WHERE id = 'pattern-koto-ga-aru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{寿司|すし}を＿＿＿か。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{食|た}べることができます', '{食|た}べています', '{食|た}べましょう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{会|あ}ったことがいません', '{会|あ}いたことがありません', '{会|あ}ってことがありません'))
  WHERE id = 'pattern-koto-ga-aru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'まだ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{会|あ}いたくありません', '{会|あ}うことができません', '{会|あ}ってはいけません');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{行|い}ったことがあります', '{行|い}くたほうがいいです', '{行|い}ってほうがいいです'))
  WHERE id = 'pattern-hou-ga-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{熱|ねつ}があるから、{病院|びょういん}に＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{行|い}ったことがあります', '{行|い}きたいです', '{行|い}ってもいいです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{飲|の}みないほうがいいです', '{飲|の}まなくほうがいいです', '{飲|の}んだことがありません'))
  WHERE id = 'pattern-hou-ga-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{夜|よる}はコーヒーを＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{飲|の}みたくないです', '{飲|の}んではいけません', '{飲|の}んだことがありません');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{勉強|べんきょう}しないでください', '{勉強|べんきょう}するたほうがいいです', '{勉強|べんきょう}してほうがいいです'))
  WHERE id = 'pattern-hou-ga-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'もっと＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{勉強|べんきょう}しないでください', '{勉強|べんきょう}したいです', '{勉強|べんきょう}しましょう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{食|た}べながら', '{食|た}べるてから', '{食|た}べないで'))
  WHERE id = 'pattern-te-kara'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ご{飯|はん}を＿＿＿、{薬|くすり}を{飲|の}みます。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{食|た}べながら', '{食|た}べる{前|まえ}に', '{食|た}べないで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{洗|あら}いながら', '{洗|あら}う{前|まえ}に', '{洗|あら}いてから'))
  WHERE id = 'pattern-te-kara'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{顔|かお}を＿＿＿、{出|で}かけます。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{洗|あら}いながら', '{洗|あら}う{前|まえ}に', '{洗|あら}わないで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことにする', 'わけにする', 'はじめる'))
  WHERE id = 'pattern-wake-dewa-nai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{日本語|にほんご}が{全部|ぜんぶ}{分|わ}かる＿＿＿よ。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ことにする', 'ようにする', 'はじめる');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('に', 'へ', 'の'))
  WHERE id = 'particle-ni-wo-meet'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{駅|えき}で{友達|ともだち}＿＿＿{待|ま}つ。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('に', 'が', 'の');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{辛|から}いすぎる', '{辛|から}くなる', '{辛|から}くすぎる'))
  WHERE id = 'pattern-sugiru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'このカレーは＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{辛|から}そうだ', '{辛|から}くなる', '{辛|から}いかもしれない');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{広|ひろ}いすぎる', '{広|ひろ}くなる', '{広|ひろ}くすぎる'))
  WHERE id = 'pattern-sugiru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'この{部屋|へや}は{一人|ひとり}には＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{広|ひろ}そうだ', '{広|ひろ}くなる', '{広|ひろ}いかもしれない');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('あるかもしれる', 'あってはいけない', 'あったことがある'))
  WHERE id = 'pattern-kamoshirenai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{財布|さいふ}は{家|いえ}に＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('あるはずがない', 'あってはいけない', 'あったことがある');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{読|よ}みておく', '{読|よ}みすぎる', '{読|よ}んでみる'))
  WHERE id = 'pattern-te-oku'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{会議|かいぎ}の{前|まえ}に{資料|しりょう}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{読|よ}んでしまう', '{読|よ}みすぎる', '{読|よ}んでみる');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{行|い}こう', '{行|い}って', '{行|い}きたい'))
  WHERE id = 'pattern-toki'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{日本|にほん}へ＿＿＿とき、{友達|ともだち}に{会|あ}いました。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{行|い}く', '{行|い}って', '{行|い}きたい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことがあります', 'ことにいます', 'ことでしょう'))
  WHERE id = 'pattern-koto-ni-suru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{私|わたし}は{毎朝|まいあさ}{早|はや}く{起|お}きる＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ことがあります', 'ことができます', 'ことでしょう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことがなりました', 'ことにありました', 'ことがありました'))
  WHERE id = 'pattern-koto-ni-naru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{四月|しがつ}から{新|あたら}しい{部署|ぶしょ}に{行|い}く＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ことにしました', 'ことができました', 'ことがありました');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('てくれたいです', 'てあげます', 'ないほしいです'))
  WHERE id = 'pattern-te-hoshii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{先生|せんせい}にもう{一度|いちど}{説明|せつめい}し＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('たいです', 'てあげます', 'てみます');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('ないてもいいです', 'てはいけません', 'なくでもいいです'))
  WHERE id = 'pattern-nakutemo-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'このレポートは{今日|きょう}{出|だ}さ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('なければなりません', 'てはいけません', 'ないでください');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('てくれました', 'であげました', 'てしまいました'))
  WHERE id = 'pattern-te-ageru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{私|わたし}は{友達|ともだち}に{傘|かさ}を{貸|か}し＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('てくれました', 'てもらいました', 'てしまいました');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('てくれます', 'であげます', 'てしまいます'))
  WHERE id = 'pattern-te-ageru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{弟|おとうと}にご{飯|はん}を{作|つく}っ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('てくれます', 'てもらいます', 'てしまいます');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('もっと', 'そろそろ', 'やっと'))
  WHERE id = 'pattern-adv-zenzen'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{昨日|きのう}は＿＿＿{眠|ねむ}れなかった。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('もっと', 'すぐ', 'やっと');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ちょうど', 'もっと', 'そろそろ'))
  WHERE id = 'pattern-adv-amari'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{日曜日|にちようび}は＿＿＿{出|で}かけません。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('いつも', 'もっと', 'そろそろ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('とても', 'あまり', 'なかなか'))
  WHERE id = 'pattern-adv-yatto'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '＿＿＿{夏休|なつやす}みだ!'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('まだ', 'あまり', 'なかなか');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('すこし', 'あまり', 'やっと'))
  WHERE id = 'pattern-adv-kitto-tabun'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'あなたなら＿＿＿{合格|ごうかく}できるよ。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('たぶん', 'あまり', 'やっと');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('あまり', 'ぜんぜん', 'なかなか'))
  WHERE id = 'pattern-adv-kitto-tabun'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{田中|たなか}さんは＿＿＿もう{帰|かえ}ったと{思|おも}います。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('きっと', 'ぜんぜん', 'なかなか');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ちょうど', 'やっと', 'あまり'))
  WHERE id = 'pattern-adv-kitto-tabun'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{心配|しんぱい}しないで。＿＿＿{大丈夫|だいじょうぶ}だから。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('たぶん', 'やっと', 'あまり');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('あまり', 'やっと', 'きっと'))
  WHERE id = 'pattern-adv-mou-mada'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{弟|おとうと}は＿＿＿{学生|がくせい}です。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('もう', 'やっと', 'きっと');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('あげました', 'もらいました', 'くれりました'))
  WHERE id = 'pattern-te-kureru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{先輩|せんぱい}が{仕事|しごと}を{教|おし}えて＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('あげました', 'もらいました', 'いました');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].sentence', '{寒|さむ}いから、{窓|まど}を{閉|し}めて＿＿＿? お{願|ねが}い。')
  WHERE id = 'pattern-te-kureru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{窓|まど}を{閉|し}めて＿＿＿?'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('あげる', 'もらう', 'しまう');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('あげました', 'もらいたいでした', 'いきました'))
  WHERE id = 'pattern-te-morau'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{美容院|びよういん}で{髪|かみ}を{切|き}って＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('あげました', 'みました', 'いきました');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ようにいます', 'ことができます', 'ばかりです'))
  WHERE id = 'pattern-you-ni-suru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{健康|けんこう}のために、{毎朝|まいあさ}{歩|ある}く＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ようになりました', 'ことができます', 'ばかりです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことです', 'そうだです', 'ようにです'))
  WHERE id = 'pattern-sou-hearsay'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{先生|せんせい}は{今日|きょう}{休|やす}む＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ことです', 'はずがないです', 'ようにです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ばかりか', 'ためです', 'ようにです'))
  WHERE id = 'pattern-tokoro'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{今|いま}、{会議|かいぎ}が{終|お}わった＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ばかりか', 'ためです', 'ようです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{入|い}れなくて', '{入|い}れたら', '{入|い}れながら'))
  WHERE id = 'pattern-naide-without'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{砂糖|さとう}を＿＿＿コーヒーを{飲|の}みます。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{入|い}れてから', '{入|い}れたら', '{入|い}れながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('たびに', 'おかげで', 'とおりに'))
  WHERE id = 'pattern-kawari-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{部長|ぶちょう}の＿＿＿、{私|わたし}が{会議|かいぎ}に{出|で}ます。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ために', 'おかげで', 'とおりに');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ながら', '{前|まえ}で', 'たびに'))
  WHERE id = 'pattern-saichuu-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{試験|しけん}の＿＿＿、{携帯|けいたい}が{鳴|な}った。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{後|あと}で', '{前|まえ}に', 'たびに');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ながら', '{前|まえ}で', 'おかげで'))
  WHERE id = 'pattern-saichuu-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{料理|りょうり}の＿＿＿、{塩|しお}がないことに{気|き}づいた。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{後|あと}で', '{前|まえ}に', 'おかげで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('うちに', 'ばかり', 'ところ'))
  WHERE id = 'pattern-ta-totan'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ベッドに{横|よこ}になった＿＿＿、{寝|ね}てしまった。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('まま', 'ばかり', 'ところ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ことはない', 'わけがない', 'とたん'))
  WHERE id = 'pattern-suru-shika-nai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'バスが{来|こ}ないから、{歩|ある}いて{行|い}く＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ことはない', 'わけがない', 'ところだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ことがある', 'ことはない', 'ばかりだ'))
  WHERE id = 'pattern-koto-ni-shite-iru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{健康|けんこう}のために、エレベーターを{使|つか}わない＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ことがある', 'ことはない', 'ようになった');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことにいる', 'ことがしている', 'わけにしている'))
  WHERE id = 'pattern-koto-ni-shite-iru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{毎日|まいにち}{日記|にっき}を{書|か}く＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ことになった', 'ことができない', 'ことはない');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{行|い}くましょう', '{行|い}きてください', '{行|い}ったましょう'))
  WHERE id = 'pattern-mashou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{一緒|いっしょ}に＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{行|い}きたい', '{行|い}ってください', '{行|い}っている');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{始|はじ}めるましょう', '{始|はじ}めってください', '{始|はじ}めたましょう'))
  WHERE id = 'pattern-mashou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'そろそろ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{始|はじ}めたい', '{始|はじ}めてください', '{始|はじ}めるから');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{会|あ}うましょう', '{会|あ}いてください', '{会|あ}ったましょう'))
  WHERE id = 'pattern-mashou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{明日|あした}また＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{会|あ}いたい', '{会|あ}っている', '{会|あ}ってもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{待|ま}ちてください', '{待|ま}つてください', '{待|ま}ったください'))
  WHERE id = 'pattern-te-kudasai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ちょっと＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{待|ま}ちたい', '{待|ま}ちましょう', '{待|ま}っている');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{言|い}いてください', '{言|い}ったください', '{言|い}わてください'))
  WHERE id = 'pattern-te-kudasai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'もう{一度|いちど}＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{言|い}いたい', '{言|い}いましょう', '{言|い}ってもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{書|か}きてください', '{書|か}ってください', '{書|か}いたください'))
  WHERE id = 'pattern-te-kudasai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{名前|なまえ}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{書|か}きたい', '{書|か}きましょう', '{書|か}いてもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{食|た}べるている', '{食|た}べたいる', '{食|た}べってる'))
  WHERE id = 'pattern-te-iru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{今|いま}、ご{飯|はん}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{食|た}べたい', '{食|た}べましょう', '{食|た}べたら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{住|す}みたい', '{住|す}みている', '{住|す}むでいる'))
  WHERE id = 'pattern-te-iru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{彼|かれ}はソウルに＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{住|す}みたい', '{住|す}むから', '{住|す}んでもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{降|ふ}りたい', '{降|ふ}ったら', '{降|ふ}りている'))
  WHERE id = 'pattern-te-iru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{雨|あめ}が＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{降|ふ}りたい', '{降|ふ}ったら', '{降|ふ}ってもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('まで', 'ても', 'ながら'))
  WHERE id = 'pattern-kara-reason'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{時間|じかん}がない＿＿＿、{急|いそ}ぎましょう。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('まで', 'なら', 'ながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('に{言|い}う', 'ことになる', 'みたい'))
  WHERE id = 'pattern-to-omou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{明日|あした}は{雨|あめ}だ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('と{言|い}う', 'ことになる', 'みたい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('に{言|い}います', 'ばかりです', 'ようです'))
  WHERE id = 'pattern-to-omou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'これはいい{映画|えいが}だ＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('と{言|い}います', 'ばかりです', 'そうです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('に{言|い}う', 'ばかりだ', 'ままだ'))
  WHERE id = 'pattern-to-omou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{彼|かれ}は{来|こ}ない＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('と{言|い}う', 'ばかりだ', 'つもりだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('でした', 'でしたか', 'だから'))
  WHERE id = 'pattern-deshou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{明日|あした}は{雨|あめ}＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('でした', 'ですか', 'だから');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('だから', 'ながら', 'なでしょう'))
  WHERE id = 'pattern-deshou'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{彼|かれ}は{元気|げんき}＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('だから', 'ながら', 'でした');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{持|も}つましょうか', '{持|も}ったましょうか', '{持|も}っちましょうか'))
  WHERE id = 'pattern-mashou-ka'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{荷物|にもつ}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{持|も}ちたい', '{持|も}っている', '{持|も}ってもいい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{開|あ}けるましょうか', '{開|あ}けたましょうか', '{開|あ}けりましょうか'))
  WHERE id = 'pattern-mashou-ka'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{窓|まど}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{開|あ}けたい', '{開|あ}けたら', '{開|あ}けるから');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('てください', 'たら', 'ますしょうか'))
  WHERE id = 'pattern-mashou-ka'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{手伝|てつだ}い＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('たい', 'そうだ', 'たら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ことがする', 'ことでできる', 'ことにできる'))
  WHERE id = 'pattern-koto-ga-dekiru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{日本語|にほんご}を{話|はな}す＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('ことになる', 'つもりだ', 'ばかりだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('ことがする', 'ことでできる', 'ことをなる'))
  WHERE id = 'pattern-koto-ga-dekiru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = 'ここで{写真|しゃしん}を{撮|と}る＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('つもりだ', 'ばかりだ', 'らしい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ことがします', 'ことでできます', 'ことをなります'))
  WHERE id = 'pattern-koto-ga-dekiru'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{漢字|かんじ}を{読|よ}む＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('つもりです', 'ばかりです', 'らしいです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{降|ふ}ったり', '{降|ふ}りながら', '{降|ふ}るまで'))
  WHERE id = 'pattern-tara'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{雨|あめ}が＿＿＿、{行|い}きません。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{降|ふ}るから', '{降|ふ}りながら', '{降|ふ}るまで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{着|つ}きながら', '{着|つ}いている', '{着|つ}くまで'))
  WHERE id = 'pattern-tara'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{家|いえ}に＿＿＿、{電話|でんわ}してね。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{着|つ}くから', '{着|つ}いている', '{着|つ}くまで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('いければ', 'いたら', 'かった'))
  WHERE id = 'pattern-ba'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{安|やす}＿＿＿{買|か}います。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('いから', 'いたら', 'かった');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('ぐば', 'いでいる', 'ぎながら'))
  WHERE id = 'pattern-ba'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{急|いそ}＿＿＿{間|ま}に{合|あ}う。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('いで', 'いでいる', 'ぎながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ても', 'たら', 'ながら'))
  WHERE id = 'pattern-nara'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'あなたが{行|い}く＿＿＿、{私|わたし}も{行|い}く。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('から', 'ので', 'ながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{後|あと}で', 'ながら', 'たら'))
  WHERE id = 'pattern-mae-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{寝|ね}る＿＿＿、{歯|は}を{磨|みが}きます。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{後|あと}で', 'ながら', 'から');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{前|まえ}で', 'から', 'たび'))
  WHERE id = 'pattern-mae-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{食事|しょくじ}の＿＿＿{手|て}を{洗|あら}います。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{後|あと}で', 'たび', 'まで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{前|まえ}で', 'ながら', 'まで'))
  WHERE id = 'pattern-ato-de'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{仕事|しごと}の＿＿＿{飲|の}みに{行|い}こう。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{前|まえ}に', 'ながら', 'まで');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{前|まえ}で', 'ながら', 'ので'))
  WHERE id = 'pattern-aida-ni'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{夏休|なつやす}みの＿＿＿{旅行|りょこう}しましょう。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{前|まえ}に', '{後|あと}で', 'ばかり');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{撮|と}ってはいい', '{撮|と}りてはいけない', '{撮|と}りながら'))
  WHERE id = 'pattern-tewa-ikenai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ここで{写真|しゃしん}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{撮|と}ってもいい', '{撮|と}りたい', '{撮|と}りながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{話|はな}してはいい', '{話|はな}しではいけない', '{話|はな}しながら'))
  WHERE id = 'pattern-tewa-ikenai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{授業中|じゅぎょうちゅう}に＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{話|はな}してもいい', '{話|はな}したい', '{話|はな}しながら');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('つきてはいけない', 'ついてはいい', 'つきながら'))
  WHERE id = 'pattern-tewa-ikenai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'うそを＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('つきたい', 'つきながら', 'ついたばかり');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ままだ', 'ところだ', 'ばかりだ'))
  WHERE id = 'pattern-tsumori'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{来年|らいねん}{留学|りゅうがく}する＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('はずだ', 'ところだ', 'ばかりだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('ばかりです', 'ところです', 'ままです'))
  WHERE id = 'pattern-tsumori'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{今日|きょう}は{早|はや}く{帰|かえ}る＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('ばかりです', 'ところです', 'そうです');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('ばかりだ', 'ところだ', 'ままだ'))
  WHERE id = 'pattern-tsumori'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{来月|らいげつ}タバコをやめる＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('ばかりだ', 'ところだ', 'はずだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ままです', 'ばかりです', '{場合|ばあい}です'))
  WHERE id = 'pattern-yotei'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{来週|らいしゅう}、{出張|しゅっちょう}に{行|い}く＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('つもりです', 'ばかりです', '{場合|ばあい}です');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('まま', 'ながら', 'つもり'))
  WHERE id = 'pattern-bakari'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{日本|にほん}に{来|き}た＿＿＿だ。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('まま', 'はず', 'つもり');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('ままだ', 'ばかりだ', 'ところだ'))
  WHERE id = 'pattern-rashii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{彼|かれ}は{来月|らいげつ}{結婚|けっこん}する＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('つもりだ', 'ばかりだ', 'ところだ');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('に', 'へ', 'を'))
  WHERE id = 'particle-ni-de'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'バス＿＿＿{学校|がっこう}へ{行|い}く。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('に', 'が', 'を');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{飲|の}みなければならない', '{飲|の}まないければならない', '{飲|の}まなければなる'))
  WHERE id = 'pattern-nakereba-naranai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{毎日|まいにち}{薬|くすり}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{飲|の}みたがっている', '{飲|の}まないでください', '{飲|の}みはじめている');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{守|まも}りなければならない', '{守|まも}らなくてはいい', '{守|まも}ってはいけない'))
  WHERE id = 'pattern-nakereba-naranai'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = '{約束|やくそく}を＿＿＿。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{守|まも}らなくてもいい', '{守|まも}ろうとしている', '{守|まも}ってはいけない');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('{撮|と}りてもいい', '{撮|と}るてもいい', '{撮|と}ってはいい'))
  WHERE id = 'pattern-temo-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = 'ここで{写真|しゃしん}を＿＿＿ですか。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('{撮|と}ってはいけない', '{撮|と}らなければならない', '{撮|と}りたい');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('{開|あ}けるてもいい', '{開|あ}けてもいく', '{開|あ}けたいほうがいい'))
  WHERE id = 'pattern-temo-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{窓|まど}を＿＿＿よ。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('{開|あ}けてはいけない', '{開|あ}けたほうがいい', '{開|あ}けたがる');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[2].distractors', JSON_ARRAY('{帰|かえ}りなければならない', '{帰|かえ}ったばかり', '{帰|かえ}ろうとする'))
  WHERE id = 'pattern-temo-ii'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[2].sentence')) = 'もう＿＿＿ですよ。'
    AND JSON_EXTRACT(payload, '$.quizzes[2].distractors') = JSON_ARRAY('{帰|かえ}らなければならない', '{帰|かえ}ったばかり', '{帰|かえ}ろうとする');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[0].distractors', JSON_ARRAY('へ', 'に', 'を'))
  WHERE id = 'particle-wa-ga'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[0].sentence')) = '{私|わたし}＿＿＿{学生|がくせい}です。'
    AND JSON_EXTRACT(payload, '$.quizzes[0].distractors') = JSON_ARRAY('が', 'に', 'を');
UPDATE grammar_cards
  SET payload = JSON_SET(payload, '$.quizzes[1].distractors', JSON_ARRAY('に', 'を', 'で'))
  WHERE id = 'particle-wa-ga'
    AND JSON_UNQUOTE(JSON_EXTRACT(payload, '$.quizzes[1].sentence')) = '{雨|あめ}＿＿＿{降|ふ}っている。'
    AND JSON_EXTRACT(payload, '$.quizzes[1].distractors') = JSON_ARRAY('は', 'を', 'で');

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('暗い', '甘い', '白い')
  WHERE id = 's64';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('赤い', '寒い', '安い')
  WHERE id = 's79';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('提出', '検査', '通訳')
  WHERE id = 's1047';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('秒', '門', '坂')
  WHERE id = 's887';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('天気', '理由', '電話')
  WHERE id = 's110';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('動物', '午前', '牛乳')
  WHERE id = 's134';

UPDATE sentence_cards
  SET distractors = JSON_ARRAY('靴下', '野菜', '牛乳')
  WHERE id = 's177';
