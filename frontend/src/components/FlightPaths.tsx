import { StampMark } from './Logo';

/// One sender fanning out to many recipients: packets fly along dashed routes once on load and
/// each tag is checked off as its packet lands. The names are plainly illustrative, so the checks
/// can't be mistaken for real payments. Decorative, so hidden from assistive tech.
const RECIPIENTS = [
  { name: 'ana.eth', amount: '250 USDC' },
  { name: 'kofi.eth', amount: '120 USDC' },
  { name: 'mei.eth', amount: '75 USDC' },
  { name: 'liam.eth', amount: '500 USDC' },
  { name: 'zara.eth', amount: '42 USDC' },
  { name: 'noah.eth', amount: '310 USDC' },
];

type Layout = { width: number; height: number; count: number; stamp: number; chipX: number; chipW: number; rowGap: number };
const FULL: Layout = { width: 520, height: 352, count: 6, stamp: 76, chipX: 300, chipW: 214, rowGap: 56 };
const COMPACT: Layout = { width: 360, height: 156, count: 3, stamp: 56, chipX: 150, chipW: 206, rowGap: 52 };
const FLIGHT = 1.1;
const launch = (i: number) => 0.4 + i * 0.16;

export const FlightPaths = ({ compact = false }: { compact?: boolean }) => {
  const l = compact ? COMPACT : FULL;
  const rows = RECIPIENTS.slice(0, l.count);
  const top = (l.height - (l.count - 1) * l.rowGap - 36) / 2;
  const rowY = (i: number) => top + i * l.rowGap;
  const stampX = 8;
  const stampY = l.height / 2 - l.stamp / 2;
  // Routes leave from points spread along the stamp's right edge, so they don't bunch into a knot
  const route = (i: number) => {
    const fromX = stampX + l.stamp + 10;
    const fromY = l.height / 2 + (i - (l.count - 1) / 2) * (l.stamp / (l.count + 1));
    const toY = rowY(i) + 18;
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
            <rect width={l.chipW} height="36" className="flight-chip-box" />
            <text x="12" y="23" className="flight-chip-name">
              {r.name}
            </text>
            <text x={l.chipW - 34} y="23" textAnchor="end" className="flight-chip-amount">
              {r.amount}
            </text>
            <g className="flight-check" style={{ animationDelay: `${launch(i) + FLIGHT}s` }}>
              <circle cx={l.chipW - 17} cy="18" r="9" />
              <path d={`M${l.chipW - 21.5} 18.2l3 3 6-6.4`} />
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
