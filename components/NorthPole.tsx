// The welcome scene: Santa outside his house at the North Pole, elves either side, under a starry sky with an aurora.
// One wide picture (1200x600) that fills the screen from the bottom up: phones see the middle (Santa, the house,
// the nearest elves), wider screens see more of the trees, the signpost and the outer elves.
import Elf from './Elf';
import Santa from './Santa';

const INK = '#2a0a0e', RED = '#c8102e', GOLD = '#f5c542', SNOW = '#f4f8fd', SNOW_SHADE = '#d6e3f2';
const PINE = '#14532f', PINE_DARK = '#0d3d22', WOOD = '#8a3a24', WOOD_DARK = '#6e2c1a', ROOF = '#5a2a1a', GLOW = '#ffd77a';

let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const STARS = Array.from({ length: 70 }, () => ({ x: rnd() * 1200, y: rnd() * 300, r: .7 + rnd() * 1.6, o: .45 + rnd() * .55 }));
const BULBS = ['#f5c542', '#7fe0a0', '#ff6b6b', '#9fd4ff'];

const Tree = ({ x, y, s }: { x: number; y: number; s: number }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x="-6" y="-10" width="12" height="16" fill={WOOD_DARK} />
    <path d="M0 -130 L38 -70 L22 -70 L50 -26 L30 -26 L60 6 L-60 6 L-30 -26 L-50 -26 L-22 -70 L-38 -70 Z" fill={PINE} />
    <path d="M0 -130 L38 -70 L22 -70 L50 -26 L30 -26 L60 6 L0 6 Z" fill={PINE_DARK} opacity=".5" />
    <path d="M0 -130 L14 -108 Q6 -102 0 -106 Q-6 -100 -14 -108 Z M-22 -70 L22 -70 L30 -60 Q14 -54 4 -62 Q-10 -52 -26 -60 Z M-30 -26 L30 -26 L40 -16 Q20 -10 8 -18 Q-12 -8 -38 -16 Z" fill={SNOW} />
  </g>
);

/** an elf on the snow, feet at (x, y), optionally facing left; bounces a little */
const StandingElf = ({ x, y, flip, delay }: { x: number; y: number; flip?: boolean; delay: string }) => (
  <g transform={`translate(${x} ${y}) scale(${flip ? -.72 : .72} .72) translate(-30 -222)`}>
    <g className="hop" style={{ animationDelay: delay }}><Elf /></g>
  </g>
);

