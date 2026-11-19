import { type Address, type Hex, getAddress, isAddress, keccak256, toBytes, zeroAddress } from 'viem';

export type Row = { line: number; address: Address; amount: bigint };
export type LineError = { line: number; kind: 'invalid' | 'duplicate'; message: string };
export type Parsed = { rows: Row[]; errors: LineError[]; skippedHeader: boolean };

const SEPARATOR = /[\s,;]+/;
const DECIMAL = /^(\d+(?:\.\d+)?|\.\d+)(?:[eE]([+-]?\d+))?$/;

/// Rewrites "1.5E+3" (how spreadsheets export big numbers) as "1500", exactly
const expandExponent = (mantissa: string, exponent: number) => {
  const [whole = '', fraction = ''] = mantissa.split('.');
  const digits = (whole + fraction).replace(/^0+(?=\d)/, '');
  const point = whole.length + exponent;
  if (point <= 0) return `0.${'0'.repeat(-point)}${digits}`;
  if (point >= digits.length) return digits + '0'.repeat(point - digits.length);
  return `${digits.slice(0, point)}.${digits.slice(point)}`;
};

/// Parses a human amount like "12.5" or "1.5E+3" into base units, or explains why it can't
export const parseAmount = (text: string, decimals: number): { value: bigint } | { error: string } => {
  const match = DECIMAL.exec(text);
  if (!match) return { error: `"${text}" is not a number` };
  const plain = match[2] === undefined ? match[1]! : expandExponent(match[1]!, Number(match[2]));
  const [whole = '', fraction = ''] = plain.split('.');
  if (fraction.length > decimals) {
    return { error: decimals === 0 ? 'Whole numbers only for this token' : `At most ${decimals} decimal places` };
  }
  const value = BigInt((whole || '0') + fraction.padEnd(decimals, '0'));
  if (value === 0n) return { error: 'Amount must be more than zero' };
  return { value };
};

/// One recipient per line: an address, then an amount, separated by a comma, semicolon, tab or spaces.
/// A first line without an address is treated as a CSV header and skipped.
export const parseRecipients = (text: string, decimals: number): Parsed => {
  const rows: Row[] = [];
  const errors: LineError[] = [];
  const firstLine = new Map<string, number>();
  let skippedHeader = false;

  text.split(/\r?\n/).forEach((raw, i) => {
    const line = i + 1;
    const trimmed = raw.trim();
    if (!trimmed) return;
    const [addressText = '', amountText, ...rest] = trimmed.split(SEPARATOR);

    if (line === 1 && !addressText.startsWith('0x') && /[a-z]/i.test(addressText)) {
      skippedHeader = true;
      return;
    }
    if (!isAddress(addressText, { strict: false })) {
      errors.push({ line, kind: 'invalid', message: `"${short(addressText)}" is not a wallet address` });
      return;
    }
    if (!isAddress(addressText, { strict: true })) {
      errors.push({ line, kind: 'invalid', message: 'Address checksum is wrong, so it may contain a typo' });
      return;
    }
    const address = getAddress(addressText);
    if (address === zeroAddress) {
      errors.push({ line, kind: 'invalid', message: 'The zero address burns whatever it receives' });
      return;
    }
    if (amountText === undefined) {
      errors.push({ line, kind: 'invalid', message: 'Amount is missing' });
      return;
    }
    if (rest.length) {
      errors.push({ line, kind: 'invalid', message: 'Expected an address and an amount only' });
      return;
    }
    const amount = parseAmount(amountText, decimals);
    if ('error' in amount) {
      errors.push({ line, kind: 'invalid', message: amount.error });
      return;
    }
    const seen = firstLine.get(address.toLowerCase());
    if (seen !== undefined) {
      errors.push({ line, kind: 'duplicate', message: `Same address as line ${seen}` });
    } else {
      firstLine.set(address.toLowerCase(), line);
    }
    rows.push({ line, address, amount: amount.value });
  });

  return { rows, errors, skippedHeader };
};

/// Removes the given 1-based lines from the list
export const removeLines = (text: string, lines: Set<number>) =>
  text
    .split(/\r?\n/)
    .filter((_, i) => !lines.has(i + 1))
    .join('\n');

/// Short hash of the exact list, so co-signers can check they reviewed the same one
export const fingerprint = (rows: { address: Address; amount: bigint }[]): Hex =>
  keccak256(toBytes(rows.map((r) => `${r.address.toLowerCase()},${r.amount}`).join('\n'))).slice(0, 18) as Hex;

/// Rewrites the list with each duplicate address summed into its first line
export const mergeDuplicates = (rows: Row[], format: (amount: bigint) => string): string => {
  const merged = new Map<string, { address: Address; amount: bigint }>();
  for (const row of rows) {
    const key = row.address.toLowerCase();
    const existing = merged.get(key);
    if (existing) existing.amount += row.amount;
    else merged.set(key, { address: row.address, amount: row.amount });
  }
  return [...merged.values()].map((r) => `${r.address}, ${format(r.amount)}`).join('\n');
};

export const sumRows = (rows: { amount: bigint }[]) => rows.reduce((total, row) => total + row.amount, 0n);

const short = (text: string) => (text.length > 18 ? `${text.slice(0, 10)}…${text.slice(-6)}` : text);
