// Hitung kode berikutnya dari daftar kode ber-prefix, mis. PRD-01 -> PRD-05.
// Mengabaikan kode yang tidak cocok format "<PREFIX>-<angka>".
export function nextCode(prefix: string, existing: string[], pad = 2): string {
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  let max = 0;
  for (const code of existing) {
    const m = code.match(re);
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  }
  return `${prefix}-${String(max + 1).padStart(pad, "0")}`;
}
