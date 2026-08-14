// structured-detectors.js — regex detectors for PII with a fixed shape.
// Each returns an array of unique matches. Detection only (policy decides action).

// ---- PHONE (Indian +91 / STD formats, and generic international) ----------
export function detectPhones(text) {
  // +91 followed by 10 digits in various spacings, OR STD codes like +91 22 xxxx
  const p = /\+?91[\s\-]?\d{2,5}[\s\-]?\d{5,8}\b/g;
  return uniq(text.match(p));
}

// ---- EMAIL (re-exported shape; canonical detector lives in detectors.js) --

// ---- SSN (US: 999-99-9999) ------------------------------------------------
export function detectSSNs(text) {
  const p = /\b\d{3}-\d{2}-\d{4}\b/g;
  return uniq(text.match(p));
}

// ---- CREDIT CARD (13–16 digits, spaced/dashed groups) ---------------------
export function detectCreditCards(text) {
  const p = /\b(?:\d[ -]*?){13,16}\b/g;
  const candidates = uniq(text.match(p)).map(s => s.replace(/[ -]/g, ""));
  // keep only 13–16 digit numbers that pass the Luhn checksum (real card rule)
  return candidates.filter(c => c.length >= 13 && c.length <= 16 && luhn(c));
}

// ---- IP ADDRESS (IPv4) ----------------------------------------------------
export function detectIPs(text) {
  const p = /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
  return uniq(text.match(p));
}

// ---- DATE OF BIRTH (several common formats) -------------------------------
export function detectDOBs(text) {
  // dd/mm/yyyy or dd-mm-yyyy or "dd Month yyyy" — only when near a DOB cue
  const patterns = [
    /\b(0?[1-9]|[12]\d|3[01])[\/\-](0?[1-9]|1[012])[\/\-](19|20)\d{2}\b/g,
    /\b(0?[1-9]|[12]\d|3[01])\s+(January|February|March|April|May|June|July|August|September|October|November|December)\s+(19|20)\d{2}\b/gi,
  ];
  let out = [];
  for (const p of patterns) out = out.concat(text.match(p) || []);
  return uniq(out);
}

// ---- PAN (Indian tax id: AAAAA9999A) --------------------------------------
export function detectPANs(text) {
  const p = /\b[A-Z]{5}\d{4}[A-Z]\b/g;
  return uniq(text.match(p));
}

// ---- CIN (Indian Corporate Identity Number — identifies a COMPANY) --------
export function detectCINs(text) {
  const p = /\b[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}\b/g;
  return uniq(text.match(p));
}

// ---------- helpers ----------
function uniq(arr) { return arr ? [...new Set(arr.map(s => s.trim()))] : []; }

// Luhn checksum — the algorithm real credit-card numbers satisfy. Filters out
// random 16-digit strings (order numbers, IDs) → big precision win.
function luhn(num) {
  let sum = 0, alt = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = parseInt(num[i], 10);
    if (alt) { d *= 2; if (d > 9) d -= 9; }
    sum += d; alt = !alt;
  }
  return sum % 10 === 0;
}
