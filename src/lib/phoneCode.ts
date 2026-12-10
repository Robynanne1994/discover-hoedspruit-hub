// A phone or WhatsApp number as it is stored ("+27 15 000 0000") shown as a
// dialling code box and a number box. Only a leading "+" form splits, so a
// number typed without it ("015 000 0000", "Closed") keeps its exact wording in
// the number box and the stored shape the CSV, the admin editor and the listing
// pages already read never changes.

const CODE = /^(\+\d{1,4})(?:[\s\-\.]+(.+))?$/;

export type PhoneParts = { code: string; number: string };

export function splitPhone(raw: string): PhoneParts {
  const t = (raw ?? "").trim();
  const m = t.match(CODE);
  return m ? { code: m[1], number: (m[2] ?? "").trim() } : { code: "", number: t };
}

/** The two boxes back into the one stored value, joined by a single space. */
export function joinPhone(code: string, number: string): string {
  const c = (code ?? "").trim();
  const n = (number ?? "").trim();
  if (!c) return n;
  if (!n) return c;
  return `${c} ${n}`;
}
