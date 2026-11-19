import { describe, expect, it } from 'vitest';
import { getAddress, size } from 'viem';
import { formatAmount, formatCompact } from './format';
import { historyCsv, type Run } from './runs';
import { gasBudgetFor, planBatches, TX_GAS_CAP } from './plan';
import { fingerprint, mergeDuplicates, parseAmount, parseRecipients, removeLines, type Row } from './recipients';
import { type Asset, INITCODE_LIMIT, candidatesFor, deployData, initcodeCapacity } from './senders';

const A = '0x14B953BE515CBB54aECE0Bcb985F2b905c23Cb4a';
const B = '0xbB791cbe0Ba719ED3BfE0e1d2f18c8ae2E1dc024';
const native: Asset = { kind: 'native', symbol: 'ETH', decimals: 18 };
const usdc: Asset = { kind: 'erc20', address: A, symbol: 'USDC', name: 'USD Coin', decimals: 6 };

const rowsOf = (count: number, amount = (i: number) => BigInt(i + 1)): Row[] =>
  Array.from({ length: count }, (_, i) => ({
    line: i + 1,
    address: getAddress(`0x${(i + 1).toString(16).padStart(40, '0')}`),
    amount: amount(i),
  }));

describe('formatAmount', () => {
  it('groups thousands and trims decimals', () => {
    expect(formatAmount(1_234_567_890_000n, 6)).toBe('1,234,567.89');
    expect(formatAmount(10n ** 18n, 18)).toBe('1');
  });

  it('keeps dust visible instead of rounding to zero', () => {
    expect(formatAmount(2n, 18)).toBe('0.000000000000000002');
    expect(formatAmount(123n * 10n ** 9n, 18)).toBe('0.00000012');
    expect(formatAmount(0n, 18)).toBe('0');
  });
});

describe('formatCompact', () => {
  it('shortens dust for lists but leaves normal amounts alone', () => {
    expect(formatCompact(2n, 18)).toBe('<0.000001');
    expect(formatCompact(5n, 6)).toBe('0.000005');
    expect(formatCompact(15n * 10n ** 17n, 18)).toBe('1.5');
    expect(formatCompact(0n, 18)).toBe('0');
  });
});

describe('historyCsv', () => {
  it('writes one row per payment with its batch, status and fingerprint', () => {
    const run: Run = {
      id: 'r1',
      chainId: 8453,
      from: A,
      asset: { kind: 'erc20', address: B, symbol: 'USDC', name: 'USD Coin', decimals: 6 },
      rows: [
        [A, '1500000'],
        [B, '2000000'],
      ],
      batches: [
        { start: 0, end: 1, total: '1500000', status: 'delivered', sendHash: '0xabc' },
        { start: 1, end: 2, total: '2000000', status: 'failed' },
      ],
      createdAt: Date.UTC(2026, 10, 19),
      fingerprint: '0x1234',
    };
    const lines = historyCsv([run]).split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe(`2026-11-19T00:00:00.000Z,"Base",8453,USDC,${B},0x1234,1,${A},1.5,paid,0xabc,https://basescan.org/tx/0xabc`);
    expect(lines[2]).toContain(',2,' + B + ',2,unpaid,,');
  });
});

describe('parseAmount', () => {
  it('converts decimals to base units', () => {
    expect(parseAmount('1.5', 6)).toEqual({ value: 1_500_000n });
    expect(parseAmount('.25', 2)).toEqual({ value: 25n });
    expect(parseAmount('42', 0)).toEqual({ value: 42n });
  });

  it('reads spreadsheet scientific notation exactly', () => {
    expect(parseAmount('1.5E+3', 0)).toEqual({ value: 1500n });
    expect(parseAmount('1e21', 18)).toEqual({ value: 10n ** 39n });
    expect(parseAmount('2.5e-2', 6)).toEqual({ value: 25_000n });
    expect(parseAmount('1.5e-7', 6)).toEqual({ error: 'At most 6 decimal places' });
  });

  it('rejects too many decimals, zero and junk', () => {
    expect(parseAmount('1.1234567', 6)).toEqual({ error: 'At most 6 decimal places' });
    expect(parseAmount('1.5', 0)).toEqual({ error: 'Whole numbers only for this token' });
    expect(parseAmount('0.000', 6)).toEqual({ error: 'Amount must be more than zero' });
    expect('error' in parseAmount('1e', 18)).toBe(true);
    expect('error' in parseAmount('1,000', 18)).toBe(true);
    expect('error' in parseAmount('-1', 18)).toBe(true);
  });
});

