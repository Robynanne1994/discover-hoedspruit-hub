import type { Tables } from "@/integrations/supabase/types";

export type AtmBankImage = Tables<"atm_bank_images">;

export function bankImageKey(bank: string) {
  return bank.trim().replace(/\s+/g, " ").toLowerCase();
}

export function uniqueBankNames(rows: { bank: string }[]) {
  const banks = new Map<string, string>();
  for (const row of rows) {
    const key = bankImageKey(row.bank);
    if (key && !banks.has(key)) banks.set(key, row.bank.trim().replace(/\s+/g, " "));
  }
  return [...banks.values()].sort((a, b) => a.localeCompare(b));
}

export function findBankImage(bank: string, images: Pick<AtmBankImage, "bank" | "image_url">[]) {
  const key = bankImageKey(bank);
  return images.find(image => bankImageKey(image.bank) === key);
}

export function atmBankImageStoragePath(url?: string) {
  if (!url) return null;
  const marker = "/storage/v1/object/public/listing-images/";
  const start = url.indexOf(marker);
  if (start < 0) return null;
  const path = url.slice(start + marker.length).split("?")[0];
  if (!path.startsWith("atm-bank-images/")) return null;
  try { return decodeURIComponent(path); } catch { return null; }
}
