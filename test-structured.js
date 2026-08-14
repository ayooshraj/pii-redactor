import * as D from "./structured-detectors.js";

const tests = [
  ["Phone",       "Call +91 98765 43210 or +91-20-26234000", D.detectPhones],
  ["SSN",         "SSN: 123-45-6789 on file",                 D.detectSSNs],
  ["CreditCard",  "Card 4111 1111 1111 1111 (Visa test)",     D.detectCreditCards],
  ["IP",          "Server at 192.168.1.1 and 10.0.0.255",     D.detectIPs],
  ["DOB",         "DOB 14/03/2001 or 5 June 1998",            D.detectDOBs],
  ["PAN",         "PAN ABCDE1234F verified",                  D.detectPANs],
  ["CIN",         "CIN U28129PN1979PLC141032",                D.detectCINs],
];

console.log("UNIT TESTS — detectors on synthetic data");
console.log("=".repeat(50));
for (const [name, sample, fn] of tests) {
  const got = fn(sample);
  const pass = got.length > 0;
  console.log(`${pass ? "PASS" : "FAIL"}  ${name.padEnd(11)} → [${got.join(", ")}]`);
}