export default function NorthPole() {
  return (
    <svg className="np" viewBox="0 0 1200 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="npSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#081633" /><stop offset=".6" stopColor="#1b386b" /><stop offset="1" stopColor="#36598f" />
        </linearGradient>
        <radialGradient id="npWin" cx=".5" cy=".5" r=".7">
          <stop offset="0" stopColor="#fff3c4" /><stop offset="1" stopColor={GLOW} />
        </radialGradient>
      </defs>

      {/* night sky, aurora, stars and moon */}
      <rect width="1200" height="600" fill="url(#npSky)" />
      <path d="M0 120 C200 50 400 170 600 100 S1000 30 1200 110 L1200 160 C1000 100 800 210 600 150 S200 110 0 170 Z" fill="#4fe0a0" opacity=".16" />
      <path d="M0 70 C250 130 450 20 700 80 S1050 140 1200 60 L1200 90 C1050 170 850 60 650 110 S250 70 0 110 Z" fill="#7fd8ff" opacity=".12" />
      <g fill="#fff">{STARS.map((s, i) => <circle key={i} cx={s.x.toFixed(1)} cy={s.y.toFixed(1)} r={s.r.toFixed(2)} opacity={s.o.toFixed(2)} />)}</g>
      <circle cx="985" cy="90" r="30" fill="#fff7d6" /><circle cx="975" cy="82" r="6" fill="#efe4b8" /><circle cx="994" cy="100" r="4" fill="#efe4b8" />

      {/* distant snowy hills and trees */}
      <path d="M0 410 Q150 340 300 395 T600 380 T900 372 T1200 398 V600 H0 Z" fill="#c9d8ec" />
      <Tree x={90} y={440} s={.9} /><Tree x={210} y={455} s={1.15} /><Tree x={990} y={450} s={1.1} /><Tree x={1110} y={440} s={.85} />
      <Tree x={345} y={462} s={.75} /><Tree x={860} y={462} s={.75} />

      {/* the North Pole signpost */}
      <g>
        <rect x="282" y="330" width="16" height="150" fill="#fff" />
        <g fill={RED}>{[336, 360, 384, 408, 432, 456].map(y => <path key={y} d={`M282 ${y} L298 ${y - 8} V${y + 4} L282 ${y + 12} Z`} />)}</g>
        <circle cx="290" cy="324" r="11" fill={GOLD} stroke="#b08a2a" strokeWidth="2" />
        <rect x="236" y="364" width="108" height="34" rx="5" fill="#9b5a2e" stroke={WOOD_DARK} strokeWidth="3" />
        <text x="290" y="387" textAnchor="middle" className="np-sign">NORTH POLE</text>
        <path d="M238 364 Q262 356 290 362 Q318 356 342 364 Q318 368 290 366 Q262 368 238 364 Z" fill={SNOW} />
      </g>

      {/* Santa's house */}
      <g>
        <rect x="680" y="196" width="32" height="80" fill="#9b3b2a" />
        <path d="M680 214 H712 M680 232 H712 M680 250 H712 M696 196 V214 M688 214 V232 M704 232 V250 M696 250 V268" stroke="#6e2c1a" strokeWidth="2" />
        <path d="M676 198 Q696 186 716 198 Q706 204 696 200 Q686 204 676 198 Z" fill={SNOW} />
        <g className="smoke" fill="#dfe6f0">
          <circle cx="700" cy="176" r="10" opacity=".55" /><circle cx="712" cy="150" r="13" opacity=".4" /><circle cx="726" cy="120" r="16" opacity=".28" />
        </g>
        <rect x="470" y="300" width="260" height="175" fill={WOOD} />
        <g stroke={WOOD_DARK} strokeWidth="2">{[314, 328, 342, 356, 370, 384, 398, 412, 426, 440, 454, 468].map(y => <path key={y} d={`M470 ${y} H730`} />)}</g>
        <rect x="470" y="300" width="260" height="175" fill="none" stroke={WOOD_DARK} strokeWidth="4" />
        {/* glowing windows */}
        <g>
          <rect x="488" y="334" width="62" height="52" rx="4" fill="url(#npWin)" stroke={WOOD_DARK} strokeWidth="5" />
          <path d="M519 334 V386 M488 360 H550" stroke={WOOD_DARK} strokeWidth="4" />
          <rect x="650" y="334" width="62" height="52" rx="4" fill="url(#npWin)" stroke={WOOD_DARK} strokeWidth="5" />
          <path d="M681 334 V386 M650 360 H712" stroke={WOOD_DARK} strokeWidth="4" />
          <path d="M484 388 H554 L550 396 H488 Z M646 388 H716 L712 396 H650 Z" fill={SNOW} />
        </g>
        {/* the door, with a wreath */}
        <path d="M568 475 V400 Q568 372 600 372 Q632 372 632 400 V475 Z" fill="#17643a" stroke={WOOD_DARK} strokeWidth="4" />
        <circle cx="618" cy="428" r="3" fill={GOLD} />
        <circle cx="600" cy="396" r="13" fill="none" stroke="#1f8a50" strokeWidth="7" />
        <path d="M596 408 l4 6 l4 -6" fill={RED} />
        {/* roof with snow, icicles and fairy lights */}
        <path d="M444 314 L600 190 L756 314 Z" fill={ROOF} />
        <path d="M432 318 L600 180 L768 318 L752 326 Q726 306 704 322 Q676 302 652 320 Q624 300 600 318 Q576 300 548 320 Q524 302 496 322 Q474 306 448 326 Z" fill={SNOW} />
        <g fill="#e9f2fb">{[470, 520, 575, 630, 690, 735].map(x => <path key={x} d={`M${x} 320 l5 0 l-2.5 14 Z`} />)}</g>
        <path d="M448 326 Q474 316 496 322 Q524 312 548 320 Q576 312 600 318 Q624 312 652 320 Q676 312 704 322 Q726 316 752 326" fill="none" stroke={INK} strokeWidth="1.4" />
        {[456, 482, 510, 538, 566, 594, 622, 650, 678, 706, 734].map((x, i) => <circle key={x} cx={x} cy={322 + (i % 2) * 3} r="4" fill={BULBS[i % 4]} />)}
      </g>

      {/* the snowy ground, with a few drifts and shadows */}
      <path d="M0 470 Q200 452 400 466 T800 462 T1200 468 V600 H0 Z" fill={SNOW} />
      <path d="M0 520 Q300 500 600 515 T1200 512 V600 H0 Z" fill="#eaf1fa" />
      <ellipse cx="600" cy="502" rx="70" ry="9" fill={SNOW_SHADE} />
      {[412, 500, 700, 788].map(x => <ellipse key={x} cx={x} cy={503} rx="30" ry="6" fill={SNOW_SHADE} />)}

      {/* elves either side of Santa: the nearest two fit a phone, the outer two show on wider screens */}
      <StandingElf x={410} y={500} delay="-.15s" />
      <StandingElf x={498} y={502} delay="0s" />
      <StandingElf x={702} y={502} flip delay="-.3s" />
      <StandingElf x={790} y={500} flip delay="-.45s" />

      {/* Santa, waving */}
      <g transform="translate(538 302)">
        <g className="wave">
          <path d="M96 128 Q114 118 121 96" fill="none" stroke={RED} strokeWidth="13" strokeLinecap="round" />
          <ellipse cx="121" cy="95" rx="8.5" ry="5" fill="#fff" transform="rotate(-70 121 95)" />
          <circle cx="123" cy="86" r="6.5" fill={INK} /><ellipse cx="116" cy="88" rx="2.6" ry="3.6" fill={INK} transform="rotate(-40 116 88)" />
        </g>
        <Santa />
      </g>
    </svg>
  );
}
