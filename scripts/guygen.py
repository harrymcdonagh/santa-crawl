import re
def mix(a, b, t):
    a = [int(a[i:i+2], 16) for i in (1, 3, 5)]; b = [int(b[i:i+2], 16) for i in (1, 3, 5)]
    return '#' + ''.join(f'{round(x + (y - x) * t):02x}' for x, y in zip(a, b))

def guy(i):
    d = i / 11
    skin = mix('#f6c9a8', '#f3ad9c', d)
    o = []
    sw = round(d * 6, 1)
    o.append(f'<svg class="guy" viewBox="0 0 180 160" aria-hidden="true" style="--sw:{sw}deg;--sd:{2.6 - d:.2f}s">')
    # body: santa suit
    o.append('<path d="M84 160 Q86 108 124 104 Q162 108 164 160 Z" fill="#c8102e"/>')
    if i >= 6:  # ragged fur front
        o.append('<path d="M114 108 Q113 134 116 160 L119 156 L122 160 L125 155 L128 160 L132 160 Q135 134 134 108 L131 112 L128 108 L124 113 L120 108 L117 112 Z" fill="#f1eadf"/>')
    else:
        o.append('<path d="M114 108 Q113 134 116 160 L132 160 Q135 134 134 108 Z" fill="#fff"/>')
    # stains get worse
    if i >= 2: o.append('<ellipse cx="147" cy="128" rx="7" ry="5" fill="#d99a00" opacity=".55"/>')
    if i >= 3: o.append('<ellipse cx="99" cy="134" rx="6" ry="4" fill="#6b3f1e" opacity=".5"/><circle cx="106" cy="128" r="1.8" fill="#6b3f1e" opacity=".5"/>')
    if i >= 5: o.append('<path d="M118 120 q4 -3 7 1 q3 5 -2 7 q-6 1 -5 -8 Z" fill="#d99a00" opacity=".6"/><circle cx="128" cy="138" r="2" fill="#d99a00" opacity=".6"/>')
    if i >= 6: o.append('<ellipse cx="143" cy="153" rx="10" ry="5" fill="#5a3418" opacity=".55"/>')
    if i >= 8: o.append('<ellipse cx="92" cy="150" rx="7" ry="5" fill="#5a3418" opacity=".55"/><path d="M152 118 q5 2 3 8" stroke="#5a3418" stroke-width="3" opacity=".5" fill="none"/>')
    if i >= 7:  # rip on the chest
        o.append(f'<path d="M95 114 l5 6 l-3 4 l6 5 l-4 4" fill="none" stroke="#2a0a0e" stroke-width="1.6"/><path d="M96 116 l4 5 l-2 4 l5 4 l-3 3 l-6 -4 Z" fill="{skin}"/>')
    if i >= 9:  # big rip on the belly
        o.append(f'<path d="M140 134 l6 -3 l5 4 l3 -2 l2 6 l-4 5 l-6 -1 l-5 3 Z" fill="{skin}" stroke="#2a0a0e" stroke-width="1.4"/>')
    # belt, slipping
    bt = 0 if i < 8 else (4 if i < 10 else 8)
    o.append(f'<g transform="rotate({bt} 124 149)"><rect x="86" y="144" width="77" height="10" fill="#2a0a0e"/>')
    bk = 0 if i < 8 else 22
    o.append(f'<rect x="116" y="141" width="16" height="16" rx="3" fill="none" stroke="#f5c542" stroke-width="3.5" transform="rotate({bk} 124 149)"/></g>')
    # buttons, one goes missing
    if i >= 7:
        o.append('<circle cx="124" cy="133" r="2.3" fill="#2a0a0e"/><path d="M124 120 q3 3 0 5" stroke="#2a0a0e" stroke-width="1" fill="none"/>')
    else:
        o.append('<g fill="#2a0a0e"><circle cx="124" cy="122" r="2.3"/><circle cx="124" cy="133" r="2.3"/></g>')
    # neck + fur collar
    o.append(f'<rect x="116" y="92" width="16" height="16" rx="5" fill="{mix("#e9b892", "#e79d8c", d)}"/>')
    col = '#fff' if i < 8 else '#ece2d2'
    o.append(f'<path d="M104 108 Q124 98 144 108 Q144 116 124 116 Q104 116 104 108 Z" fill="{col}"/>')
    if i >= 8: o.append('<circle cx="134" cy="111" r="2.5" fill="#d99a00" opacity=".6"/>')
    # head
    o.append(f'<circle cx="124" cy="74" r="22" fill="{skin}"/>')
    o.append(f'<circle cx="102" cy="76" r="4.5" fill="{mix("#f0b894", "#ee9a88", d)}"/><circle cx="146" cy="76" r="4.5" fill="{mix("#f0b894", "#ee9a88", d)}"/>')
    cr = 4 + d * 2.5; ca = .6 + d * .35; cc = mix('#f29a9a', '#e8505b', d)
    o.append(f'<circle cx="110" cy="84" r="{cr:.1f}" fill="{cc}" opacity="{ca:.2f}"/><circle cx="138" cy="84" r="{cr:.1f}" fill="{cc}" opacity="{ca:.2f}"/>')
    o.append(f'<circle cx="124" cy="81" r="{3 + d * 1.6:.1f}" fill="{mix("#eeb08f", "#e2343f", d)}"/>')
    # eyes: open state gets droopier
    if i <= 3:
        o.append('<g class="eo" fill="#2a0a0e"><circle cx="116" cy="76" r="2.4"/><circle cx="131" cy="76" r="2.4"/></g>')
    elif i <= 7:
        o.append(f'<g class="eo"><circle cx="116" cy="77" r="2.4" fill="#2a0a0e"/><circle cx="131" cy="77" r="2.4" fill="#2a0a0e"/><path d="M112 75 h8 M127 75 h8" stroke="{skin}" stroke-width="3"/><path d="M112 75.5 h8 M127 75.5 h8" stroke="#2a0a0e" stroke-width="1.5"/></g>')
    elif i <= 10:
        o.append('<g class="eo"><path d="M112 77 h8 M127 76 h8" stroke="#2a0a0e" stroke-width="2" stroke-linecap="round"/><circle cx="117" cy="78.5" r="1.6" fill="#2a0a0e"/><circle cx="130" cy="77.5" r="1.6" fill="#2a0a0e"/></g>')
    else:
        o.append('<g class="eo" fill="none" stroke="#2a0a0e" stroke-width="1.4"><path d="M116 76 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0"/><path d="M131 76 m-1 0 a1 1 0 1 1 2 0 a2 2 0 1 1 -4 0 a3 3 0 1 1 6 0"/></g>')
    o.append('<path class="ec" d="M112 77 q4 3 8 0 M127 77 q4 3 8 0" fill="none" stroke="#2a0a0e" stroke-width="2" stroke-linecap="round" style="opacity:0"/>')
    if i <= 4: ms = '<path class="ms" d="M117 87 q7 6 14 0" fill="none" stroke="#2a0a0e" stroke-width="2.2" stroke-linecap="round"/>'
    elif i <= 8: ms = '<path class="ms" d="M115 87 q8 8 17 -2" fill="none" stroke="#2a0a0e" stroke-width="2.4" stroke-linecap="round"/>'
    else: ms = '<g class="ms"><path d="M114 86 q9 11 19 -3 q-9 4 -19 3 Z" fill="#2a0a0e"/><ellipse cx="126" cy="91" rx="3.5" ry="2.6" fill="#e2343f"/></g>'
    o.append(ms)
    o.append('<ellipse class="md" cx="121" cy="89" rx="3.5" ry="4.5" fill="#2a0a0e" style="opacity:0"/>')
    # hat tilts, then gets battered
    ht = round(d * 26, 1)
    if i >= 9:
        o.append('<path d="M101 70 Q99 50 115 50 Q120 43 128 49 Q141 45 147 60 Q149 66 147 72 Q141 61 131 61 l-4 -5 l-4 6 l-6 -5 l-5 6 Q105 60 101 70 Z" fill="#6b3f1e"/><path d="M124 50 q-2 -9 5 -12 M131 49 q4 -7 10 -6 M116 51 q-6 -6 -3 -12" stroke="#6b3f1e" stroke-width="3" stroke-linecap="round" fill="none"/>')
    if i >= 10:
        if i >= 5: o.append('<text class="hic" x="152" y="22">hic!</text>')
        return o
    o.append('<g class="hatfall">' if i == 9 else '<g>')
    o.append(f'<g transform="rotate({ht} 124 60)">')
    if i >= 10:
        o.append('<path d="M100 64 Q104 30 128 24 Q138 30 134 38 Q146 44 150 58 L148 62 Z" fill="#a50d25"/><path d="M134 38 Q142 52 158 56" stroke="#a50d25" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="118" cy="44" r="3" fill="#7a0a1a"/><path d="M126 30 l4 5 l-5 2" stroke="#2a0a0e" stroke-width="1.2" fill="none"/>')
        o.append('<path d="M98 61 l6 -4 l6 3 l7 -4 l6 4 l7 -3 l6 4 l7 -3 l6 3 l1 8 l-52 1 Z" fill="#ece2d2"/>')
        o.append('<circle cx="160" cy="60" r="6" fill="#ece2d2"/>')
    else:
        o.append('<path d="M100 64 Q104 30 132 20 Q150 16 156 40 Q150 30 140 34 Q146 50 148 62 Z" fill="#c8102e"/>')
        if i >= 6: o.append('<circle cx="116" cy="44" r="3" fill="#6b3f1e" opacity=".5"/>')
        o.append(f'<rect x="98" y="56" width="52" height="11" rx="5.5" fill="{"#fff" if i < 6 else "#efe6d8"}"/>')
        o.append(f'<circle cx="157" cy="42" r="7" fill="{"#fff" if i < 6 else "#efe6d8"}"/>')
    o.append('</g></g>')
    if i >= 5:
        o.append('<text class="hic" x="152" y="22">hic!</text>')
    return o

TAIL_RE = re.compile(r'<g class="san">.*?</svg>', re.S)
