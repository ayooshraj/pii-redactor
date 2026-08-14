// evaluate-emails.js — measure the email policy against human ground truth.
import mammoth from "mammoth";
import { detectEmails } from "./detectors.js";
import { emailIsPII } from "./policy.js";
import { emailGroundTruth } from "./ground-truth.js";

const { value: text } = await mammoth.extractRawText({ path: "./sample.docx" });
const emails = detectEmails(text);

// Confusion-matrix counters:
let TP = 0, FP = 0, TN = 0, FN = 0;
const mistakes = [];

for (const email of emails) {
  const predicted = emailIsPII(email, "named");   // our tool says PII?
  const actual = emailGroundTruth[email];          // truth says PII?
  if (actual === undefined) continue;              // skip unlabeled

  if (predicted && actual)        TP++;            // correctly redacted
  else if (predicted && !actual){ FP++; mistakes.push(`FP: redacted non-PII  ${email}`); }
  else if (!predicted && actual){ FN++; mistakes.push(`FN: MISSED real PII   ${email}`); }
  else                            TN++;            // correctly kept
}

// The three headline numbers:
const precision = TP / (TP + FP);   // of what we redacted, how much was real PII
const recall    = TP / (TP + FN);   // of all real PII, how much we caught
const accuracy  = (TP + TN) / (TP + TN + FP + FN);

console.log("EMAIL POLICY EVALUATION");
console.log("=".repeat(45));
console.log(`TP (correctly redacted): ${TP}`);
console.log(`TN (correctly kept):     ${TN}`);
console.log(`FP (wrongly redacted):   ${FP}`);
console.log(`FN (missed real PII):    ${FN}`);
console.log("-".repeat(45));
console.log(`Precision: ${(precision*100).toFixed(1)}%`);
console.log(`Recall:    ${(recall*100).toFixed(1)}%`);
console.log(`Accuracy:  ${(accuracy*100).toFixed(1)}%`);
if (mistakes.length) {
  console.log("-".repeat(45));
  console.log("Mistakes to review:");
  mistakes.forEach(m => console.log("  " + m));
}
