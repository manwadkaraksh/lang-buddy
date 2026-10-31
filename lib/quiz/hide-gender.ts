/**
 * The English meaning of a saved noun sometimes carries a gender marker, such as "teacher (f)" or "doctor (m/f)". Shown under an
 * "Which article goes with ...?" question that marker is the answer, so it is removed from any English line shown before the
 * learner answers. Only markers in brackets are removed: the meaning itself ("female teacher") is left as it is.
 */
const GENDER_MARK = /\s*[([]\s*(?:m|f|n|m\s*\/\s*f|f\s*\/\s*m|masc(?:uline)?\.?|fem(?:inine)?\.?|neut(?:er)?\.?|male|female)\s*[)\]]/gi;

export function hideGender(english: string): string {
  return english.replace(GENDER_MARK, "").replace(/\s{2,}/g, " ").replace(/\s+([,;.])/g, "$1").trim();
}