describe('parseRecipients', () => {
  it('accepts commas, semicolons, tabs and spaces', () => {
    const { rows, errors } = parseRecipients(`${A},1\n${B};2\n${A.toLowerCase()}\t3\n\n${B}   4`, 0);
    expect(rows.map((r) => r.amount)).toEqual([1n, 2n, 3n, 4n]);
    expect(rows[2]!.address).toBe(A);
    expect(errors.filter((e) => e.kind === 'invalid')).toEqual([]);
  });

  it('skips a CSV header', () => {
    const parsed = parseRecipients(`address,amount\n${A},1`, 0);
    expect(parsed.rows).toHaveLength(1);
    expect(parsed.skippedHeader).toBe(true);
  });

  it('reports problems by line', () => {
    const bad = A.slice(0, 2) + A.slice(2).replace('B', 'b');
    const { errors } = parseRecipients(`${A}\n0x123,1\n${bad},1\n0x0000000000000000000000000000000000000000,1\n${B},1,2`, 18);
    expect(errors.map((e) => e.line)).toEqual([1, 2, 3, 4, 5]);
    expect(errors[0]!.message).toBe('Amount is missing');
    expect(errors[2]!.message).toMatch(/checksum/);
  });

  it('flags duplicates and merges them', () => {
    const { rows, errors } = parseRecipients(`${A},1\n${B},2\n${A.toLowerCase()},3`, 0);
    expect(errors).toEqual([{ line: 3, kind: 'duplicate', message: 'Same address as line 1' }]);
    expect(mergeDuplicates(rows, String)).toBe(`${A}, 4\n${B}, 2`);
  });

  it('removes lines by number', () => {
    expect(removeLines('a\nb\nc\nd', new Set([2, 4]))).toBe('a\nc');
  });

  it('fingerprints the exact list', () => {
    const one = parseRecipients(`${A},1\n${B},2`, 0).rows;
    const same = parseRecipients(`${A.toLowerCase()} 1\n${B};2`, 0).rows;
    const other = parseRecipients(`${A},1\n${B},3`, 0).rows;
    expect(fingerprint(one)).toBe(fingerprint(same));
    expect(fingerprint(one)).not.toBe(fingerprint(other));
    expect(fingerprint(one)).toMatch(/^0x[0-9a-f]{16}$/);
  });
});

describe('senders', () => {
  it('encodes deployments within the initcode limit at capacity', () => {
    for (const asset of [native, usdc]) {
      for (const sameValue of [true, false]) {
        for (const name of candidatesFor(asset, sameValue)) {
          const capacity = initcodeCapacity(name);
          const rows = rowsOf(capacity, () => 5n);
          expect(size(deployData(name, asset, rows))).toBeLessThanOrEqual(INITCODE_LIMIT);
          expect(size(deployData(name, asset, rowsOf(capacity + 1, () => 5n)))).toBeGreaterThan(INITCODE_LIMIT);
        }
      }
    }
  });

  it('matches the capacities measured on the contracts', () => {
    expect(initcodeCapacity('NativeSender')).toBe(749);
    expect(initcodeCapacity('ERC20DirectSenderSameValue')).toBe(1507);
  });
});

describe('planBatches', () => {
  const budget = gasBudgetFor(60_000_000n);

  it('caps the gas budget at the per-transaction limit or most of a small block', () => {
    expect(budget).toBe((TX_GAS_CAP * 9n) / 10n);
    expect(gasBudgetFor(3_000_000n)).toBe(2_400_000n);
  });

  it('keeps small lists in one batch', () => {
    const plan = planBatches(rowsOf(100), native, 38_000n, budget);
    expect(plan.batches).toEqual([{ start: 0, end: 100, total: 5050n, sameValue: false }]);
  });

  it('splits large lists into even batches within the gas budget', () => {
    const plan = planBatches(rowsOf(1000), usdc, 34_500n, budget);
    expect(plan.batches.map((b) => b.end - b.start)).toEqual([334, 333, 333]);
    for (const b of plan.batches) expect(120_000n + BigInt(b.end - b.start) * 34_500n).toBeLessThanOrEqual(budget);
    expect(plan.batches.at(-1)!.end).toBe(1000);
  });

  it('respects the initcode limit when gas allows more', () => {
    const plan = planBatches(rowsOf(2000), usdc, 1_000n, budget);
    const capacity = Math.min(initcodeCapacity('ERC20IndirectSender'), initcodeCapacity('ERC20DirectSender'));
    for (const b of plan.batches) expect(b.end - b.start).toBeLessThanOrEqual(capacity);
  });

  it('marks same-value batches', () => {
    const plan = planBatches(rowsOf(10, () => 7n), native, 38_000n, budget);
    expect(plan.batches[0]!.sameValue).toBe(true);
    expect(plan.batches[0]!.total).toBe(70n);
  });
});
