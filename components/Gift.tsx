// The present that replaces the cracker: a green box with a gold ribbon, and its lid with a big bow.
// Both are drawn in the same 200x200 space and stacked, so the Stage can shake the box and blow the lid off separately.
import type { Ref } from 'react';

const GREEN = '#17643a', DARK = '#0e4a29', LIGHT = '#1f8a50', GOLD = '#f5c542', GOLD_DARK = '#b08a2a', GOLD_DEEP = '#e0ae2e';

export function GiftBox({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg className="gbox" ref={ref} viewBox="0 0 200 200" aria-hidden="true">
      <ellipse cx="100" cy="192" rx="82" ry="6" fill="rgba(0,0,0,.22)" />
      <rect x="24" y="84" width="152" height="104" rx="6" fill={GREEN} />
      <path d="M134 84 H170 Q176 84 176 90 V182 Q176 188 170 188 H134 Z" fill={DARK} opacity=".55" />
      <g fill="#fff" opacity=".9">
        <circle cx="42" cy="104" r="4.5" /><circle cx="68" cy="122" r="4.5" /><circle cx="44" cy="146" r="4.5" /><circle cx="70" cy="168" r="4.5" />
        <circle cx="132" cy="106" r="4.5" /><circle cx="158" cy="126" r="4.5" /><circle cx="134" cy="150" r="4.5" /><circle cx="158" cy="170" r="4.5" />
      </g>
      <rect x="24" y="84" width="152" height="7" fill="rgba(0,0,0,.2)" />
      <rect x="89" y="84" width="22" height="104" fill={GOLD} />
      <path d="M89 84 V188 M111 84 V188" stroke={GOLD_DARK} strokeWidth="2" />
      <path d="M95 92 V182" stroke="#fff" strokeWidth="2.5" opacity=".45" strokeLinecap="round" />
    </svg>
  );
}

export function GiftLid({ ref }: { ref?: Ref<SVGSVGElement> }) {
  return (
    <svg className="glid" ref={ref} viewBox="0 0 200 200" aria-hidden="true">
      {/* the bow: two loops, two tails, a knot */}
      <path d="M96 62 L80 86 L89 84 L93 92 Z M104 62 L120 86 L111 84 L107 92 Z" fill={GOLD_DEEP} stroke={GOLD_DARK} strokeWidth="2" strokeLinejoin="round" />
      <path d="M100 60 C80 28 50 32 58 52 C64 66 88 64 100 60 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M100 60 C120 28 150 32 142 52 C136 66 112 64 100 60 Z" fill={GOLD} stroke={GOLD_DARK} strokeWidth="2.2" strokeLinejoin="round" />
      <path d="M96 58 C84 42 68 42 70 52 M104 58 C116 42 132 42 130 52" fill="none" stroke={GOLD_DARK} strokeWidth="1.6" opacity=".7" />
      {/* the lid */}
      <rect x="16" y="62" width="168" height="27" rx="5" fill={LIGHT} />
      <path d="M140 62 H179 Q184 62 184 67 V84 Q184 89 179 89 H140 Z" fill={DARK} opacity=".4" />
      <path d="M22 67 H170" stroke="#fff" strokeWidth="2.5" opacity=".3" strokeLinecap="round" />
      <rect x="88" y="62" width="24" height="27" fill={GOLD} />
      <path d="M88 62 V89 M112 62 V89" stroke={GOLD_DARK} strokeWidth="2" />
      <ellipse cx="100" cy="60" rx="10" ry="8.5" fill={GOLD_DEEP} stroke={GOLD_DARK} strokeWidth="2.2" />
      <ellipse cx="97" cy="57.5" rx="3" ry="2" fill="#fff" opacity=".5" />
    </svg>
  );
}
