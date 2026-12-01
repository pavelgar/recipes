// Word handling for search and tags: splits text into words and gives each
// word keys, so that forms of one word ("peruna", "perunaa", "perunoita";
// "leaf", "leaves") match. Each language has its own rules, and words are
// only compared within a language.

import { englishKeys } from '@/core/words/english'
import { finnishKeys, finnishTagKeys } from '@/core/words/finnish'
import type { Language } from '@/core/quantities/numbers'

export { foldText, splitWords } from '@/core/words/text'

// The keys of a word from splitWords. Two forms are of one word when any of
// their keys are the same.
export function wordKeys(word: string, language: Language): Array<string> {
  return language === 'fi' ? finnishKeys(word) : englishKeys(word)
}

// The keys of a word as the tags' duplicate check reads it: bare, as a
// tag is written, standing alone with no ending after it, so readings
// that assume one don't count (finnishTagKeys explains). English stems
// a word the same either way.
export function tagKeys(word: string, language: Language): Array<string> {
  return language === 'fi' ? finnishTagKeys(word) : englishKeys(word)
}

// Whether two words from splitWords may be forms of one word.
export function sameWord(a: string, b: string, language: Language): boolean {
  if (a === b) return true
  const keys = new Set(wordKeys(a, language))
  return wordKeys(b, language).some((k) => keys.has(k))
}
