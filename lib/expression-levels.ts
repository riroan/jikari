import type { JLPTLevel } from "./types";

/**
 * 표현 카드의 난이도. 카드(DB)에는 레벨 칸이 없어서 여기에 id로 적는다.
 * 문법·어휘의 어려움이 기준이고 말투(반말·존댓말)와는 다른 축이다 — それな는 반말이지만 N3.
 * 적지 않은 카드는 N4 (일상 회화의 가운데).
 */
const BY_LEVEL: Partial<Record<JLPTLevel, string>> = {
  5: `e001 e002 e005 e006 e007 e008 e009 e010 e011 e012 e014 e015 e018 e020 e021 e022 e024 e026 e027 e029
    e032 e036 e037 e039 e040 e044 e055 e060 e066 e077 e079 e087 e095 e104 e109 e110 e113 e129 e130 e138 e140
    e145 e155 e162 e167 e168 e169 e170 e171 e172 e173 e175 e176 e177 e180 e181 e182 e183 e184 e189 e190 e191
    e192 e193 e196 e197 e201 e210 e213 e222 e230 e236 e251 e252 e257 e287 e290 e294 e300 e310 e311 e312 e313
    e316 e320 e329 e344 e351 cc32 ns05 ns07 ns31 ns51 en01 en02 en03 en04 en05 en06 en07 en08 en09 en10 en12
    en13 en14 en15 sv004 sv005 sv008 sv013 sv014 sv015 sv018 sv019 sv021 sv022`,
  3: `e003 e046 e050 e052 e053 e054 e058 e065 e071 e073 e075 e084 e085 e086 e088 e089 e091 e092 e096 e097 e098
    e114 e127 e128 e134 e137 e146 e174 e179 e185 e199 e200 e202 e206 e217 e218 e221 e223 e225 e226 e238 e244
    e255 e262 e265 e267 e268 e272 e273 e274 e276 e278 e283 e284 e285 e289 e295 e296 e298 e302 e303 e314 e325
    e330 e331 e332 e335 e336 e347 cc02 cc04 cc08 cc14 cc17 cc18 cc19 cc25 cc26 cc28 cc40 cc42 cc44 ns01 ns02
    ns04 ns08 ns10 ns11 ns12 ns13 ns15 ns17 ns18 ns20 ns23 ns26 ns27 ns28 ns30 ns32 ns36 ns37 ns41 ns42 ns48
    ns53 sv011 sv016 sv025`,
  2: `e159 e205 e224 e227 e245 e246 e247 e248 e249 e250 e261 e269 e270 e292 e307 e308 e309 e315 e321 e326 e339
    cc46 cc47 ns22 ns29 ns33`,
};

export const EXPRESSION_LEVELS: ReadonlyMap<string, JLPTLevel> = new Map(
  ([5, 3, 2] as const).flatMap((lv) => BY_LEVEL[lv]!.split(/\s+/).map((id) => [id, lv] as const)),
);

export function expressionLevel(id: string): JLPTLevel {
  return EXPRESSION_LEVELS.get(id) ?? 4;
}
