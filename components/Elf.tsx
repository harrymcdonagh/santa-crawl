// The mini Santa (an elf in green) who hands over the pint on every card, and cheers on the nice-list ending.
// Drawn in the drinker's 180x160 space: roughly x 0-66, y 75-222 (feet at 222), with one arm reaching up and to the right.
// On the pub cards he rises from below the card's edge, so only the ending shows his legs.
const INK = '#2a0a0e', SKIN = '#f6c9a8', GREEN = '#17643a', DARK = '#0e4a29', RED = '#c8102e', GOLD = '#f5c542';
const EAR = '#f2bf9c', HAIR = '#c8642a';

export default function Elf() {
  return (
    <>
      {/* legs: striped stockings, curly shoes with bells */}
      <g>
        <rect x="18" y="194" width="8" height="24" fill="#fff" /><rect x="34" y="194" width="8" height="24" fill="#fff" />
        <g fill={RED}><rect x="18" y="206" width="8" height="3" /><rect x="34" y="206" width="8" height="3" /><rect x="18" y="212" width="8" height="3" /><rect x="34" y="212" width="8" height="3" /></g>
        <path d="M26 216 Q24 222 14 221 Q8 220 9 215 Q12 218 18 216 Z M34 216 Q36 222 46 221 Q52 220 51 215 Q48 218 42 216 Z" fill={GREEN} />
        <path d="M24 219 Q18 220 13 219 M36 219 Q42 220 47 219" fill="none" stroke={DARK} strokeWidth="1" />
        <circle cx="9" cy="214" r="2" fill={GOLD} stroke="#b08a2a" strokeWidth=".6" /><circle cx="51" cy="214" r="2" fill={GOLD} stroke="#b08a2a" strokeWidth=".6" />
      </g>
      <rect x="26" y="124" width="12" height="24" rx="5" fill={EAR} />

      {/* tunic: shaded on one side, bells on the collar points, buttons, belt */}
      <circle cx="30" cy="172" r="32" fill={GREEN} />
      <path d="M30 140 A32 32 0 0 1 30 204 Q54 172 30 140 Z" fill={DARK} opacity=".45" />
      <path d="M2 150 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l7 6 l7 -6 l2 8 l-58 0 Z" fill={RED} />
      <g fill={GOLD} stroke="#b08a2a" strokeWidth=".6"><circle cx="9" cy="157.5" r="1.8" /><circle cx="23" cy="157.5" r="1.8" /><circle cx="37" cy="157.5" r="1.8" /><circle cx="51" cy="157.5" r="1.8" /></g>
      <rect x="0" y="160" width="60" height="6" fill={INK} />
      <rect x="24" y="158" width="10" height="10" rx="2" fill="none" stroke={GOLD} strokeWidth="2.5" />
      <g fill={GOLD} stroke="#b08a2a" strokeWidth=".6"><circle cx="30" cy="176" r="2.2" /><circle cx="30" cy="186" r="2.2" /></g>

      {/* head */}
      <g transform="translate(0 -3)">
        <path d="M19 119 L5 106 L21 127 Z M45 119 L59 106 L43 127 Z" fill={EAR} />
        <path d="M18.5 120 L9.5 111 L20 124 Z M45.5 120 L54.5 111 L44 124 Z" fill="#e9a088" />
        <circle cx="32" cy="122" r="14" fill={SKIN} />
        <path d="M18.5 115 q1 7 6 8 q-2 -4 1 -7 Z M45.5 115 q-1 7 -6 8 q2 -4 -1 -7 Z" fill={HAIR} />
        <circle cx="25" cy="127" r="3" fill="#f29a9a" opacity=".7" />
        <circle cx="39" cy="127" r="3" fill="#f29a9a" opacity=".7" />
        <g fill="#c98a6a"><circle cx="23.5" cy="124.5" r=".6" /><circle cx="25.5" cy="125.8" r=".6" /><circle cx="40.5" cy="124.5" r=".6" /><circle cx="38.5" cy="125.8" r=".6" /></g>
        {/* the same eyes as the peekers: whites and pupils */}
        <ellipse cx="27" cy="120.5" rx="3.2" ry="3.7" fill="#fff" /><ellipse cx="37" cy="120.5" rx="3.2" ry="3.7" fill="#fff" />
        <g fill={INK}><circle cx="27.4" cy="121" r="1.85" /><circle cx="37.4" cy="121" r="1.85" /></g>
        <path d="M24 115.5 q3 -2 6 0 M34 115.5 q3 -2 6 0" fill="none" stroke={HAIR} strokeWidth="1.3" strokeLinecap="round" />
        <circle cx="32" cy="124.5" r="1.7" fill="#eba98a" />
        <path d="M27 128 q5 4 10 0" fill="none" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
        {/* hat: shaded fold, striped band, a bell on the tip */}
        <path d="M17 114 Q20 92 34 84 Q46 76 60 82 Q48 84 44 92 Q46 104 47 114 Z" fill={GREEN} />
        <path d="M34 84 Q46 76 60 82 Q48 84 44 92 Q46 104 47 114 L40 114 Q41 96 34 84 Z" fill={DARK} opacity=".45" />
        <rect x="15" y="109" width="34" height="8" rx="4" fill="#fff" />
        <g fill={RED}><rect x="20" y="109" width="4" height="8" /><rect x="29" y="109" width="4" height="8" /><rect x="38" y="109" width="4" height="8" /></g>
        <circle cx="61" cy="83" r="4.5" fill={GOLD} stroke="#b08a2a" strokeWidth="1.2" />
        <path d="M58.6 84.6 h4.8" stroke="#7a5a10" strokeWidth="1" strokeLinecap="round" />
        <circle cx="59.6" cy="81.4" r="1" fill="#fff" opacity=".7" />
      </g>

      {/* the reaching arm, with a red cuff */}
      <path d="M50 152 Q58 140 66 130" fill="none" stroke={GREEN} strokeWidth="8" strokeLinecap="round" />
      <circle cx="66" cy="130" r="5.5" fill={SKIN} stroke={RED} strokeWidth="2.5" />
    </>
  );
}
