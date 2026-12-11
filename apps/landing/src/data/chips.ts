// "CAPF AC 2027, also useful for CDS" -> ["CAPF AC 2027", "Also for CDS"]
export const examChips = (exam: string): string[] =>
  exam.split(',').map((part, i) => {
    const t = part.trim().replace(/^also useful for\s+/i, '');
    return i ? `Also for ${t}` : t;
  });
