// Build-your-own avatar: people and animals drawn in SVG (no photos). Every
// part can be changed; presets give a quick start (Lola's pick: Music Ninja).
import { useId } from 'react';
import type { Look, Profile } from '../store';

export const KINDS = [
  { id: 'person', label: 'Person', emoji: '🧑' },
  { id: 'cat', label: 'Cat', emoji: '🐱' },
  { id: 'fox', label: 'Fox', emoji: '🦊' },
  { id: 'panda', label: 'Panda', emoji: '🐼' },
  { id: 'bunny', label: 'Bunny', emoji: '🐰' },
  { id: 'bear', label: 'Bear', emoji: '🐻' },
  { id: 'dog', label: 'Puppy', emoji: '🐶' },
] as const;
export const SKINS = ['#fde7d6', '#f6cfae', '#e7b48f', '#c98e62', '#a0673f', '#6e4426', '#4a2c1a'];
export const FURS = ['#f97316', '#fbbf24', '#a8a29e', '#78716c', '#92400e', '#fafaf9', '#27272a', '#f9a8d4', '#93c5fd'];
export const HAIRS = ['none', 'short', 'spiky', 'long', 'bun', 'ponytail', 'curly'] as const;
export const HAIR_COLORS = ['#1c1917', '#4a2c1a', '#92400e', '#d97706', '#fde047', '#ef4444', '#a855f7', '#22d3ee', '#f472b6', '#e5e7eb'];
export const EYES = ['happy', 'round', 'focused', 'wink', 'sparkle'] as const;
export const OUTFITS = ['ninja', 'hoodie', 'tee', 'jacket'] as const;
export const OUTFIT_COLORS = ['#1e1b4b', '#111827', '#7c3aed', '#db2777', '#dc2626', '#0891b2', '#16a34a', '#f59e0b', '#e5e7eb'];
export const EXTRAS = [
  { id: 'headphones', label: '🎧 Headphones' },
  { id: 'notes', label: '🎵 Music notes' },
  { id: 'headband', label: '🎀 Ninja headband' },
  { id: 'mask', label: '🥷 Ninja mask' },
  { id: 'glasses', label: '👓 Glasses' },
  { id: 'star', label: '⭐ Cheek star' },
] as const;
export const BGS = ['#a78bfa', '#f472b6', '#38bdf8', '#34d399', '#fbbf24', '#fb7185', '#22d3ee', '#1e293b', '#f97316'];

export const PRESETS: { name: string; look: Look }[] = [
  { name: 'Music Ninja', look: { kind: 'person', skin: SKINS[2], hair: 'spiky', hairColor: '#1c1917', eyes: 'focused', outfit: 'ninja', outfitColor: '#1e1b4b', extra: ['headband', 'headphones', 'notes', 'mask'], bg: '#a78bfa' } },
  { name: 'Ninja Fox', look: { kind: 'fox', skin: FURS[0], hair: 'none', hairColor: '#1c1917', eyes: 'focused', outfit: 'ninja', outfitColor: '#111827', extra: ['headband', 'headphones'], bg: '#38bdf8' } },
  { name: 'DJ Panda', look: { kind: 'panda', skin: '#fafaf9', hair: 'none', hairColor: '#1c1917', eyes: 'happy', outfit: 'hoodie', outfitColor: '#db2777', extra: ['headphones', 'notes'], bg: '#fbbf24' } },
  { name: 'Rock Star', look: { kind: 'person', skin: SKINS[4], hair: 'long', hairColor: '#a855f7', eyes: 'sparkle', outfit: 'jacket', outfitColor: '#111827', extra: ['notes', 'star'], bg: '#fb7185' } },
  { name: 'Cool Cat', look: { kind: 'cat', skin: FURS[2], hair: 'none', hairColor: '#1c1917', eyes: 'wink', outfit: 'tee', outfitColor: '#0891b2', extra: ['glasses'], bg: '#34d399' } },
  { name: 'Bunny Beats', look: { kind: 'bunny', skin: '#fafaf9', hair: 'none', hairColor: '#1c1917', eyes: 'round', outfit: 'hoodie', outfitColor: '#7c3aed', extra: ['headphones', 'star'], bg: '#f472b6' } },
];

