// The hand-off shared by every card: a mini Santa (elf) pops up from below and passes a pint,
// which the drinker's arm takes and tips back. The Stage animates the classed parts per frame:
// .san (elf rising), .arm and .hand (reaching), .pgl (the glass), .liq/.lq/.fm (the beer level).
// By the last two pubs the drinker has lost the fur cuff off his sleeve (`cuff={false}`).
import Elf from './Elf';

const INK = '#2a0a0e', SKIN = '#f6c9a8', RED = '#c8102e';
const GLASS = 'M-10 -30 L10 -30 L8 0 L-8 0 Z';

export default function ElfHandoff({ cuff = true }: { cuff?: boolean }) {
  return (
    <>
      <g className="san"><Elf /></g>
      <path className="arm" d="M100 124 Q90 146 94 156" fill="none" stroke={RED} strokeWidth="9" strokeLinecap="round" />
      <g className="pgl" transform="translate(70 231)">
        <g clipPath="url(#pintClip)">
          <path d={GLASS} fill="#fff" opacity=".55" />
          <g className="liq">
            <rect className="lq" x="-40" y="-35" width="80" height="80" fill="#f2a900" />
            <rect className="fm" x="-40" y="-40" width="80" height="5" fill="#fff" />
          </g>
        </g>
        <path d={GLASS} fill="none" stroke={INK} strokeWidth="2" strokeLinejoin="round" />
        <path d="M-6.5 -26 L-5 -4" stroke="#fff" strokeWidth="2" opacity=".7" strokeLinecap="round" />
      </g>
      {cuff
        ? <circle className="hand" cx="94" cy="156" r="5.5" fill={SKIN} stroke="#fff" strokeWidth="3.5" />
        : <circle className="hand" cx="94" cy="156" r="5.5" fill="#f3ad9c" />}
    </>
  );
}
