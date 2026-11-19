import { StampMark } from './Logo';

/// One sender fanning out to many recipients: packets fly along dashed routes once on load
/// and each tag is checked off as its packet lands. Decorative, so hidden from assistive tech.
const RECIPIENTS = [
  { address: '0x8f3e…a21c', amount: '250' },
  { address: '0x1b7d…09fe', amount: '120.5' },
  { address: '0xc44a…7b31', amount: '75' },
  { address: '0x5e90…d4c8', amount: '1,000' },
  { address: '0x2a6f…e815', amount: '42' },
  { address: '0x93cb…1f07', amount: '310' },
];

const ORIGIN = { x: 100, y: 176 };
const CHIP_X = 318;
const FLIGHT = 1.1;
const rowY = (i: number) => 22 + i * 56;
const route = (i: number) => {
  const y = rowY(i) + 18;
  return `M${ORIGIN.x} ${ORIGIN.y} C ${ORIGIN.x + 110} ${ORIGIN.y}, ${CHIP_X - 120} ${y}, ${CHIP_X} ${y}`;
};
const launch = (i: number) => 0.4 + i * 0.16;

export const FlightPaths = () => (
  <svg viewBox="0 0 520 352" className="flight ml-auto block w-full max-w-[520px] overflow-visible" aria-hidden>
    {RECIPIENTS.map((_, i) => (
      <path key={i} d={route(i)} className="flight-route" />
    ))}
    {RECIPIENTS.map((r, i) => (
      <g key={r.address} transform={`translate(${CHIP_X} ${rowY(i)})`}>
        <g className="flight-chip" style={{ animationDelay: `${launch(i)}s` }}>
          <rect width="196" height="36" className="flight-chip-box" />
          <text x="12" y="23" className="flight-chip-address">
            {r.address}
          </text>
          <text x="152" y="23" textAnchor="end" className="flight-chip-amount">
            {r.amount}
          </text>
          <g className="flight-check" style={{ animationDelay: `${launch(i) + FLIGHT}s` }}>
            <circle cx="177" cy="18" r="9" />
            <path d="M172.5 18.2l3 3 6-6.4" />
          </g>
        </g>
      </g>
    ))}
    {RECIPIENTS.map((_, i) => (
      <circle key={i} r="4.5" className="flight-packet" opacity="0">
        <animateMotion path={route(i)} begin={`${launch(i)}s`} dur={`${FLIGHT}s`} fill="freeze" calcMode="spline" keyTimes="0;1" keySplines="0.45 0 0.2 1" />
        <animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.08;0.85;1" begin={`${launch(i)}s`} dur={`${FLIGHT}s`} fill="freeze" />
      </circle>
    ))}
    <g transform={`translate(${ORIGIN.x - 76} ${ORIGIN.y - 38})`} className="flight-origin">
      <StampMark size={76} />
    </g>
  </svg>
);
