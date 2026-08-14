// name-ground-truth.js — the REAL people in sample.docx (human-verified from the
// document text: promoters, contact persons, bank signatories named in prose).
// These are the names that SHOULD be detected. Used to measure recall.
export const realNames = [
  "Kushal Subbayya Hegde",
  "Pushpa Kushal Hegde",
  "Rajesh Kushal Hegde",
  "Rohit Kushal Hegde",
  "Rakhi Girija Shetty",
  "Sarthak Malvadkar",
  "Narayana B Shetty",
  "Dinesh Hirachand Munot",
  "Ganesh Prasad",
  "Prakash Boricha",
  "Ashish Mathew Pulloor",
];
// Known JUNK that must NOT be detected (used to measure precision):
export const knownJunk = [
  "PAT", "BESS", "Director General", "PAT Margin", "PAT CAGR", "LT", "RES",
];
