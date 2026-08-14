import mammoth from "mammoth";
import { detectNames } from "./name-detector.js";
import { realNames, knownJunk } from "./name-ground-truth.js";

const { value: text } = await mammoth.extractRawText({ path: "./sample.docx" });
const detected = detectNames(text);

console.log("Names detected after cleanup:", detected.length);
console.log("=".repeat(50));
detected.forEach(n => console.log("   ", n));

// normalize for fuzzy compare (case-insensitive, spaces collapsed)
const norm = s => s.toLowerCase().replace(/\s+/g, " ").trim();
const detectedNorm = new Set(detected.map(norm));

// RECALL: how many real people did we catch?
let caught = 0; const missed = [];
for (const real of realNames) {
  // count as caught if any detected name contains or matches it
  const hit = [...detectedNorm].some(d => d.includes(norm(real)) || norm(real).includes(d));
  if (hit) caught++; else missed.push(real);
}
const recall = caught / realNames.length;

// PRECISION (proxy): did any known junk slip through?
let junkLeaked = 0; const leaked = [];
for (const junk of knownJunk) {
  if ([...detectedNorm].some(d => d.includes(norm(junk)))) { junkLeaked++; leaked.push(junk); }
}
// rough precision estimate on the labeled junk set:
const precisionOnJunk = 1 - (junkLeaked / knownJunk.length);

console.log("-".repeat(50));
console.log(`RECALL on real people: ${caught}/${realNames.length} = ${(recall*100).toFixed(1)}%`);
if (missed.length) console.log("  MISSED:", missed.join(" | "));
console.log(`JUNK rejected: ${knownJunk.length - junkLeaked}/${knownJunk.length} = ${(precisionOnJunk*100).toFixed(1)}%`);
if (leaked.length) console.log("  LEAKED junk:", leaked.join(" | "));
