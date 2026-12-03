// Generative product artwork — deterministic SVG per product "art.kind".
// Keeps the store fully self-contained (no external image dependencies).

export default function ProductArt({ art, className = '', seed = 0 }) {
  const accent = art?.accent || '#8a8a8a'
  const kind = art?.kind || 'mat'
  const bg = '#efeae1'
  return (
    <svg viewBox="0 0 400 300" className={className} role="img" aria-label={`${kind} product illustration`}>
      <defs>
        <linearGradient id={`g-${kind}-${seed}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f4ee" />
          <stop offset="1" stopColor={bg} />
        </linearGradient>
        <filter id={`sh-${kind}-${seed}`} x="-30%" y="-30%" width="160%" height="160%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#1c1a17" floodOpacity="0.18" />
        </filter>
      </defs>
      <rect width="400" height="300" fill={`url(#g-${kind}-${seed})`} />
      <ellipse cx="200" cy="252" rx="150" ry="14" fill="#1c1a17" opacity="0.07" />
      <g filter={`url(#sh-${kind}-${seed})`}>{shape(kind, accent)}</g>
    </svg>
  )
}

function shape(kind, c) {
  switch (kind) {
    case 'mat':
      return (
        <g>
          <rect x="60" y="150" width="280" height="90" rx="10" fill={c} />
          <rect x="60" y="150" width="280" height="10" rx="5" fill="#fff" opacity="0.25" />
          <rect x="120" y="120" width="120" height="52" rx="6" fill="#2b2a28" />
          <rect x="126" y="126" width="108" height="34" rx="3" fill="#5a6b78" />
        </g>
      )
    case 'stand':
      return (
        <g>
          <path d="M110 235 L200 130 L290 235" stroke={c} strokeWidth="16" fill="none" strokeLinecap="round" />
          <rect x="150" y="95" width="130" height="80" rx="8" fill="#2b2a28" transform="rotate(-8 215 135)" />
          <rect x="158" y="103" width="114" height="58" rx="4" fill="#5a6b78" transform="rotate(-8 215 132)" />
        </g>
      )
    case 'charger':
      return (
        <g>
          <ellipse cx="200" cy="200" rx="95" ry="34" fill={c} />
          <ellipse cx="200" cy="192" rx="95" ry="34" fill="#6d7278" />
          <ellipse cx="200" cy="192" rx="60" ry="20" fill="#4b4f54" />
          <circle cx="200" cy="190" r="7" fill="#e8e4da" />
          <rect x="170" y="120" width="60" height="80" rx="10" fill="#2b2a28" transform="rotate(6 200 160)" />
        </g>
      )
    case 'clips':
      return (
        <g>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${110 + i * 70}, ${150 + (i % 2) * 30})`}>
              <rect width="46" height="26" rx="13" fill={c} />
              <rect x="8" y="8" width="30" height="10" rx="5" fill="#efeae1" />
            </g>
          ))}
          <path d="M90 170 C 160 120, 250 230, 320 165" stroke="#3b3a37" strokeWidth="5" fill="none" strokeLinecap="round" />
        </g>
      )
    case 'riser':
      return (
        <g>
          <rect x="70" y="170" width="260" height="22" rx="4" fill={c} />
          {[95, 300].map((x) => <rect key={x} x={x} y="192" width="16" height="42" rx="4" fill="#a8895f" />)}
          <rect x="120" y="90" width="170" height="80" rx="6" fill="#2b2a28" />
          <rect x="128" y="98" width="154" height="60" rx="3" fill="#5a6b78" />
          <rect x="195" y="170" width="16" height="6" fill="#2b2a28" />
        </g>
      )
    case 'lamp':
      return (
        <g>
          <ellipse cx="130" cy="235" rx="55" ry="12" fill="#3c3e40" />
          <path d="M130 230 C 130 130, 210 90, 260 110" stroke="#d8d3c6" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M240 95 a 34 34 0 0 1 46 30 l -60 14 a 34 34 0 0 1 14 -44" fill={c} />
          <ellipse cx="248" cy="150" rx="70" ry="16" fill="#ffd98a" opacity="0.5" />
        </g>
      )
    case 'tray':
      return (
        <g>
          <ellipse cx="200" cy="190" rx="100" ry="42" fill={c} />
          <ellipse cx="200" cy="182" rx="100" ry="42" fill="#7a5c46" />
          <ellipse cx="200" cy="184" rx="72" ry="28" fill="#b9ac97" />
          <circle cx="185" cy="180" r="9" fill="#c9a94f" />
          <rect x="200" y="170" width="34" height="20" rx="4" fill="#2f3540" transform="rotate(-12 217 180)" />
        </g>
      )
    case 'note':
      return (
        <g>
          <path d="M90 210 L200 160 L310 210 L310 230 L200 182 L90 230 Z" fill={c} />
          <rect x="120" y="120" width="160" height="70" rx="4" fill="#f4efe4" transform="rotate(-4 200 155)" />
          <rect x="132" y="132" width="136" height="4" rx="2" fill="#c9c2b2" transform="rotate(-4 200 155)" />
          <rect x="132" y="146" width="120" height="4" rx="2" fill="#c9c2b2" transform="rotate(-4 200 155)" />
          <line x1="290" y1="120" x2="255" y2="180" stroke="#b8934f" strokeWidth="7" strokeLinecap="round" />
        </g>
      )
    case 'headphone':
      return (
        <g>
          <rect x="188" y="150" width="24" height="90" rx="10" fill={c} />
          <ellipse cx="200" cy="242" rx="52" ry="12" fill="#8a7458" />
          <path d="M140 130 a 60 55 0 0 1 120 0" stroke="#2b2a28" strokeWidth="12" fill="none" />
          <rect x="126" y="125" width="28" height="46" rx="12" fill="#2b2a28" />
          <rect x="246" y="125" width="28" height="46" rx="12" fill="#2b2a28" />
        </g>
      )
    case 'organizer':
      return (
        <g>
          <rect x="80" y="170" width="240" height="60" rx="8" fill={c} />
          {[0, 1, 2, 3, 4].map((i) => (
            <rect key={i} x={92 + i * 47} y="160" width="36" height="24" rx="5" fill="#84847e" />
          ))}
          <line x1="110" y1="120" x2="110" y2="170" stroke="#2f3540" strokeWidth="6" strokeLinecap="round" />
          <line x1="205" y1="112" x2="205" y2="170" stroke="#b8934f" strokeWidth="6" strokeLinecap="round" />
          <rect x="255" y="128" width="40" height="42" rx="6" fill="#2f3540" />
        </g>
      )
    case 'shelf':
      return (
        <g>
          <rect x="70" y="150" width="260" height="16" rx="8" fill={c} />
          <path d="M90 166 q 0 40 26 40 M310 166 q 0 40 -26 40" stroke="#3c3e40" strokeWidth="8" fill="none" />
          <rect x="120" y="96" width="16" height="54" fill="#a4574b" />
          <rect x="140" y="86" width="14" height="64" fill="#5c6f5a" />
          <rect x="158" y="100" width="18" height="50" fill="#c9a94f" />
          <circle cx="270" cy="128" r="22" fill="#d8d3c6" />
        </g>
      )
    case 'keyboard':
      return (
        <g>
          <rect x="80" y="140" width="240" height="90" rx="12" fill="#9aa0a8" />
          <rect x="80" y="134" width="240" height="84" rx="12" fill={c} />
          {Array.from({ length: 5 }).map((_, r) =>
            Array.from({ length: 12 }).map((__, k) => (
              <rect key={`${r}-${k}`} x={92 + k * 18.6} y={144 + r * 14.5} width="14" height="10.5" rx="2.5" fill="#f2eee4" opacity={r === 4 && k > 4 && k < 9 ? 0.5 : 1} />
            )),
          )}
        </g>
      )
    default:
      return <rect x="120" y="120" width="160" height="120" rx="12" fill={c} />
  }
}
