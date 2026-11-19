// Writes public/favicon.svg from the same geometry as StampMark in src/components/Logo.tsx
import { writeFileSync } from 'fs';

const PERFORATIONS = [8, 16, 24];
const CORNER = { x: 29, y: 3 };
const band = (from, to) =>
  `${CORNER.x - to},${CORNER.y} ${CORNER.x - from},${CORNER.y} ${CORNER.x},${CORNER.y + from} ${CORNER.x},${CORNER.y + to}`;
const STRIPES = [
  [band(0, 4.5), '#E03A3E'],
  [band(4.5, 6.5), '#FFFFFF'],
  [band(6.5, 9.5), '#E03A3E'],
];
const D_PATH = 'M9 8.5h6a7.5 7.5 0 0 1 0 15H9zM12.75 12.25v7.5h2.25a3.75 3.75 0 0 0 0-7.5z';

const holes = PERFORATIONS.map(
  (p) => `<circle cx="${p}" cy="0" r="2.4"/><circle cx="${p}" cy="32" r="2.4"/><circle cx="0" cy="${p}" r="2.4"/><circle cx="32" cy="${p}" r="2.4"/>`,
).join('');

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
<defs><mask id="p"><rect width="32" height="32" fill="#fff"/><g fill="#000">${holes}</g></mask></defs>
<g mask="url(#p)"><rect width="32" height="32" fill="#2340C8"/>${STRIPES.map(([pts, fill]) => `<polygon points="${pts}" fill="${fill}"/>`).join('')}</g>
<path d="${D_PATH}" fill="#fff" fill-rule="evenodd"/>
</svg>
`;
writeFileSync(new URL('../public/favicon.svg', import.meta.url), svg);
