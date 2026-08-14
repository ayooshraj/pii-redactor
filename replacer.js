// replacer.js — turn detected PII into CONSISTENT fake replacements.
// Same real value → same fake value, every time (so the document stays coherent).

// counters so each fake is unique and sequential
const counters = { name: 0, email: 0, phone: 0 };
// memory: real value -> fake value (consistency)
const memory = new Map();

const FAKE_FIRST = ["John","Jane","Peter","Mary","Alex","Sam","Priya","Arjun","Neha","Ravi","Maya","Karan"];
const FAKE_LAST  = ["Doe","Roe","Parker","Smith","Kumar","Sharma","Patel","Rao","Iyer","Nair"];

export function fakeFor(realValue, type) {
  const key = `${type}:${realValue.toLowerCase().trim()}`;
  if (memory.has(key)) return memory.get(key);   // already assigned → reuse

  let fake;
  if (type === "name") {
    const f = FAKE_FIRST[counters.name % FAKE_FIRST.length];
    const l = FAKE_LAST[Math.floor(counters.name / FAKE_FIRST.length) % FAKE_LAST.length];
    fake = `${f} ${l}`;
    counters.name++;
  } else if (type === "email") {
    fake = `person${++counters.email}@example.com`;
  } else if (type === "phone") {
    fake = `+91 90000 ${String(10000 + counters.phone++).slice(-5)}`;
  } else {
    fake = "[REDACTED]";
  }
  memory.set(key, fake);
  return fake;
}

export function resetReplacer() {
  counters.name = counters.email = counters.phone = 0;
  memory.clear();
}
export function getMapping() { return Object.fromEntries(memory); }
