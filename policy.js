// policy.js — decides WHICH detected items are PII. The SWAPPABLE layer.

// Role/function words. If the local part is built from these, it's a desk,
// not a person. Deny-list approach: explainable and easy to extend.
const ROLE_WORDS = new Set([
  "info","ipo","ipocmg","customercare","customerservice","cs","pro","support",
  "contact","helpdesk","grievance","compliance","secretarial","investors",
  "investor","admin","sales","care","connect","ksh","office","mb","cmg",
  "rm","rm1","rm2","rm3","rm4","rm5","rm6","desk","team","enquiry","enquiries",
]);

// EMAIL POLICY --------------------------------------------------------------
// mode: "named" (default) | "all" | "none"
export function emailIsPII(email, mode = "named") {
  if (mode === "all")  return true;
  if (mode === "none") return false;

  const localPart = email.split("@")[0].toLowerCase();

  // split the local part into word-chunks on dots/underscores/digits
  const chunks = localPart.split(/[._\d]+/).filter(Boolean);
  // e.g. "cs.connect" -> ["cs","connect"]; "rm6.ifbpune" -> ["rm","ifbpune"]

  // RULE 1: if ANY chunk is a known role word → it's a role inbox → not PII.
  const hasRoleWord = chunks.some(c => ROLE_WORDS.has(c));
  if (hasRoleWord) return false;

  // RULE 2: otherwise assume it identifies a person → PII.
  // (Covers firstname.lastname AND single-token names like "ashishmp","hingnetare")
  return true;
}

// PHONE POLICY --------------------------------------------------------------
// Same principle as emails: personal mobile = PII; company switchboard = keep.
// Indian mobiles are 10 digits starting 6-9. Landlines/switchboards use STD
// codes (short area code + longer number, e.g. "+91 22 4009 4400").
export function phoneIsPII(phone, mode = "personal") {
  if (mode === "all")  return true;
  if (mode === "none") return false;

  const digits = phone.replace(/\D/g, "").replace(/^91/, ""); // strip +91
  // a personal mobile: exactly 10 digits, first digit 6-9, no area-code spacing
  const isMobile = /^[6-9]\d{9}$/.test(digits);
  return isMobile;   // only mobiles are personal PII
}

// CIN / COMPANY-ID POLICY ---------------------------------------------------
// A CIN identifies a COMPANY, not a person → not personal PII. Keep by default.
export function cinIsPII(/* cin */ _cin, mode = "business-not-pii") {
  return mode === "all";   // only redact if explicitly told to treat as sensitive
}
