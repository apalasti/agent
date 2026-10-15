/** Token counts as Claude shows them: 916, 4.9k, 151.3k, 1M, 1.3M; minus is U+2212. */
export function formatTokens(n: number): string {
  const abs = Math.abs(n);
  const sign = n < 0 ? "\u2212" : "";
  if (abs < 1_000) return `${sign}${Math.round(abs)}`;
  if (abs < 999_950) return `${sign}${oneDecimal(abs / 1_000)}k`;
  return `${sign}${oneDecimal(abs / 1_000_000)}M`;
}

function oneDecimal(value: number): string {
  return String(Math.round(value * 10) / 10);
}
