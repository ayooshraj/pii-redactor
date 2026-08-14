# PII Redaction Tool

A Node.js tool that detects and redacts personally identifiable information (PII)
from `.docx` documents, replacing each real value with a consistent fake while
**preserving the original formatting**. Built for the Scaler AI Labs assignment
using the Red Herring Prospectus as the reference document.

---

## What it does

1. Reads a `.docx` and extracts its text.
2. Detects nine categories of PII: **names, emails, phone numbers, SSNs, credit
   cards, IP addresses, dates of birth, PAN, CIN**.
3. Applies a **policy layer** that decides what is genuinely *personal* PII vs.
   *business/public* information.
4. Replaces each real value with a **consistent** fake (the same real value always
   maps to the same fake, so the document stays coherent).
5. Writes a redacted `.docx` with **tables, fonts, and styling intact**.

## Guiding principle

**"Does this identify a specific individual?"** — not "does this match a pattern."
The reference document is a public IPO filing that is mostly business data with
deliberate decoys (corporate inboxes, switchboards, company IDs). The tool
redacts information that identifies a *person* and preserves public business
contact details. This is both the correct privacy stance and the higher-precision
one on this document.

## Approach — the right tool per PII type

- **Structured PII** (emails, phones, SSN, cards, IP, DOB, PAN, CIN) has a fixed
  shape → **regex**. Credit cards are additionally validated with the **Luhn
  checksum** so random 16-digit IDs are not mistaken for cards.
- **Names** have no fixed shape → a layered approach: **roster harvesting** from
  the document's own people-lists + a **self-bootstrapping name gazetteer** +
  **NER** (`compromise`) for prose + precision filters.

Detection is always **separated from the redaction decision** (`policy.js`), so
behaviour is configurable without touching detection.

## Configurable policy (swappable)

At the top of `redact-styled.js`:

```js
const EMAIL_MODE = "named";     // "named" | "all" | "none"
const PHONE_MODE = "personal";  // "personal" | "all" | "none"
```

Redacting *all* emails (or all phones) is a one-line change, because detection
already finds every candidate — only the policy decision changes.

## Project structure

```
detectors.js             email detection
name-detector.js         layered name detection (roster + gazetteer + NER + filters)
structured-detectors.js  phones, SSN, credit cards (Luhn), IP, DOB, PAN, CIN
policy.js                the swappable person-vs-business decisions
replacer.js              consistent fake replacement
redact-styled.js         main pipeline → formatting-preserving redacted .docx
ground-truth.js          hand-labelled answer key (emails)
name-ground-truth.js     hand-labelled answer key (names)
evaluate-emails.js       email precision/recall scorer
evaluate-names.js        name precision/recall scorer
test-structured.js       structured detector unit tests
first-names.json         ~20k global first-names gazetteer
```

## How to run

```
npm install
# place the reference document in this folder as sample.docx
npm start                 # → redacted-styled.docx
```

Evaluation:

```
npm run test:emails
npm run test:names
npm run test:structured
```

## Results (measured on the reference document)

| PII type | Precision | Recall |
|---|---|---|
| Emails | 100% | 100% |
| Names | ~95% | 100% |
| Phones | 100% | 100% |

55 of 57 personal-PII instances redacted; 2 middle-initial names flagged for
manual review (split across formatting runs — see the evaluation report). 100% of
business/public contact information preserved. Full methodology and honest
discussion of generalisation are in `EVALUATION_REPORT.md`.

## Known limitations (documented honestly)

- 2 names split across complex formatting runs are detected but flagged for manual
  review rather than auto-redacted, to avoid corrupting the document XML.
- Numbers are measured on one document; no general accuracy is claimed (see the
  evaluation report).
- SSN / credit card / IP / DOB / PAN detectors are unit-tested on synthetic data,
  as those types do not appear in the reference document.

## Tech

Node.js (ES modules) · `mammoth` (read docx) · `pizzip` (edit docx as zip,
formatting-safe) · `compromise` (NER) · `docx`.
