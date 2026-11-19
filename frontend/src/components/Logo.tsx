/// A perforated postage stamp with a bold D and an airmail stripe across its corner.
/// public/favicon.svg is the same drawing — regenerate it with `node scripts/favicon.mjs`.
/// Three large notches per side keep the perforation readable down to 16px.
export const PERFORATIONS = [8, 16, 24];

/// Airmail stripe bands across the top-right corner, as distances from that corner
const CORNER = { x: 29, y: 3 };
const band = (from: number, to: number) =>
  `${CORNER.x - to},${CORNER.y} ${CORNER.x - from},${CORNER.y} ${CORNER.x},${CORNER.y + from} ${CORNER.x},${CORNER.y + to}`;
export const STRIPES = [
  { points: band(0, 4.5), fill: '#E03A3E' },
  { points: band(4.5, 6.5), fill: '#FFFFFF' },
  { points: band(6.5, 9.5), fill: '#E03A3E' },
];

export const D_PATH = 'M9 8.5h6a7.5 7.5 0 0 1 0 15H9zM12.75 12.25v7.5h2.25a3.75 3.75 0 0 0 0-7.5z';

export const StampMark = ({ size = 32, title }: { size?: number; title?: string }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" role={title ? 'img' : undefined} aria-hidden={!title} aria-label={title}>
    <defs>
      <mask id="stamp-perforations">
        <rect width="32" height="32" fill="#fff" />
        {PERFORATIONS.map((p) => (
          <g key={p} fill="#000">
            <circle cx={p} cy="0" r="2.4" />
            <circle cx={p} cy="32" r="2.4" />
            <circle cx="0" cy={p} r="2.4" />
            <circle cx="32" cy={p} r="2.4" />
          </g>
        ))}
      </mask>
    </defs>
    <g mask="url(#stamp-perforations)">
      <rect width="32" height="32" fill="#2340C8" />
      {STRIPES.map((s) => (
        <polygon key={s.points} points={s.points} fill={s.fill} />
      ))}
    </g>
    <path d={D_PATH} fill="#fff" fillRule="evenodd" />
  </svg>
);

export const Logo = () => (
  <span className="flex items-center gap-2.5">
    <StampMark size={30} />
    <span className="label-type text-[1rem] text-ink sm:text-[1.15rem]">DaoSender</span>
  </span>
);