export const defaultLook = (): Look => ({ ...PRESETS[0].look, extra: [...PRESETS[0].look.extra] });

const shade = (hex: string, amt: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt * 255)));
  return '#' + [c(n >> 16), c((n >> 8) & 255), c(n & 255)].map((v) => v.toString(16).padStart(2, '0')).join('');
};

function Ears({ l }: { l: Look }) {
  const f = l.skin, inner = '#fda4af';
  switch (l.kind) {
    case 'cat':
      return (
        <g>
          <path d="M28 38 L30 14 L46 28 Z" fill={f} />
          <path d="M72 38 L70 14 L54 28 Z" fill={f} />
          <path d="M31 32 L32 20 L41 28 Z" fill={inner} />
          <path d="M69 32 L68 20 L59 28 Z" fill={inner} />
        </g>
      );
    case 'fox':
      return (
        <g>
          <path d="M27 38 L26 8 L47 27 Z" fill={f} />
          <path d="M73 38 L74 8 L53 27 Z" fill={f} />
          <path d="M30 31 L30 16 L41 27 Z" fill="#1c1917" />
          <path d="M70 31 L70 16 L59 27 Z" fill="#1c1917" />
        </g>
      );
    case 'panda':
      return (
        <g fill="#1c1917">
          <circle cx="30" cy="26" r="9" />
          <circle cx="70" cy="26" r="9" />
        </g>
      );
    case 'bunny':
      return (
        <g>
          <ellipse cx="39" cy="14" rx="7" ry="18" fill={f} transform="rotate(-10 39 14)" />
          <ellipse cx="61" cy="14" rx="7" ry="18" fill={f} transform="rotate(10 61 14)" />
          <ellipse cx="39" cy="15" rx="3.5" ry="13" fill={inner} transform="rotate(-10 39 15)" />
          <ellipse cx="61" cy="15" rx="3.5" ry="13" fill={inner} transform="rotate(10 61 15)" />
        </g>
      );
    case 'bear':
      return (
        <g>
          <circle cx="30" cy="26" r="9" fill={f} />
          <circle cx="70" cy="26" r="9" fill={f} />
          <circle cx="30" cy="26" r="4.5" fill={shade(f, -0.15)} />
          <circle cx="70" cy="26" r="4.5" fill={shade(f, -0.15)} />
        </g>
      );
    case 'person':
      return (
        <g fill={l.skin}>
          <circle cx="28" cy="46" r="4.5" />
          <circle cx="72" cy="46" r="4.5" />
        </g>
      );
    default:
      return null;
  }
}

function HairBack({ l }: { l: Look }) {
  if (l.kind !== 'person') return null;
  const c = l.hairColor;
  if (l.hair === 'long') return <path d="M26 42 C22 66 28 80 34 84 L66 84 C72 80 78 66 74 42 Z" fill={c} />;
  if (l.hair === 'ponytail') return <path d="M68 30 C88 36 88 64 76 74 C80 58 76 44 66 38 Z" fill={c} />;
  if (l.hair === 'bun') return <circle cx="50" cy="17" r="8.5" fill={c} />;
  return null;
}

function HairFront({ l }: { l: Look }) {
  if (l.kind !== 'person' || l.hair === 'none') return null;
  const c = l.hairColor;
  switch (l.hair) {
    case 'spiky':
      return <path d="M27 44 L28 27 L35 31 L38 17 L45 27 L51 14 L56 27 L63 17 L65 30 L72 25 L73 44 C66 33 56 30 50 30 C42 30 33 34 27 44 Z" fill={c} />;
    case 'curly':
      return (
        <g fill={c}>
          {[[30, 36], [34, 27], [42, 22], [50, 20], [58, 22], [66, 27], [70, 36]].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="8" />
          ))}
        </g>
      );
    default:
      // short, long, bun and ponytail share a side-swept fringe
      return <path d="M27 44 C26 26 38 20 51 20 C64 20 74 28 73 44 C68 36 62 32 56 31 C50 36 38 36 27 44 Z" fill={c} />;
  }
}

