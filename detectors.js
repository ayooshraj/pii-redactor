// detectors.js — finds PII in text. Detection ONLY. It does not decide what to
// redact — that's the policy layer's job (kept separate on purpose).

// ---------------------------------------------------------------------------
// EMAIL DETECTOR
// ---------------------------------------------------------------------------
// Regex, explained piece by piece:
//   [a-zA-Z0-9._%+-]+   one or more "local part" chars (before the @)
//   @                    a literal @
//   [a-zA-Z0-9.-]+       the domain name (after @, before the dot)
//   \.                   a literal dot
//   [a-zA-Z]{2,}         the TLD: 2+ letters (com, in, co, org...)
//   g flag               "global" = find ALL matches, not just the first
export function detectEmails(text) {
  const emailPattern = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
  const matches = text.match(emailPattern) || [];   // match() returns null if none
  // de-duplicate: the same email can appear many times in the doc
  return [...new Set(matches)];
}
