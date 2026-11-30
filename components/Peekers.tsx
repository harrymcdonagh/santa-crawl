// Heads that peek in from the edges of the cracker screen: a little Santa and two elves.
// Each leans in, glances one way then the other (.pupils), and ducks back out; some raise a pint (.beer, shown with
// the peek's .beer class). The Stage picks who, which edge, when, and whether they've brought a drink.
const INK = '#2a0a0e', RED = '#c8102e', SKIN = '#f6c9a8', GREEN = '#17643a', GOLD = '#f5c542';

const Eyes = ({ y, x1, x2 }: { y: number; x1: number; x2: number }) => (
  <>
    <ellipse cx={x1} cy={y} rx="4.6" ry="5.2" fill="#fff" /><ellipse cx={x2} cy={y} rx="4.6" ry="5.2" fill="#fff" />
    <g className="pupils" fill={INK}><circle cx={x1 + .5} cy={y + .5} r="2.6" /><circle cx={x2 + .5} cy={y + .5} r="2.6" /></g>
  </>
);

/** a pint held up beside the head, tipped in a little cheers */
const Pint = () => (
  <g className="beer">
    <g transform="translate(95 88) rotate(-4)">
      <path d="M-13 -36 L13 -36 L10.5 0 L-10.5 0 Z" fill="#f2a900" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M-14 -36 Q-14 -44 -6 -43 Q0 -48 6 -43 Q14 -44 14 -36 Z" fill="#fff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M-7 -30 L-5.5 -6" stroke="#fff" strokeWidth="2.4" opacity=".7" strokeLinecap="round" />
    </g>
    <circle cx="94" cy="88" r="7" fill={SKIN} stroke={INK} strokeWidth="1.2" />
  </g>
);

const SantaHead = () => (
  <svg viewBox="0 0 112 110" aria-hidden="true">
    <circle cx="46" cy="62" r="22" fill={SKIN} />
    <circle cx="33" cy="67" r="4" fill="#f29a9a" /><circle cx="59" cy="67" r="4" fill="#f29a9a" />
    <Eyes y={58} x1={38} x2={54} />
    <path d="M22 64 Q21 100 46 105 Q71 100 70 64 Q61 76 46 76 Q31 76 22 64 Z" fill="#fff" />
    <ellipse cx="40" cy="75" rx="7.5" ry="4" fill="#fff" /><ellipse cx="52" cy="75" rx="7.5" ry="4" fill="#fff" />
    <circle cx="46" cy="70" r="4.2" fill="#e8505b" />
    <path d="M18 46 Q24 8 56 6 Q84 6 94 32 Q82 24 72 28 Q76 38 74 46 Z" fill={RED} />
    <rect x="14" y="39" width="64" height="12" rx="6" fill="#fff" />
    <circle cx="94" cy="34" r="7" fill="#fff" />
    <Pint />
  </svg>
);

const ElfHead = () => (
  <svg viewBox="0 0 112 110" aria-hidden="true">
    <path d="M28 66 L6 50 L28 76 Z M64 66 L86 50 L64 76 Z" fill="#f2bf9c" />
    <circle cx="46" cy="68" r="21" fill={SKIN} />
    <circle cx="34" cy="76" r="3.6" fill="#f29a9a" opacity=".8" /><circle cx="58" cy="76" r="3.6" fill="#f29a9a" opacity=".8" />
    <Eyes y={67} x1={39} x2={53} />
    <path d="M40 79 q6 5 12 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" />
    <path d="M24 58 Q28 24 52 13 Q70 6 82 18 Q71 18 65 26 Q69 40 70 58 Z" fill={GREEN} />
    <rect x="22" y="51" width="50" height="11" rx="5.5" fill="#fff" />
    <g fill={RED}><rect x="29" y="51" width="5" height="11" /><rect x="41" y="51" width="5" height="11" /><rect x="53" y="51" width="5" height="11" /><rect x="64" y="51" width="4" height="11" /></g>
    <circle cx="83" cy="18" r="5.5" fill={GOLD} stroke="#b08a2a" strokeWidth="1.2" />
    <Pint />
  </svg>
);

export default function Peekers() {
  return (
    <>
      <div className="peek"><SantaHead /></div>
      <div className="peek"><ElfHead /></div>
      <div className="peek"><ElfHead /></div>
    </>
  );
}
