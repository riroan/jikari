-- 欠: 일본 신자체 欠은 한국의 缺(이지러질 결)을 대신한다 (欠席 = 缺席). 훈 「이지러질」과 맞도록
-- 한국 자형을 缺으로 (学 → 學처럼 카드 뒷면에 괄호로 보인다).
-- 데이터 전용: id는 그대로 (learning_states 유지).

UPDATE kanji_cards SET korean_hanja = '缺' WHERE id = '欠';
