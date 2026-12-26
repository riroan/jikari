#!/usr/bin/env python3
"""단어장의 단어마다 실제 쓰이는 빈도를 data/vocab-freq.json에 적는다.

  pip install wordfreq mecab-python3 ipadic
  python3 scripts/vocab-freq.py

값은 Zipf 척도 × 10 (60 = 천 단어에 한 번, 30 = 백만 단어에 한 번). 새 단어를 넣을 순서를
정하는 데만 쓰므로 단어를 더한 뒤 다시 돌리면 되고, 빠진 단어가 있어도 앱은 그대로 돈다.
출처와 라이선스는 data/vocab-freq.NOTICE.md.
"""
import glob
import json
import math
import re
from pathlib import Path

from wordfreq import get_frequency_dict, tokenize, zipf_frequency

ROOT = Path(__file__).resolve().parent.parent
KANJI_SHIFT = 5
KANA_STEM = {"う": "っ", "つ": "っ", "る": "っ", "く": "い", "ぐ": "い", "す": "し", "ぬ": "ん", "ぶ": "ん", "む": "ん"}


def bare(word: str) -> str:
    """「グラス(食器)」처럼 구별용 꼬리가 붙은 표제어는 앞부분만."""
    return re.sub(r"[(（〜].*$", "", word) or word


def score(card: dict) -> int:
    word = bare(card["word"])
    group = card.get("verbGroup")
    forms = [word]
    # 동사는 활용된 꼴로 더 많이 쓰인다 — 말뭉치가 자르는 단위(洗っ·食べ)로도 찾는다
    if group == "ichidan" and len(word) > 2:
        forms.append(word[:-1])
    elif group == "godan" and word[-1] in KANA_STEM and len(word) > 1:
        forms.append(word[:-1] + ("っ" if word == "行く" else KANA_STEM[word[-1]]))
    # 여러 낱말로 된 말(気になる·花粉情報)은 낱말 빈도로 어림한 값이라 크게 나온다 — 한 단계 낮춘다
    parts = [t for t in tokenize(word, "ja") if t not in ("する", "お", "ご")]
    if len(parts) > 1:
        best = zipf_frequency(word, "ja") - 1
    else:
        best = max(zipf_frequency(f, "ja") for f in forms)
    return max(0, round(best * 10))


out: dict[str, int] = {}
for path in sorted(glob.glob(str(ROOT / "data/seeds/vocab*.json"))):
    data = json.loads(Path(path).read_text())
    for card in data if isinstance(data, list) else data.get("cards", []):
        out.setdefault(card["word"], score(card))
(ROOT / "data/vocab-freq.json").write_text(
    "{\n" + ",\n".join(f"  {json.dumps(w, ensure_ascii=False)}: {n}" for w, n in sorted(out.items())) + "\n}\n"
)
print(f"{len(out)}개, 빈도 없음 {sum(n == 0 for n in out.values())}개")

# 한자: 그 글자가 든 말의 빈도를 모두 더한다. 단어와 같은 눈금(흔함 50, 중간 42)에 오도록 옮긴다.
total: dict[str, float] = {}
for word, f in get_frequency_dict("ja").items():
    for ch in set(word):
        total[ch] = total.get(ch, 0) + f
kanji = {c["kanji"]: c["jlptLevel"] for p in glob.glob(str(ROOT / "data/seeds/kanji*.json")) for c in json.loads(Path(p).read_text())}
scores = {k: max(0, round(10 * math.log10(total.get(k, 1e-9) * 1e9)) - KANJI_SHIFT) for k in kanji}
(ROOT / "data/kanji-freq.json").write_text(
    "{\n" + ",\n".join(f"  {json.dumps(k, ensure_ascii=False)}: {n}" for k, n in sorted(scores.items())) + "\n}\n"
)
print(f"한자 {len(scores)}자")