function Face({ l }: { l: Look }) {
  const animal = l.kind !== 'person';
  const dark = l.kind === 'panda' ? '#fafaf9' : '#1c1917';
  const masked = l.extra.includes('mask');
  const eye = (x: number, wink = false) => {
    if (l.eyes === 'happy' || wink) return <path d={`M${x - 4.5} ${48} Q${x} ${42} ${x + 4.5} ${48}`} stroke={dark} strokeWidth="2.6" fill="none" strokeLinecap="round" />;
    if (l.eyes === 'focused')
      return (
        <g>
          <ellipse cx={x} cy={47} rx="4" ry="3.2" fill={dark} />
          <path d={`M${x - 6} ${x < 50 ? 41 : 43} L${x + 6} ${x < 50 ? 43 : 41}`} stroke={dark} strokeWidth="2.4" strokeLinecap="round" />
        </g>
      );
    if (l.eyes === 'sparkle')
      return (
        <g>
          <circle cx={x} cy={47} r="4.6" fill={dark} />
          <circle cx={x + 1.6} cy={45.4} r="1.7" fill="white" />
          <circle cx={x - 1.6} cy={48.6} r="0.9" fill="white" />
        </g>
      );
    return (
      <g>
        <circle cx={x} cy={47} r="3.8" fill={dark} />
        <circle cx={x + 1.3} cy={45.8} r="1.2" fill="white" />
      </g>
    );
  };
  return (
    <g>
      {l.kind === 'panda' && (
        <g fill="#1c1917">
          <ellipse cx="40" cy="47" rx="7" ry="8.5" transform="rotate(20 40 47)" />
          <ellipse cx="60" cy="47" rx="7" ry="8.5" transform="rotate(-20 60 47)" />
        </g>
      )}
      {l.kind === 'fox' && !masked && (
        <g fill="#fafaf9">
          <ellipse cx="40" cy="58" rx="11" ry="8" />
          <ellipse cx="60" cy="58" rx="11" ry="8" />
        </g>
      )}
      {(l.kind === 'bear' || l.kind === 'dog') && !masked && <ellipse cx="50" cy="57" rx="11" ry="8.5" fill={shade(l.skin, 0.18)} />}
      {eye(40)}
      {eye(60, l.eyes === 'wink')}
      {!masked && (
        <g>
          {animal ? (
            <path d="M46.5 53 L53.5 53 L50 57 Z" fill={l.kind === 'cat' || l.kind === 'bunny' ? '#f472b6' : '#1c1917'} />
          ) : (
            <path d="M48.5 53 Q50 55 51.5 53" stroke={shade(l.skin, -0.25)} strokeWidth="1.6" fill="none" strokeLinecap="round" />
          )}
          <path d={animal ? 'M44 59 Q47 62 50 59 Q53 62 56 59' : 'M43 59 Q50 65 57 59'} stroke="#7f1d1d" strokeWidth="2.2" fill="none" strokeLinecap="round" />
          <circle cx="34" cy="56" r="3.5" fill="#fb7185" opacity="0.35" />
          <circle cx="66" cy="56" r="3.5" fill="#fb7185" opacity="0.35" />
        </g>
      )}
      {l.kind === 'cat' && !masked && (
        <g stroke={shade(l.skin, -0.35)} strokeWidth="1.2" strokeLinecap="round">
          <path d="M30 54 L40 56" />
          <path d="M30 59 L40 58" />
          <path d="M70 54 L60 56" />
          <path d="M70 59 L60 58" />
        </g>
      )}
    </g>
  );
}

