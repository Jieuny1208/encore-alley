type Pair = "을/를" | "이/가" | "은/는" | "과/와" | "으로/로";

/** 낱말 끝 글자의 받침에 맞는 조사를 붙인다. josa("다락", "을/를") → "다락을", josa("봉피양", "으로/로") → "봉피양으로" */
export function josa(word: string, pair: Pair): string {
  const [withFinal, without] = pair.split("/");
  const ch = word.trim().replace(/[)\]」』"'.\s]+$/, "").slice(-1);
  const code = ch.charCodeAt(0);
  let final = false;
  let rieul = false;
  if (code >= 0xac00 && code <= 0xd7a3) {
    const j = (code - 0xac00) % 28;
    final = j !== 0;
    rieul = j === 8;
  } else if (/[0-9]/.test(ch)) {
    final = "013678".includes(ch); // 영 일 삼 육 칠 팔
    rieul = "178".includes(ch);
  } else if (/[a-z]/i.test(ch)) {
    final = /[lmnr]/i.test(ch);
    rieul = /[lr]/i.test(ch);
  }
  // 「으로/로」는 ㄹ 받침 뒤에도 「로」를 쓴다
  const useFinal = pair === "으로/로" ? final && !rieul : final;
  return word + (useFinal ? withFinal : without);
}
