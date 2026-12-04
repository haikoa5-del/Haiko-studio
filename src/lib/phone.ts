/** Israeli mobile numbers only, stored as E.164 (+9725XXXXXXXX). */
export function normalizePhone(input: string): string | null {
  let digits = input.replace(/\D/g, "");
  if (digits.startsWith("972")) digits = `0${digits.slice(3)}`;
  if (digits.length === 9 && digits.startsWith("5")) digits = `0${digits}`;
  if (!/^05\d{8}$/.test(digits)) return null;
  return `+972${digits.slice(1)}`;
}

export function formatPhone(e164: string) {
  const digits = e164.replace(/\D/g, "");
  const local = digits.startsWith("972") ? `0${digits.slice(3)}` : digits;
  if (local.length === 10) return `${local.slice(0, 3)}-${local.slice(3)}`;
  return e164;
}

export function whatsappTo(e164: string) {
  return e164.replace(/\D/g, "");
}