function Body({ l }: { l: Look }) {
  const c = l.outfitColor, d = shade(c, -0.12), lt = shade(c, 0.22);
  return (
    <g>
      {l.outfit === 'hoodie' && <path d="M22 66 C20 40 80 40 78 66 Z" fill={d} />}
      <rect x="43" y="60" width="14" height="14" rx="4" fill={l.kind === 'person' ? l.skin : l.skin} />
      <path d="M12 100 C12 80 28 71 50 71 C72 71 88 80 88 100 Z" fill={c} />
      {l.outfit === 'ninja' && (
        <g>
          <path d="M38 72 L50 92 L62 72" stroke={lt} strokeWidth="4" fill="none" />
          <path d="M14 96 L86 96" stroke="#ef4444" strokeWidth="5" />
        </g>
      )}
      {l.outfit === 'hoodie' && (
        <g stroke={lt} strokeWidth="2" strokeLinecap="round">
          <path d="M45 74 L44 86" />
          <path d="M55 74 L56 86" />
        </g>
      )}
      {l.outfit === 'tee' && <path d="M40 71 Q50 79 60 71" fill={l.skin} />}
      {l.outfit === 'jacket' && (
        <g>
          <path d="M42 71 L50 100 L58 71 Q50 76 42 71 Z" fill="#f8fafc" />
          <path d="M40 71 L48 90 L44 100 L30 100 Z" fill={lt} opacity="0.5" />
          <path d="M60 71 L52 90 L56 100 L70 100 Z" fill={lt} opacity="0.5" />
        </g>
      )}
    </g>
  );
}

function Extras({ l, front }: { l: Look; front: boolean }) {
  const has = (x: string) => l.extra.includes(x);
  const accent = '#f43f5e';
  if (!front)
    return has('headband') ? (
      <g fill="#ef4444">
        <path d="M70 36 C80 34 86 40 88 46 C82 44 78 42 72 40 Z" />
        <path d="M70 38 C78 42 82 50 82 56 C78 50 74 46 70 42 Z" />
      </g>
    ) : null;
  return (
    <g>
      {has('mask') && <path d="M27 50 Q50 55 73 50 L71 60 Q60 72 50 72 Q40 72 29 60 Z" fill={shade(l.outfitColor, 0.08)} stroke={shade(l.outfitColor, -0.2)} strokeWidth="1" />}
      {has('headband') && (
        <g>
          <path d="M27 35 Q50 26 73 35 L73 41 Q50 32 27 41 Z" fill="#ef4444" />
          <circle cx="50" cy="32" r="3" fill="#fde047" />
        </g>
      )}
      {has('glasses') && (
        <g stroke="#0f172a" strokeWidth="2" fill="rgba(255,255,255,0.18)">
          <circle cx="40" cy="47" r="7" />
          <circle cx="60" cy="47" r="7" />
          <path d="M47 47 L53 47" />
        </g>
      )}
      {has('star') && <path d="M66 57 L67.6 60.2 L71 60.6 L68.5 63 L69.2 66.4 L66 64.7 L62.8 66.4 L63.5 63 L61 60.6 L64.4 60.2 Z" fill="#fde047" />}
      {has('headphones') && (
        <g>
          <path d="M24 46 C24 18 76 18 76 46" stroke="#0f172a" strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="18" y="39" width="11" height="17" rx="5" fill={accent} stroke="#0f172a" strokeWidth="2" />
          <rect x="71" y="39" width="11" height="17" rx="5" fill={accent} stroke="#0f172a" strokeWidth="2" />
        </g>
      )}
      {has('notes') && (
        <g fill="#fde047" stroke="#0f172a" strokeWidth="0.8" fontFamily="system-ui" fontWeight="900">
          <text x="80" y="22" fontSize="15">♪</text>
          <text x="6" y="30" fontSize="13">♫</text>
          <text x="84" y="66" fontSize="11">♪</text>
        </g>
      )}
    </g>
  );
}

export function LookSvg({ look, size = 64 }: { look: Look; size?: number }) {
  const id = useId().replace(/:/g, '');
  const l = look;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label="avatar" style={{ display: 'block' }}>
      <defs>
        <clipPath id={'c' + id}>
          <circle cx="50" cy="50" r="50" />
        </clipPath>
      </defs>
      <g clipPath={`url(#c${id})`}>
        <rect width="100" height="100" fill={l.bg} />
        <circle cx="50" cy="50" r="40" fill="white" opacity="0.12" />
        <Extras l={l} front={false} />
        <Body l={l} />
        <HairBack l={l} />
        <Ears l={l} />
        <circle cx="50" cy="45" r={l.kind === 'person' ? 22 : 23} fill={l.skin} />
        <Face l={l} />
        <HairFront l={l} />
        <Extras l={l} front />
      </g>
    </svg>
  );
}

