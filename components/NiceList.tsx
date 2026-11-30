// The ending, shown over the route: the lad from the last pub, pint aloft, with a delighted Santa writing
// "You" onto the nice list and elves bouncing round them. The Stage adds .play when the card appears, which starts the writing;
// without it (or with reduced motion) everything shows in its finished state.
import Drinker from './Drinker';
import Elf from './Elf';
import Santa from './Santa';

const INK = '#2a0a0e', RED = '#c8102e', PAPER = '#fff7ec', GREEN = '#17643a', GOLD = '#f5c542';

/** an elf scaled into the scene, feet on y = 200 at centre x, optionally facing left */
const SceneElf = ({ x, flip, delay }: { x: number; flip?: boolean; delay: string }) => (
  <g transform={`translate(${x} 200) scale(${flip ? -.7 : .7} .7) translate(-30 -222)`}>
    <g className="hop" style={{ animationDelay: delay }}><Elf /></g>
  </g>
);

export default function NiceList() {
  return (
    <svg className="scene" viewBox="0 0 400 200" role="img" aria-label="Santa, beaming, adds you to the nice list while the elves cheer the lad from the last pub">
      {/* party sparkle */}
      <g fill={GOLD}>
        <path d="M188 18 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3 Z" />
        <path d="M330 30 l2 6 6 2 -6 2 -2 6 -2 -6 -6 -2 6 -2 Z" />
        <path d="M262 8 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2 Z" />
        <circle cx="300" cy="62" r="2.5" /><circle cx="176" cy="54" r="2" /><circle cx="378" cy="88" r="2" />
      </g>

      {/* Santa, beaming */}
      <Santa />

      {/* Santa's writing arm reaches round behind the list */}
      <path d="M96 128 Q130 150 166 176" fill="none" stroke={RED} strokeWidth="12" strokeLinecap="round" />

      {/* the nice list, hanging from its roll */}
      <g>
        <path d="M100 98 H166 V186 Q150 194 133 186 Q116 178 100 186 Z" fill={PAPER} stroke="#d8c39a" strokeWidth="1.5" />
        <rect x="96" y="91" width="74" height="10" rx="5" fill="#ecd9b0" stroke="#c9ae7c" strokeWidth="1.2" />
        <text x="133" y="115" textAnchor="middle" className="nl-h">NICE LIST</text>
        <g className="nl">
          <text x="106" y="131">Rudolph</text><path d="M151 126 l3 4 7 -8" />
          <text x="106" y="145">Mrs Claus</text><path d="M151 140 l3 4 7 -8" />
          <text x="106" y="159">The elves</text><path d="M151 154 l3 4 7 -8" />
        </g>
        <clipPath id="nlWrite"><rect className="wr" x="104" y="164" width="44" height="14" /></clipPath>
        <text x="106" y="174" className="nl-new" clipPath="url(#nlWrite)">You</text>
        <path className="tick" d="M144 168 l4 5 l9 -11" fill="none" stroke={GREEN} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
      </g>

      {/* his hand and quill, at the edge of the list */}
      <g className="quill">
        <path d="M157 172 L184 130" stroke="#8a5530" strokeWidth="1.6" />
        <path d="M184 130 Q194 118 188 110 Q178 122 170 150 Q178 140 184 130 Z" fill="#fff" stroke="#c9ae7c" strokeWidth="1" />
        <circle cx="167" cy="176" r="6.5" fill={INK} /><ellipse cx="161" cy="173" rx="2.6" ry="3.6" fill={INK} transform="rotate(-30 161 173)" />
      </g>

      {/* the lad, swaying, pint up */}
      <g transform="translate(122 20)">
        <g className="wob">
          {/* legs: suit trousers, a mud stain, scuffed boots splayed a bit */}
          <rect x="104" y="150" width="16" height="22" fill={RED} /><rect x="128" y="150" width="16" height="22" fill={RED} />
          <ellipse cx="136" cy="163" rx="5" ry="3.5" fill="#5a3418" opacity=".55" />
          <path d="M98 180 V174 Q98 170 102 170 H121 V180 Z M127 180 V170 H146 Q152 170 152 175 V180 Z" fill={INK} transform="rotate(-3 124 175)" />
          <path d="M103 174 h6 M137 174 h5" stroke="#fff" strokeWidth="1.2" opacity=".5" strokeLinecap="round" />
          <Drinker level={11} className="lad" width="180" height="160">
            <path d="M100 124 Q82 112 84 90" fill="none" stroke={RED} strokeWidth="9" strokeLinecap="round" />
            <g transform="translate(86 82) rotate(-12)">
              <path d="M-10 -30 L10 -30 L8 0 L-8 0 Z" fill="#f2a900" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
              <ellipse cx="0" cy="-31" rx="11.5" ry="5" fill="#fff" />
              <path d="M-6.5 -26 L-5 -4" stroke="#fff" strokeWidth="2" opacity=".7" strokeLinecap="round" />
            </g>
            <circle cx="84" cy="90" r="5.5" fill="#f3ad9c" />
          </Drinker>
        </g>
      </g>

      {/* elves all round */}
      <SceneElf x={326} flip delay="-.25s" />
      <SceneElf x={376} flip delay="-.4s" />
    </svg>
  );
}
