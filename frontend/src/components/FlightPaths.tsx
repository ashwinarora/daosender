import { StampMark } from './Logo';

/// One sender fanning out to many recipients: packets fly along dashed routes once on load and
/// each tag is checked off as its packet lands. Recipients are short 0x addresses, the same form
/// the app accepts, so the picture promises nothing the form can't do. Decorative, so hidden from
/// assistive tech; the finished state is the resting style, so it shows even if animation never runs.
const RECIPIENTS = [
  { name: '0x8f3e…a21c', amount: '250 USDC' },
  { name: '0x1b7d…09fe', amount: '120 USDC' },
  { name: '0xc44a…7b31', amount: '75 USDC' },
  { name: '0x5e90…d4c8', amount: '500 USDC' },
  { name: '0x2a6f…e815', amount: '42 USDC' },
  { name: '0x93cb…1f07', amount: '310 USDC' },
];

const CHIP_H = 44;
type Layout = { width: number; height: number; count: number; stamp: number; chipX: number; chipW: number; rowGap: number };
const FULL: Layout = { width: 540, height: 380, count: 6, stamp: 104, chipX: 290, chipW: 246, rowGap: 64 };
const COMPACT: Layout = { width: 360, height: 168, count: 3, stamp: 64, chipX: 128, chipW: 228, rowGap: 56 };
const FLIGHT = 1.1;
const launch = (i: number) => 0.4 + i * 0.16;

export const FlightPaths = ({ compact = false }: { compact?: boolean }) => {
  const l = compact ? COMPACT : FULL;
  const rows = RECIPIENTS.slice(0, l.count);
  const top = (l.height - (l.count - 1) * l.rowGap - CHIP_H) / 2;
  const rowY = (i: number) => top + i * l.rowGap;
  const stampX = 8;
  const stampY = l.height / 2 - l.stamp / 2;
  // Routes leave from points spread along the stamp's right edge, so they don't bunch into a knot
  const route = (i: number) => {
    const fromX = stampX + l.stamp + 10;
    const fromY = l.height / 2 + (i - (l.count - 1) / 2) * (l.stamp / (l.count + 1));
    const toY = rowY(i) + CHIP_H / 2;
    const span = l.chipX - fromX;
    return `M${fromX} ${fromY} C ${fromX + span * 0.45} ${fromY}, ${l.chipX - span * 0.45} ${toY}, ${l.chipX} ${toY}`;
  };

  return (
    <svg viewBox={`0 0 ${l.width} ${l.height}`} className="flight block w-full overflow-visible" aria-hidden>
      {rows.map((_, i) => (
        <path key={i} d={route(i)} className="flight-route" />
      ))}
      {rows.map((r, i) => (
        <g key={r.name} transform={`translate(${l.chipX} ${rowY(i)})`}>
          <g className="flight-chip" style={{ animationDelay: `${launch(i)}s` }}>
            <rect width={l.chipW} height={CHIP_H} className="flight-chip-box" />
            <text x="14" y="27.5" className="flight-chip-name">
              {r.name}
            </text>
            <text x={l.chipW - 40} y="27.5" textAnchor="end" className="flight-chip-amount">
              {r.amount}
            </text>
            <g className="flight-check" style={{ animationDelay: `${launch(i) + FLIGHT}s` }}>
              <circle cx={l.chipW - 20} cy={CHIP_H / 2} r="10" />
              <path d={`M${l.chipW - 25} ${CHIP_H / 2 + 0.2}l3.3 3.3 6.6-7`} />
            </g>
          </g>
        </g>
      ))}
      {rows.map((_, i) => (
        <circle key={i} r="4.5" className="flight-packet" opacity="0">
          <animateMotion path={route(i)} begin={`${launch(i)}s`} dur={`${FLIGHT}s`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.2 1" />
          <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.85;1" begin={`${launch(i)}s`} dur={`${FLIGHT}s`} fill="freeze" />
        </circle>
      ))}
      <g transform={`translate(${stampX} ${stampY})`}>
        <StampMark size={l.stamp} />
      </g>
    </svg>
  );
};