/** A player's avatar: their built look, or their emoji. */
export function Avatar({ p, size = 44 }: { p: Pick<Profile, 'avatar' | 'color' | 'look'>; size?: number }) {
  if (p.look) return <span className="avatar-svg" style={{ width: size, height: size }}><LookSvg look={p.look} size={size} /></span>;
  return (
    <span className="avatar-emoji" style={{ width: size, height: size, fontSize: size * 0.6, background: p.color }}>
      {p.avatar}
    </span>
  );
}

/** The avatar builder: presets, then every part. */
export function AvatarBuilder({ look, onChange }: { look: Look; onChange: (l: Look) => void }) {
  const set = (part: Partial<Look>) => onChange({ ...look, ...part });
  const person = look.kind === 'person';
  const toggle = (x: string) => set({ extra: look.extra.includes(x) ? look.extra.filter((e) => e !== x) : [...look.extra, x] });
  const Opt = ({ part, children, on, label }: { part: Partial<Look>; children?: React.ReactNode; on: boolean; label: string }) => (
    <button className={'look-opt' + (on ? ' sel' : '')} onClick={() => set(part)} aria-label={label} aria-pressed={on} title={label}>
      {children ?? <LookSvg look={{ ...look, ...part }} size={52} />}
    </button>
  );
  const Swatches = ({ colors, k }: { colors: string[]; k: 'skin' | 'hairColor' | 'outfitColor' | 'bg' }) => (
    <div className="color-grid">
      {colors.map((c) => (
        <button key={c} className={'color-opt' + (look[k] === c ? ' sel' : '')} style={{ background: c }} onClick={() => set({ [k]: c } as Partial<Look>)} aria-label={c} />
      ))}
    </div>
  );
  return (
    <div className="builder">
      <div className="builder-preview">
        <LookSvg look={look} size={150} />
      </div>
      <div className="builder-parts">
        <h4>Start from</h4>
        <div className="look-row">
          {PRESETS.map((pr) => (
            <button key={pr.name} className="look-opt preset" onClick={() => onChange({ ...pr.look, extra: [...pr.look.extra] })}>
              <LookSvg look={pr.look} size={52} />
              <span className="tiny">{pr.name}</span>
            </button>
          ))}
        </div>
        <h4>Who are you?</h4>
        <div className="look-row">
          {KINDS.map((k) => (
            <Opt key={k.id} label={k.label} on={look.kind === k.id} part={{ kind: k.id, skin: k.id === 'person' ? (SKINS.includes(look.skin) ? look.skin : SKINS[2]) : k.id === 'panda' ? '#fafaf9' : SKINS.includes(look.skin) ? (k.id === 'fox' ? FURS[0] : FURS[2]) : look.skin }} />
          ))}
        </div>
        <h4>{person ? 'Skin' : 'Fur'}</h4>
        <Swatches colors={person ? SKINS : FURS} k="skin" />
        {person && (
          <>
            <h4>Hair</h4>
            <div className="look-row">
              {HAIRS.map((h) => <Opt key={h} label={h} on={look.hair === h} part={{ hair: h }} />)}
            </div>
            <Swatches colors={HAIR_COLORS} k="hairColor" />
          </>
        )}
        <h4>Eyes</h4>
        <div className="look-row">
          {EYES.map((e) => <Opt key={e} label={e} on={look.eyes === e} part={{ eyes: e }} />)}
        </div>
        <h4>Outfit</h4>
        <div className="look-row">
          {OUTFITS.map((o) => <Opt key={o} label={o} on={look.outfit === o} part={{ outfit: o }} />)}
        </div>
        <Swatches colors={OUTFIT_COLORS} k="outfitColor" />
        <h4>Extras</h4>
        <div className="preset-row">
          {EXTRAS.map((x) => (
            <button key={x.id} className={'chip' + (look.extra.includes(x.id) ? ' on' : '')} onClick={() => toggle(x.id)} aria-pressed={look.extra.includes(x.id)}>{x.label}</button>
          ))}
        </div>
        <h4>Background</h4>
        <Swatches colors={BGS} k="bg" />
      </div>
    </div>
  );
}
