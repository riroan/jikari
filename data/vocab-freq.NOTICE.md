# data/vocab-freq.json · data/kanji-freq.json

단어장의 단어와 상용한자가 실제로 얼마나 자주 쓰이는지 (Zipf 척도 × 10 — 50이면 십만 단어에 한 번쯤, 30이면 백만 단어에 한 번쯤).
새 단어를 배우는 순서를 정하는 데 씁니다.

- 출처: [wordfreq](https://github.com/rspeer/wordfreq) 3.1.1 © Robyn Speer — 위키백과, 자막, 뉴스, 책, 웹, 트위터 등을 합친 일본어 빈도
- 라이선스: **CC BY-SA 4.0** (<https://creativecommons.org/licenses/by-sa/4.0/>). 이 파일은 원 데이터에서 이 앱의 단어만 뽑아 고친 파생물이며, 같은 라이선스로 배포한다.
- 바꾼 점: 동사는 활용된 꼴의 빈도도 함께 보고, 여러 낱말로 된 말은 어림값에서 한 단계 낮췄다 (`scripts/vocab-freq.py`)
