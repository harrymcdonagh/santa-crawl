// The lad in the Santa suit on each pub card, at drunk level 0 (first pub) to 11 (last).
// A port of scripts/guygen.py: each level adds stains, rips, droopier eyes and a slipping belt.
// The hat falls off during card 10 (level 9) and is gone after that.
import type { ReactNode, SVGProps } from 'react';
import ElfHandoff from './ElfHandoff';

const mix = (a: string, b: string, t: number) => {
  const p = (s: string) => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const A = p(a), B = p(b);
  return '#' + A.map((x, i) => Math.round(x + (B[i] - x) * t).toString(16).padStart(2, '0')).join('');
};
const r1 = (v: number) => Math.round(v * 10) / 10;

const INK = '#2a0a0e', STAIN = '#d99a00', MUD = '#6b3f1e', DIRT = '#5a3418';

type Props = { level: number; className?: string; children?: ReactNode } & Omit<SVGProps<SVGSVGElement>, 'children'>;

/** `children` replaces the pint hand-off (the ending draws him with his own raised pint) */
export default function Drinker({ level: i, className = 'guy', children, ...rest }: Props) {
  const d = i / 11;
  const skin = mix('#f6c9a8', '#f3ad9c', d);
  const ear = mix('#f0b894', '#ee9a88', d);
  const cr = (4 + d * 2.5).toFixed(1), ca = (.6 + d * .35).toFixed(2), cc = mix('#f29a9a', '#e8505b', d);
  const bt = i < 8 ? 0 : i < 10 ? 4 : 8, bk = i < 8 ? 0 : 22;
  const style = { '--sw': `${r1(d * 6).toFixed(1)}deg`, '--sd': `${(2.6 - d).toFixed(2)}s` } as React.CSSProperties;
  const hatFur = i < 6 ? '#fff' : '#efe6d8';

  return (
    <svg className={className} viewBox="0 0 180 160" aria-hidden="true" style={style} {...rest}>
      {/* body: santa suit, fur front gets ragged */}
      <path d="M84 160 Q86 108 124 104 Q162 108 164 160 Z" fill="#c8102e" />
      {i >= 6
        ? <path d="M114 108 Q113 134 116 160 L119 156 L122 160 L125 155 L128 160 L132 160 Q135 134 134 108 L131 112 L128 108 L124 113 L120 108 L117 112 Z" fill="#f1eadf" />
        : <path d="M114 108 Q113 134 116 160 L132 160 Q135 134 134 108 Z" fill="#fff" />}
      {/* stains get worse */}
      {i >= 2 && <ellipse cx="147" cy="128" rx="7" ry="5" fill={STAIN} opacity=".55" />}
      {i >= 3 && <><ellipse cx="99" cy="134" rx="6" ry="4" fill={MUD} opacity=".5" /><circle cx="106" cy="128" r="1.8" fill={MUD} opacity=".5" /></>}
      {i >= 5 && <><path d="M118 120 q4 -3 7 1 q3 5 -2 7 q-6 1 -5 -8 Z" fill={STAIN} opacity=".6" /><circle cx="128" cy="138" r="2" fill={STAIN} opacity=".6" /></>}
      {i >= 6 && <ellipse cx="143" cy="153" rx="10" ry="5" fill={DIRT} opacity=".55" />}
      {i >= 8 && <><ellipse cx="92" cy="150" rx="7" ry="5" fill={DIRT} opacity=".55" /><path d="M152 118 q5 2 3 8" stroke={DIRT} strokeWidth="3" opacity=".5" fill="none" /></>}
      {/* rip on the chest, then a big one on the belly */}
      {i >= 7 && <><path d="M95 114 l5 6 l-3 4 l6 5 l-4 4" fill="none" stroke={INK} strokeWidth="1.6" /><path d="M96 116 l4 5 l-2 4 l5 4 l-3 3 l-6 -4 Z" fill={skin} /></>}
      {i >= 9 && <path d="M140 134 l6 -3 l5 4 l3 -2 l2 6 l-4 5 l-6 -1 l-5 3 Z" fill={skin} stroke={INK} strokeWidth="1.4" />}
      {/* belt, slipping */}
      <g transform={`rotate(${bt} 124 149)`}>
        <rect x="86" y="144" width="77" height="10" fill={INK} />
        <rect x="116" y="141" width="16" height="16" rx="3" fill="none" stroke="#f5c542" strokeWidth="3.5" transform={`rotate(${bk} 124 149)`} />
      </g>
      {/* buttons, one goes missing */}
      {i >= 7
        ? <><circle cx="124" cy="133" r="2.3" fill={INK} /><path d="M124 120 q3 3 0 5" stroke={INK} strokeWidth="1" fill="none" /></>
        : <g fill={INK}><circle cx="124" cy="122" r="2.3" /><circle cx="124" cy="133" r="2.3" /></g>}
      {/* neck and fur collar */}
      <rect x="116" y="92" width="16" height="16" rx="5" fill={mix('#e9b892', '#e79d8c', d)} />
      <path d="M104 108 Q124 98 144 108 Q144 116 124 116 Q104 116 104 108 Z" fill={i < 8 ? '#fff' : '#ece2d2'} />
      {i >= 8 && <circle cx="134" cy="111" r="2.5" fill={STAIN} opacity=".6" />}
      {/* head: ears, cheeks and nose redden */}
      <circle cx="124" cy="74" r="22" fill={skin} />
      <circle cx="102" cy="76" r="4.5" fill={ear} /><circle cx="146" cy="76" r="4.5" fill={ear} />
      <circle cx="110" cy="84" r={cr} fill={cc} opacity={ca} /><circle cx="138" cy="84" r={cr} fill={cc} opacity={ca} />
      <circle cx="124" cy="81" r={(3 + d * 1.6).toFixed(1)} fill={mix('#eeb08f', '#e2343f', d)} />
      {/* eyes open (droopier each pub) and shut (while drinking) */}
      {i <= 3 ? <g className="eo" fill={INK}><circle cx="116" cy="76" r="2.4" /><circle cx="131" cy="76" r="2.4" /></g>
        : i <= 7 ? <g className="eo"><circle cx="116" cy="77" r="2.4" fill={INK} /><circle cx="131" cy="77" r="2.4" fill={INK} /><path d="M112 75 h8 M127 75 h8" stroke={skin} strokeWidth="3" /><path d="M112 75.5 h8 M127 75.5 h8" stroke={INK} strokeWidth="1.5" /></g>
        : i <= 10 ? <g className="eo"><path d="M112 77 h8 M127 76 h8" stroke={INK} strokeWidth="2" strokeLinecap="round" /><circle cx="117" cy="78.5" r="1.6" fill={INK} /><circle cx="130" cy="77.5" r="1.6" fill={INK} /></g>
        : <g className="eo" fill="none" stroke={INK} strokeWidth="1.4"><path d="M116 76 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0" /><path d="M131 76 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0" /></g>}
      <path className="ec" d="M112 77 q4 3 8 0 M127 77 q4 3 8 0" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" style={{ opacity: 0 }} />
      {/* mouth: smile, grin, then open-mouthed; and the drinking "o" */}
      {i <= 4 ? <path className="ms" d="M117 87 q7 6 14 0" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" />
        : i <= 8 ? <path className="ms" d="M115 87 q8 8 17 -2" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
        : <g className="ms"><path d="M114 86 q9 11 19 -3 q-9 4 -19 3 Z" fill={INK} /><ellipse cx="126" cy="91" rx="3.5" ry="2.6" fill="#e2343f" /></g>}
      <ellipse className="md" cx="121" cy="89" rx="3.5" ry="4.5" fill={INK} style={{ opacity: 0 }} />
      {/* messy hair shows once the hat is going */}
      {i >= 9 && <>
        <path d="M101 70 Q99 50 115 50 Q120 43 128 49 Q141 45 147 60 Q149 66 147 72 Q141 61 131 61 l-4 -5 l-4 6 l-6 -5 l-5 6 Q105 60 101 70 Z" fill={MUD} />
        <path d="M124 50 q-2 -9 5 -12 M131 49 q4 -7 10 -6 M116 51 q-6 -6 -3 -12" stroke={MUD} strokeWidth="3" strokeLinecap="round" fill="none" />
      </>}
      {/* hat tilts further each pub; at level 9 it falls (driven by the scroll) */}
      {i < 10 && <g className={i === 9 ? 'hatfall' : undefined}>
        <g transform={`rotate(${r1(d * 26).toFixed(1)} 124 60)`}>
          <path d="M100 64 Q104 30 132 20 Q150 16 156 40 Q150 30 140 34 Q146 50 148 62 Z" fill="#c8102e" />
          {i >= 6 && <circle cx="116" cy="44" r="3" fill={MUD} opacity=".5" />}
          <rect x="98" y="56" width="52" height="11" rx="5.5" fill={hatFur} />
          <circle cx="157" cy="42" r="7" fill={hatFur} />
        </g>
      </g>}
      {i >= 5 && <text className="hic" x="152" y="22">hic!</text>}
      {children ?? <ElfHandoff cuff={i < 10} />}
    </svg>
  );
}
