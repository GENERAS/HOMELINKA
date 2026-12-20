export function normalizePhone(raw: string): string {
  return (raw ?? "").replace(/\D/g, "");
}

export function isRwandanPhone(phone: string): boolean {
  return /^07[2389]\d{7}$/.test(phone);
}

export function toWhatsAppNumber(phone: string): string {
  return `250${phone.replace(/^0/, "")}`;
}
