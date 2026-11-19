import { formatUnits } from 'viem';

/// Formats base units for display, grouping thousands and trimming to `maxFraction` decimals.
/// Amounts below that precision keep two significant digits, so a dust payment never reads as zero.
export const formatAmount = (value: bigint, decimals: number, maxFraction = 4): string => {
  const [whole = '0', fraction = ''] = formatUnits(value, decimals).split('.');
  const grouped = BigInt(whole).toLocaleString('en-US');
  let trimmed = fraction.slice(0, maxFraction).replace(/0+$/, '');
  if (!trimmed && whole === '0' && fraction) {
    const firstDigit = fraction.search(/[1-9]/);
    trimmed = fraction.slice(0, firstDigit + 2).replace(/0+$/, '');
  }
  return trimmed ? `${grouped}.${trimmed}` : grouped;
};

/// Short form for lists: dust below a millionth of a unit reads as "<0.000001", not a row of zeros.
/// Use formatAmount wherever the exact value matters (review, receipts).
export const formatCompact = (value: bigint, decimals: number): string =>
  value > 0n && decimals > 6 && value < 10n ** BigInt(decimals - 6) ? '<0.000001' : formatAmount(value, decimals);

/// Exact amount for round-tripping through the recipients editor
export const formatExact = (value: bigint, decimals: number) => formatUnits(value, decimals);

export const shortAddress = (address: string) => `${address.slice(0, 6)}…${address.slice(-4)}`;

export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('en-US')} ${count === 1 ? one : many}`;
