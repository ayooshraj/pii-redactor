// name-detector.js — roster-first, self-bootstrapping name detection.
//
// STRATEGY (defensible + generalizes per-document):
//   1. Harvest people from the document's own AUTHORITATIVE structures:
//        - "Contact Person: X" / "Compliance Officer: X"
//        - the Individual Promoters sentence
//        - "Name | Designation" table rows
//      These are where a document formally declares its people.
//   2. BOOTSTRAP a name gazetteer from those harvested people (learn "Kushal",
//      "Rakhi", "Sarthak" from THIS document) + a global first-names list.
//   3. Use NER + the bootstrapped gazetteer to catch stragglers in prose.
//   4. PRECISION filter (STOP_WORDS) rejects corporate/legal/address phrases
//      throughout, so "Kushal Motors" or "Family Trust" never slip in.
import nlp from "compromise";
import { readFileSync } from "fs";

const GLOBAL_FIRST_NAMES = new Set(
  JSON.parse(readFileSync(new URL("./first-names.json", import.meta.url)))
);

const STOP_WORDS = new Set([
  "limited","ltd","private","pvt","company","companies","bank","offer","equity",
  "shares","share","board","committee","act","regulations","regulation","stock",
  "exchange","exchanges","national","corporate","office","group","fund","funds",
  "capital","investor","investors","institutional","retail","promoter","promoters",
  "prospectus","securities","depository","payment","payments","insurance","mutual",
  "financial","finance","income","revenue","total","net","gross","asset","assets",
  "product","products","industrial","industry","market","price","policy","scheme",
  "authority","government","department","standard","standards","services","service",
  "management","development","energy","power","system","systems","data","period",
  "date","number","terms","term","description","section","chapter","india",
  "indian","state","central","union","united","kingdom","states","dollar","dollars",
  "rupees","trust","foundation","motors","electricals","wealth","registrar","law",
  "counsel","syndicate","underwriters","underwriting","escrow","bidder","bidders",
  "anchor","allotment","application","form","forms","account","accounts","centre",
  "centres","banks","broker","brokers","members","agreement","proceeds","portion",
  "chakan","pune","mumbai","maharashtra","taluka","village","road","marg","complex",
  "tower","floor","building","facility","area","plot","street","nagar","branch",
  "hospital","apartment","society","house","chambers","website","email","telephone",
  "director","directors","chairman","managing","executive","officer","secretary",
  "compliance","chief","manager","auditor","auditors","independent","whole","joint",
  "wheelers","conditioning","combustion","voltage","tension","battery","storage",
  "restaurants","transformer","corporation","associates","copper","metal","wires",
  "winding","magnet","conductors","research","report","analytics","technical","hotel",
  "family","selling","shareholder","shareholders","hering","herring","draft",
]);

export function detectNames(text) {
  // ---- 1. harvest authoritative people, and bootstrap the gazetteer ----
  const rosterPeople = new Set();
  const learnedNameTokens = new Set();

  const addPerson = raw => {
    const disp = clean(raw);
    if (looksNameShaped(disp)) {
      rosterPeople.add(disp);
      disp.toLowerCase().split(" ").forEach(t => { if (t.length > 1) learnedNameTokens.add(t); });
    }
  };

  // Contact Person / Compliance Officer: <Name>, ...
  for (const m of text.matchAll(/(?:Contact Person|Compliance Officer)\s*[:\-]?\s*([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z.]+){1,3})/g))
    addPerson(m[1]);

  // Individual Promoters <A, B, C and D> — split, drop non-person entities via STOP_WORDS
  const pm = text.match(/Individual Promoters?\s+([^.]*?)\.(?:\s|$)/i);
  if (pm) pm[1].split(/,|\band\b/).forEach(addPerson);

  // "Name | Designation" style rows: a name followed by a known designation word
  for (const m of text.matchAll(/([A-Z][a-zA-Z]+(?:\s+[A-Z][a-zA-Z.]+){1,3})\s*[,|]\s*(?:Chairman|Managing Director|Director|Whole|Chief|Company Secretary|Independent Director)/g))
    addPerson(m[1]);

  // ---- 2. NER candidates from prose ----
  const nerCands = nlp(text).people().out("array").map(clean).filter(Boolean);

  // ---- 3. broad Title-case net (precision filter will clean it) ----
  const titleCands = [];
  for (const m of text.matchAll(/\b([A-Z][a-z]+(?:\s+[A-Z]\.?)?(?:\s+[A-Z][a-z]+){1,2})\b/g))
    titleCands.push(clean(m[1]));

  // ---- 4. validate everything ----
  const gazetteer = learnedNameTokens;   // document-learned name parts
  const out = new Set(rosterPeople);      // roster people are trusted

  for (const cand of [...nerCands, ...titleCands]) {
    if (isRealName(cand, gazetteer)) out.add(cand);
  }
  return dedupe([...out]);
}

function clean(name) {
  let out = String(name).replace(/[*^&,.\t]+/g, " ").replace(/\s+/g, " ").trim();
  return trimStopEdges(out);
}

// Drop leading/trailing tokens that are corporate/label words so a name doesn't
// bleed into an adjacent field, e.g. "Prakash Boricha SEBI Registration" -> "Prakash Boricha".
const EDGE_STOP = new Set([
  "sebi","registration","no","address","website","email","telephone","tel",
  "fax","designation","name","details","particulars","date","pin","code",
]);
function trimStopEdges(s) {
  let t = s.split(" ").filter(Boolean);
  while (t.length && EDGE_STOP.has(t[t.length-1].toLowerCase())) t.pop();
  while (t.length && EDGE_STOP.has(t[0].toLowerCase())) t.shift();
  return t.join(" ");
}

function looksNameShaped(s) {
  const t = s.split(" ").filter(Boolean);
  if (t.length < 2 || t.length > 4) return false;
  if (!t.every(x => /^[A-Za-z]{2,}$/.test(x) || /^[A-Z]$/.test(x))) return false;
  if (t.map(x => x.toLowerCase()).some(x => STOP_WORDS.has(x))) return false;
  return t.filter(x => x.length >= 2).length >= 2;
}

function isRealName(cand, gazetteer) {
  const tokens = cand.split(" ").filter(Boolean);
  if (tokens.length < 2 || tokens.length > 4) return false;
  if (!tokens.every(t => /^[A-Za-z]{2,}$/.test(t) || /^[A-Z]$/.test(t))) return false;
  const lower = tokens.map(t => t.toLowerCase());
  if (lower.some(t => STOP_WORDS.has(t))) return false;        // precision
  // reject all-caps abbreviations (PAT, RES, LT, EBITDA) — names aren't ALL-CAPS here
  if (tokens.some(t => t.length >= 2 && t.length <= 5 && t === t.toUpperCase() && /^[A-Z]+$/.test(t))) return false;
  if (tokens.filter(t => t.length >= 2).length < 2) return false;
  // recall: accept if first token is a known name (global OR document-learned)
  const known = GLOBAL_FIRST_NAMES.has(lower[0]) || gazetteer.has(lower[0]) || gazetteer.has(lower[lower.length-1]);
  return known;
}

function dedupe(names) {
  const uniq = [...new Set(names)];
  return uniq.filter(n => {
    const nl = n.toLowerCase();
    return !uniq.some(o => o !== n && o.toLowerCase().includes(nl) && o.length > n.length);
  });
}
