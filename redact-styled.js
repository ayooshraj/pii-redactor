// redact-styled.js — STYLE-PRESERVING, formatting-safe redaction.
//
// A .docx is a zip; text lives in word/document.xml as <w:t>…</w:t> nodes, each
// wrapped in its own formatting (<w:rPr>). Word often splits one visible word
// across several runs. We handle that by working on the SEQUENCE of <w:t> text
// nodes: we rebuild the concatenated visible text, do the PII replacement there,
// then write the changed text back into the SAME nodes — only ever editing the
// inner text of <w:t>, never any tag. Formatting is therefore always preserved.
import PizZip from "pizzip";
import { readFileSync, writeFileSync } from "fs";
import mammoth from "mammoth";

import { detectEmails } from "./detectors.js";
import { detectNames } from "./name-detector.js";
import { detectPhones } from "./structured-detectors.js";
import { emailIsPII, phoneIsPII } from "./policy.js";
import { fakeFor, getMapping, resetReplacer } from "./replacer.js";

// ============================================================
// POLICY SWITCHES — flip these (interview!). Detection never changes.
const EMAIL_MODE = "named";     // "named" | "all" | "none"
const PHONE_MODE = "personal";  // "personal" | "all" | "none"
// ============================================================

const INPUT = "./sample.docx";
const OUTPUT = "./redacted-styled.docx";

export async function redactDocx(input = INPUT, output = OUTPUT) {
  resetReplacer();

  const { value: text } = await mammoth.extractRawText({ path: input });

  const swaps = [];
  for (const e of detectEmails(text)) if (emailIsPII(e, EMAIL_MODE)) swaps.push({ real: e, fake: fakeFor(e, "email") });
  for (const n of detectNames(text))                                 swaps.push({ real: n, fake: fakeFor(n, "name") });
  for (const p of detectPhones(text)) if (phoneIsPII(p, PHONE_MODE)) swaps.push({ real: p, fake: fakeFor(p, "phone") });
  swaps.sort((a, b) => b.real.length - a.real.length);

  const zip = new PizZip(readFileSync(input));
  let xml = zip.file("word/document.xml").asText();

  // --- parse out every <w:t> node: keep its open-tag, inner text, positions ---
  const nodes = [];
  const re = /(<w:t\b[^>]*>)([\s\S]*?)(<\/w:t>)/g;
  let m;
  while ((m = re.exec(xml)) !== null) {
    nodes.push({ open: m[1], inner: decodeXml(m[2]), close: m[3],
                 start: m.index, end: re.lastIndex });
  }

  // Build one big string of visible text + an index map back to (node, offset).
  let visible = "";
  const map = []; // map[k] = {node, offset} for visible char k
  nodes.forEach((n, ni) => {
    for (let c = 0; c < n.inner.length; c++) { map.push({ ni, off: c }); }
    visible += n.inner;
  });

  // For each PII string, find EVERY occurrence in the visible text and blank it
  // out across the underlying nodes, injecting the fake into the first node it
  // touches. We edit an array of per-node character arrays, then re-emit.
  const nodeChars = nodes.map(n => n.inner.split(""));
  const counts = { replaced: 0 }; const missed = [];

  for (const { real, fake } of swaps) {
    let idx = visible.indexOf(real), any = false;
    while (idx !== -1) {
      any = true;
      const firstMap = map[idx];
      // clear each source character across nodes
      for (let k = idx; k < idx + real.length; k++) {
        const { ni, off } = map[k];
        nodeChars[ni][off] = "";       // remove original char (tag-safe)
      }
      // put the whole fake into the first character slot of the match
      nodeChars[firstMap.ni][firstMap.off] = fake;
      idx = visible.indexOf(real, idx + real.length);
    }
    if (any) counts.replaced++; else missed.push(real);
  }

  // re-emit: rebuild xml by replacing each node's inner with its new joined text
  let out = "";
  let cursor = 0;
  nodes.forEach((n, ni) => {
    out += xml.slice(cursor, n.start);                     // untouched span (tags etc.)
    out += n.open + encodeXml(nodeChars[ni].join("")) + n.close;
    cursor = n.end;
  });
  out += xml.slice(cursor);
  xml = out;

  zip.file("word/document.xml", xml);
  writeFileSync(output, zip.generate({ type: "nodebuffer", compression: "DEFLATE" }));
  return { total: swaps.length, replaced: counts.replaced, missed, mapping: getMapping() };
}

function decodeXml(s){return s.replace(/&lt;/g,"<").replace(/&gt;/g,">").replace(/&quot;/g,'"').replace(/&apos;/g,"'").replace(/&amp;/g,"&");}
function encodeXml(s){return s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}

const r = await redactDocx();
console.log(`Style-preserving redaction → ${OUTPUT}`);
console.log(`Swaps: ${r.total} | replaced: ${r.replaced} | missed: ${r.missed.length}`);
if (r.missed.length) console.log("  missed:", r.missed.join(" | "));
