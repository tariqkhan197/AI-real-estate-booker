function trim(n: number): string {
  return Number(n.toFixed(2)).toString();
}

/** 38500000 -> "PKR 3.85 Crore", 2500000 -> "PKR 25 Lakh" */
export function formatPrice(pkr: number): string {
  if (pkr >= 10_000_000) return `PKR ${trim(pkr / 10_000_000)} Crore`;
  if (pkr >= 100_000) return `PKR ${trim(pkr / 100_000)} Lakh`;
  return `PKR ${pkr.toLocaleString("en-US")}`;
}

/** 20 -> "1 Kanal", 10 -> "10 Marla" (1 Kanal = 20 Marla) */
export function formatSize(marla: number): string {
  if (marla >= 20 && marla % 20 === 0) return `${marla / 20} Kanal`;
  return `${trim(marla)} Marla`;
}
