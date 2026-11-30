// Santa, beaming: fluffy-trimmed coat, curly beard, happy eyes, black mittens, polished boots.
// Drawn standing in a 0-120 x 20-200 box (feet on y = 200), with his right arm left off so each scene can give him
// its own (writing on the nice list, waving on the welcome screen).
const INK = '#2a0a0e', RED = '#c8102e', SHADE = '#a50d25', SKIN = '#f6c9a8', GOLD = '#f5c542';
const FUR = '#fff', LINE = '#e4ddd3';

export default function Santa() {
  return (
    <g>
      {/* trousers and polished boots */}
      <rect x="34" y="168" width="20" height="22" fill={RED} /><rect x="70" y="168" width="20" height="22" fill={RED} />
      <rect x="46" y="168" width="8" height="20" fill={SHADE} /><rect x="82" y="168" width="8" height="20" fill={SHADE} />
      <path d="M28 200 V190 Q28 186 34 186 H54 Q58 186 58 192 V200 Z M66 200 V192 Q66 186 70 186 H90 Q96 186 96 190 V200 Z" fill={INK} />
      <path d="M27 198 H59 M65 198 H97" stroke="#000" strokeWidth="3" strokeLinecap="round" />
      <path d="M33 191 q4 -2 8 0 M71 191 q4 -2 8 0" stroke="#fff" strokeWidth="1.6" opacity=".35" strokeLinecap="round" fill="none" />
      <g fill={FUR}>
        <rect x="31" y="183" width="26" height="6" rx="3" /><rect x="67" y="183" width="26" height="6" rx="3" />
        <circle cx="34" cy="189" r="2.4" /><circle cx="40" cy="189.5" r="2.4" /><circle cx="46" cy="189.5" r="2.4" /><circle cx="52" cy="189" r="2.4" />
        <circle cx="70" cy="189" r="2.4" /><circle cx="76" cy="189.5" r="2.4" /><circle cx="82" cy="189.5" r="2.4" /><circle cx="88" cy="189" r="2.4" />
      </g>

      {/* coat, shaded on the far side, with fluffy trim */}
      <path d="M14 178 Q16 118 62 110 Q108 118 110 178 Z" fill={RED} />
      <path d="M62 110 Q108 118 110 178 L94 178 Q98 134 62 110 Z" fill={SHADE} />
      <rect x="57" y="112" width="11" height="62" fill={FUR} />
      <g fill={FUR}><circle cx="57" cy="122" r="2.6" /><circle cx="68" cy="132" r="2.6" /><circle cx="57" cy="162" r="2.6" /><circle cx="68" cy="168" r="2.6" /></g>
      <rect x="15" y="146" width="94" height="11" fill={INK} />
      <path d="M18 148.5 H106" stroke="#fff" strokeWidth="1" opacity=".2" />
      <rect x="52" y="143" width="18" height="17" rx="3" fill="none" stroke={GOLD} strokeWidth="3.5" />
      <rect x="59" y="149" width="10" height="5" rx="1" fill={GOLD} />
      <rect x="12" y="170" width="100" height="10" rx="5" fill={FUR} />
      <g fill={FUR}>{[17, 27, 37, 47, 57, 67, 77, 87, 97, 107].map(x => <circle key={x} cx={x} cy={179} r={4.2} />)}</g>

      {/* the hanging arm: fur cuff, black mitten */}
      <path d="M24 130 Q6 146 16 160" fill="none" stroke={RED} strokeWidth="13" strokeLinecap="round" />
      <path d="M26 132 Q14 142 16 152" fill="none" stroke={SHADE} strokeWidth="4" strokeLinecap="round" opacity=".6" />
      <ellipse cx="16" cy="158" rx="8.5" ry="5" fill={FUR} transform="rotate(-10 16 158)" />
      <circle cx="16" cy="166" r="6.5" fill={INK} /><ellipse cx="22" cy="163" rx="2.6" ry="3.6" fill={INK} transform="rotate(30 22 163)" />

      {/* head: ears, rosy face, happy eyes under bushy brows */}
      <circle cx="37" cy="84" r="5.5" fill={SKIN} /><circle cx="87" cy="84" r="5.5" fill={SKIN} />
      <circle cx="62" cy="80" r="25" fill={SKIN} />
      <circle cx="46" cy="88" r="5" fill="#f29a9a" opacity=".8" /><circle cx="78" cy="88" r="5" fill="#f29a9a" opacity=".8" />
      <path d="M49 78 q5 -5 10 0 M65 78 q5 -5 10 0" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M51 73 l-1 1.5 M73 73 l1 1.5" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M46 71 Q52 64 60 69 Q53 68 47 73 Z M78 71 Q72 64 64 69 Q71 68 77 73 Z" fill={FUR} stroke={LINE} strokeWidth=".8" />

      {/* curly beard and moustache */}
      <path d="M34 84 Q30 106 36 122 Q40 134 50 136 Q56 142 62 138 Q68 142 74 136 Q84 134 88 122 Q94 106 90 84 Q80 98 62 98 Q44 98 34 84 Z" fill={FUR} />
      <path d="M44 110 q2 8 0 15 M53 116 q1 8 0 14 M62 118 q0 8 0 14 M71 116 q-1 8 0 14 M80 110 q-2 8 0 15" fill="none" stroke={LINE} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M51 103 Q62 116 73 103 Z" fill="#7a1020" />
      <path d="M56 107 Q62 112 68 107 Q62 109 56 107 Z" fill="#e2343f" />
      <path d="M62 93 Q53 88 45 93 Q40 97 44 100 Q53 102 62 97 Q71 102 80 100 Q84 97 79 93 Q71 88 62 93 Z" fill={FUR} stroke={LINE} strokeWidth="1" />
      <circle cx="62" cy="89" r="5.2" fill="#e8505b" /><circle cx="60.5" cy="87.5" r="1.4" fill="#fff" opacity=".7" />

      {/* hat: shaded fold, fluffy band and pompom */}
      <path d="M36 64 Q42 28 74 26 Q100 26 110 52 Q98 42 88 46 Q92 56 90 66 Z" fill={RED} />
      <path d="M74 26 Q100 26 110 52 Q98 42 88 46 Q84 34 74 26 Z" fill={SHADE} />
      <path d="M46 40 Q56 30 70 30" fill="none" stroke="#fff" strokeWidth="2.4" opacity=".25" strokeLinecap="round" />
      <rect x="34" y="58" width="58" height="13" rx="6.5" fill={FUR} />
      <g fill={FUR}>{[38, 46, 54, 62, 70, 78, 86].map(x => <circle key={x} cx={x} cy={70} r={3.4} />)}</g>
      <g fill={FUR} stroke={LINE} strokeWidth=".8"><circle cx="111" cy="54" r="8" /><circle cx="106" cy="50" r="4" /><circle cx="116" cy="58" r="4" /></g>
    </g>
  );
}
