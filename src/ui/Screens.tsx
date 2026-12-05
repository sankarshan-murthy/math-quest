import { useState } from 'react';
import { TRACKS, Track, unitsFor, roleFor, ALL_SKILLS, SKILL_BY_ID, searchSkills, Unit } from '../skills';
import { Skill } from '../skills/types';
import { masteryPct, playerLevel } from '../engine/adaptive';
import { Profile, Store, updateProfile, setStore, dayStreak, today, weekXp, AVATARS, COLORS, exportCode, importCode } from '../store';
import { BADGES } from '../badges';
import { useEffect } from 'react';
import { onStatus, SyncStatus, syncAvailable, familyKey, familyLink, createFamily, leaveFamily, joinFamily } from '../sync';
import { Tex, MathText } from './MathText';
import { sfx } from './sound';

// ---------- Shared bits ----------

export function Ring({ pct, size = 54, color = '#a78bfa', children }: { pct: number; size?: number; color?: string; children?: React.ReactNode }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size}>
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.1)" strokeWidth={6} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={6} fill="none" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} strokeLinecap="round" transform={`rotate(-90 ${size / 2} ${size / 2})`} style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="ring-inner">{children}</div>
    </div>
  );
}

function XpBar({ p }: { p: Profile }) {
  const { level, into, need } = playerLevel(p.xp);
  return (
    <div className="xpbar">
      <div className="lvl-badge" style={{ background: p.color }}>Lv {level}</div>
      <div className="bar"><div className="fill" style={{ width: `${(100 * into) / need}%`, background: `linear-gradient(90deg, ${p.color}, #facc15)` }} /></div>
      <div className="muted small">{into}/{need} XP</div>
    </div>
  );
}

// ---------- Profile picker ----------

export function ProfilePicker({ store, onPick, onParent }: { store: Store; onPick: (id: string) => void; onParent: () => void }) {
  return (
    <div className="picker">
      <div className="logo">
        <span className="logo-icon">∑</span> Math<span className="grad">Quest</span>
      </div>
      <p className="tagline">Who's ready to level up?</p>
      <div className="profile-cards">
        {store.profiles.map((p, i) => (
          <button key={p.id} className="profile-card" style={{ ['--c' as any]: p.color, animationDelay: `${i * 0.12}s` }} onClick={() => { sfx.click(); onPick(p.id); }}>
            <div className="avatar">{p.avatar}</div>
            <div className="pname">{p.name}</div>
            <div className="muted small">{p.track ? `Math ${p.track} · Lv ${playerLevel(p.xp).level}` : 'Tap to set up'}</div>
            {dayStreak(p) > 0 && <div className="flame">🔥 {dayStreak(p)} day{dayStreak(p) > 1 ? 's' : ''}</div>}
          </button>
        ))}
      </div>
      <button className="ghost parent-btn" onClick={onParent}>👨‍👩‍👧 Parent view</button>
    </div>
  );
}

// ---------- First-time setup ----------

export function Setup({ p, onDone }: { p: Profile; onDone: () => void }) {
  const [track, setTrack] = useState<Track | null>(p.track);
  const [avatar, setAvatar] = useState(p.avatar);
  const [color, setColor] = useState(p.color);
  return (
    <div className="setup">
      <h1>Hi {p.name}! Let's set you up ✨</h1>
      <h3>Which math class are you in?</h3>
      <div className="track-cards">
        {(Object.keys(TRACKS) as Track[]).map((t) => (
          <button key={t} className={'track-card' + (track === t ? ' sel' : '')} onClick={() => setTrack(t)}>
            <div className="track-name">Math {t}</div>
            <div className="small">{TRACKS[t].label}</div>
            <div className="muted small">{TRACKS[t].blurb}</div>
          </button>
        ))}
      </div>
      <h3>Pick your avatar</h3>
      <div className="avatar-grid">
        {AVATARS.map((a) => (
          <button key={a} className={'avatar-opt' + (avatar === a ? ' sel' : '')} onClick={() => setAvatar(a)}>{a}</button>
        ))}
      </div>
      <h3>Pick your color</h3>
      <div className="color-grid">
        {COLORS.map((c) => (
          <button key={c} className={'color-opt' + (color === c ? ' sel' : '')} style={{ background: c }} onClick={() => setColor(c)} />
        ))}
      </div>
      <div className="muted small">Not sure? Every skill starts easy and adapts to you within a few questions, and you can change this later.</div>
      <button className="primary big" disabled={!track} onClick={() => { updateProfile(p.id, (x) => ({ ...x, track, avatar, color })); onDone(); }}>
        Let's go! 🚀
      </button>
    </div>
  );
}

// ---------- Home ----------

export function Home({ p, store, onMix, onMap, onTrophies, onSwitch, onSettings, onPrep, onResumePrep }: { p: Profile; store: Store; onMix: () => void; onMap: () => void; onTrophies: () => void; onSwitch: () => void; onSettings: () => void; onPrep: () => void; onResumePrep: () => void }) {
  const doneToday = p.days[today()] || 0;
  const goalPct = Math.min(100, Math.round((100 * doneToday) / p.dailyGoal));
  const units = unitsFor(p.track!);
  const coreSkills = ALL_SKILLS.filter((s) => roleFor(p.track!, s) === 'core');
  const coreMastery = Math.round(coreSkills.reduce((s, k) => s + masteryPct(p.skills[k.id]), 0) / coreSkills.length);
  const weak = ALL_SKILLS.map((s) => ({ s, st: p.skills[s.id] }))
    .filter((x) => x.st && x.st.recent.length >= 3)
    .map((x) => ({ ...x, acc: x.st!.recent.filter(Boolean).length / x.st!.recent.length }))
    .filter((x) => x.acc < 0.7)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3);
  const board = store.profiles.filter((x) => x.track).map((x) => ({ x, w: weekXp(x) })).sort((a, b) => b.w - a.w);
  return (
    <div className="home">
      <header className="home-head">
        <button className="me" onClick={onSwitch} title="Switch player">
          <span className="avatar sm" style={{ background: p.color }}>{p.avatar}</span>
          <span>{p.name}</span>
        </button>
        <div className="head-right">
          {dayStreak(p) > 0 && <div className="streak" title={`${dayStreak(p)}-day streak`}>🔥 {dayStreak(p)}</div>}
          <SyncBadge />
          <button className="icon-btn" onClick={onSettings} aria-label="Settings">⚙️</button>
        </div>
        <XpBar p={p} />
      </header>

      <section className="hero">
        <div className="hero-left">
          <h1>Ready, {p.name}? <span className="wave">👋</span></h1>
          <p className="muted">10 questions picked just for you.</p>
          <button className="primary huge" onClick={() => { sfx.click(); onMix(); }}>
            ⚡ Quick Mix
          </button>
          <div className="hero-buttons">
            {p.focus ? (
              <button className="secondary prep-btn" onClick={onResumePrep}>🎯 Test Prep: {p.focus.label}</button>
            ) : null}
            <button className="secondary" onClick={onPrep}>{p.focus ? '✏️ Change test' : '🎯 Test Prep'}</button>
            <button className="secondary" onClick={onMap}>🗺️ Skill Map</button>
            <button className="secondary" onClick={onTrophies}>🏆 Trophies ({p.badges.length}/{BADGES.length})</button>
          </div>
        </div>
        <div className="hero-right">
          <Ring pct={goalPct} size={150} color={goalPct >= 100 ? '#34d399' : p.color}>
            <div className="goal-num">{doneToday}</div>
            <div className="muted small">of {p.dailyGoal} today</div>
          </Ring>
          <div className="muted small center">{goalPct >= 100 ? 'Daily goal smashed! 🎉' : 'Daily goal'}</div>
        </div>
      </section>

      <section className="cards3">
        <div className="card">
          <h3>📊 Math {p.track} progress</h3>
          <div className="big-num">{coreMastery}%</div>
          <div className="bar"><div className="fill" style={{ width: `${coreMastery}%`, background: p.color }} /></div>
          <div className="muted small">of your class skills mastered</div>
        </div>
        <div className="card">
          <h3>🎯 Practice next</h3>
          {weak.length ? (
            weak.map(({ s, acc }) => (
              <div key={s.id} className="weak-row">
                <span>{s.name}</span>
                <span className="muted small">{Math.round(acc * 100)}%</span>
              </div>
            ))
          ) : (
            <div className="muted small">No weak spots yet. Keep playing and I'll find them!</div>
          )}
        </div>
        <div className="card">
          <h3>🏅 This week</h3>
          {board.map(({ x, w }, i) => (
            <div key={x.id} className={'board-row' + (x.id === p.id ? ' me' : '')}>
              <span>{i === 0 && w > 0 ? '👑' : `${i + 1}.`}</span>
              <span>{x.avatar} {x.name}</span>
              <span className="muted">{w} XP</span>
            </div>
          ))}
          <div className="muted tiny">Effort points: every question counts!</div>
        </div>
      </section>

      <section>
        <h2 className="section-title">Your worlds</h2>
        <div className="world-strip">
          {units.filter((u) => ['core', 'stretch'].includes(roleFor(p.track!, u.skills[0]))).map((u) => {
            const pct = Math.round(u.skills.reduce((s, k) => s + masteryPct(p.skills[k.id]), 0) / u.skills.length);
            const role = roleFor(p.track!, u.skills[0]);
            return (
              <button key={u.name} className="world-chip" style={{ ['--c' as any]: u.color }} onClick={onMap}>
                <span className="wemoji">{u.emoji}</span>
                <span className="wname">{u.name.split(':')[0]}</span>
                <span className="wsub">{u.sub}</span>
                <span className="muted tiny">{role === 'core' ? 'Your class' : role === 'stretch' ? 'Stretch' : role === 'review' ? 'Review' : 'Challenge'} · {pct}%</span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

// ---------- Skill map ----------

export function SkillMap({ p, onPractice, onBack }: { p: Profile; onPractice: (id: string) => void; onBack: () => void }) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  // your class and stretch goals are open; review and next year's math fold away until tapped
  const [open, setOpen] = useState<Record<string, boolean>>({ core: true, stretch: true });
  const units = unitsFor(p.track!);
  const unitOf = (s: Skill) => units.find((u) => u.skills.includes(s))!;
  const groups: { title: string; role: string }[] = [
    { title: 'Your class: Math ' + p.track, role: 'core' },
    { title: 'Stretch goals', role: 'stretch' },
    { title: 'Review', role: 'review' },
    { title: 'Challenge zone (next year\'s math!)', role: 'challenge' },
  ];
  const toggleSkip = (id: string) => updateProfile(p.id, (x) => ({ ...x, skipped: x.skipped.includes(id) ? x.skipped.filter((s) => s !== id) : [...x.skipped, id] }));
  const node = (s: Skill, u: Unit, showWorld = false) => {
    const st = p.skills[s.id];
    const pct = masteryPct(st);
    const skipped = p.skipped.includes(s.id);
    return (
      <button key={s.id} className={'node' + (st?.mastered ? ' mastered' : '') + (skipped ? ' skipped' : '')} onClick={() => (editing ? toggleSkip(s.id) : onPractice(s.id))}>
        <Ring pct={pct} color={st?.mastered ? '#facc15' : u.color} size={58}>
          <span className="node-lvl">{st?.mastered ? '⭐' : st ? st.level : '·'}</span>
        </Ring>
        <div className="node-name">{s.name}</div>
        {showWorld && <div className="tiny" style={{ color: u.color }}>{u.emoji} {u.name.split(':')[0]}</div>}
        <div className="tiny muted" title={s.std}>{skipped ? 'skipped' : st ? `${st.correct}/${st.attempts} right` : 'new'}</div>
      </button>
    );
  };
  const found = searchSkills(query);
  return (
    <div className="map">
      <div className="page-head">
        <button className="back-btn" onClick={onBack}>‹ Home</button>
        <h1>🗺️ Skill Map</h1>
        <button className={'ghost' + (editing ? ' on' : '')} onClick={() => setEditing((e) => !e)}>{editing ? 'Done' : 'Skip topics'}</button>
      </div>
      <input className="skill-search" type="search" placeholder="🔍 Find a skill (like inequalities, slope, parabola…)" value={query} onChange={(e) => setQuery(e.target.value)} autoComplete="off" autoCorrect="off" spellCheck={false} />
      {editing && <div className="nudge">Tap a skill to skip it (it won't show up in Quick Mix). Tap again to bring it back.</div>}
      {query.trim() ? (
        <div className="world">
          {found.length ? (
            <div className="skill-nodes">{found.map((s) => node(s, unitOf(s), true))}</div>
          ) : (
            <div className="muted">No skills match "{query.trim()}". Try a shorter word.</div>
          )}
        </div>
      ) : (
        groups.map((g) => {
          const us = units.filter((u) => roleFor(p.track!, u.skills[0]) === g.role);
          if (!us.length) return null;
          return (
            <div key={g.role}>
              <button className="section-toggle" aria-expanded={!!open[g.role]} onClick={() => setOpen((o) => ({ ...o, [g.role]: !o[g.role] }))}>
                <h2 className="section-title">{g.title}</h2>
                <span className="muted small">{us.reduce((n, u) => n + u.skills.length, 0)} skills {open[g.role] ? '▾' : '▸'}</span>
              </button>
              {open[g.role] && <div className="worlds">
                {us.map((u) => (
                  <div key={u.name} className="world" style={{ ['--c' as any]: u.color }}>
                    <div className="world-head">
                      <span className="wemoji big">{u.emoji}</span>
                      <div>
                        <div className="wtitle">{u.name.split(':')[0]}</div>
                        <div className="muted small">{u.sub}</div>
                      </div>
                    </div>
                    <div className="skill-nodes">{u.skills.map((s) => node(s, u))}</div>
                  </div>
                ))}
              </div>}
            </div>
          );
        })
      )}
    </div>
  );
}

// ---------- Trophies ----------

export function Trophies({ p, onBack }: { p: Profile; onBack: () => void }) {
  return (
    <div className="trophies">
      <div className="page-head">
        <button className="back-btn" onClick={onBack}>‹ Home</button>
        <h1>🏆 Trophies</h1>
        <span />
      </div>
      <div className="badge-grid">
        {BADGES.map((b) => {
          const have = p.badges.includes(b.id);
          return (
            <div key={b.id} className={'badge' + (have ? ' have' : '')}>
              <div className="bemoji">{have ? b.emoji : '🔒'}</div>
              <div className="bname">{b.name}</div>
              <div className="muted small">{b.desc}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------- Settings (per player) ----------

export function Settings({ p, store, onBack, onSetup }: { p: Profile; store: Store; onBack: () => void; onSetup: () => void }) {
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  return (
    <div className="settings">
      <div className="page-head">
        <button className="back-btn" onClick={onBack}>‹ Home</button>
        <h1>⚙️ Settings</h1>
        <span />
      </div>
      <div className="card">
        <h3>Sound effects</h3>
        <button className="secondary" onClick={() => setStore((s) => ({ ...s, sound: !s.sound }))}>{store.sound ? '🔊 On' : '🔇 Off'}</button>
      </div>
      <div className="card">
        <h3>Daily goal</h3>
        <div className="seg">
          {[10, 15, 25, 40].map((g) => (
            <button key={g} className={p.dailyGoal === g ? 'on' : ''} onClick={() => updateProfile(p.id, (x) => ({ ...x, dailyGoal: g }))}>{g} questions</button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>Class, avatar and color</h3>
        <button className="secondary" onClick={onSetup}>Change</button>
      </div>
      <FamilySync />
      <div className="card">
        <h3>Move my progress with a code (no internet sync)</h3>
        <p className="muted small">Progress is saved in this browser. To continue on another device, copy this code there under Settings → "Load progress".</p>
        <textarea readOnly value={exportCode(p)} rows={3} onFocus={(e) => e.currentTarget.select()} />
        <button className="secondary" onClick={() => { navigator.clipboard?.writeText(exportCode(p)); setMsg('Copied!'); }}>📋 Copy code</button>
        <h3 style={{ marginTop: 18 }}>Load progress</h3>
        <textarea value={code} onChange={(e) => setCode(e.target.value)} rows={3} placeholder="Paste a progress code" />
        <button
          className="secondary"
          onClick={() => {
            const np = importCode(code);
            if (!np) return setMsg("That code didn't work. Make sure you copied all of it.");
            if (np.name !== p.name && !confirm(`This code is for ${np.name}. Load it into ${p.name}'s profile anyway?`)) return;
            updateProfile(p.id, () => ({ ...np, id: p.id }));
            setMsg('Progress loaded! 🎉');
          }}
        >
          ⬇️ Load
        </button>
        {msg && <div className="nudge">{msg}</div>}
      </div>
    </div>
  );
}

// ---------- Parent dashboard ----------

export function Parent({ store, onBack }: { store: Store; onBack: () => void }) {
  const [sel, setSel] = useState(store.profiles[0].id);
  const p = store.profiles.find((x) => x.id === sel)!;
  const attempts = Object.values(p.skills).reduce((s, k) => s + k.attempts, 0);
  const correct = Object.values(p.skills).reduce((s, k) => s + k.correct, 0);
  const activeDays = Object.keys(p.days).length;
  const last14 = Array.from({ length: 14 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (13 - i));
    return { day: today(d), n: p.days[today(d)] || 0, label: d.toLocaleDateString(undefined, { weekday: 'narrow' }) };
  });
  const maxN = Math.max(5, ...last14.map((d) => d.n));
  const mistakes = p.log.filter((a) => !a.ok).slice(-12).reverse();
  return (
    <div className="parent">
      <div className="page-head">
        <button className="back-btn" onClick={onBack}>‹ Back</button>
        <h1>👨‍👩‍👧 Parent view</h1>
        <span />
      </div>
      <div className="seg">
        {store.profiles.map((x) => (
          <button key={x.id} className={sel === x.id ? 'on' : ''} onClick={() => setSel(x.id)}>{x.avatar} {x.name}</button>
        ))}
      </div>
      {!p.track ? (
        <>
          <div className="card">{p.name} hasn't set up a profile on this device yet. To bring over progress from another device, join the family link below.</div>
          <FamilySync />
        </>
      ) : (
        <>
          <div className="cards4">
            <div className="card stat"><div className="v">{attempts}</div><div className="l">questions answered</div></div>
            <div className="card stat"><div className="v">{attempts ? Math.round((100 * correct) / attempts) : 0}%</div><div className="l">accuracy</div></div>
            <div className="card stat"><div className="v">{Math.round(p.seconds / 60)}</div><div className="l">minutes practiced</div></div>
            <div className="card stat"><div className="v">{activeDays}</div><div className="l">active days · 🔥 {dayStreak(p)} streak</div></div>
          </div>
          <div className="card">
            <h3>Last 14 days</h3>
            <div className="spark">
              {last14.map((d) => (
                <div key={d.day} className="spark-col" title={`${d.day}: ${d.n} questions`}>
                  <div className="spark-bar" style={{ height: `${(100 * d.n) / maxN}%`, background: p.color }} />
                  <div className="tiny muted">{d.label}</div>
                </div>
              ))}
            </div>
          </div>
          <div className="card">
            <h3>Skills (Math {p.track})</h3>
            <table className="skill-table">
              <thead>
                <tr><th>Skill</th><th>Standard</th><th>Level</th><th>Recent</th><th>Overall</th></tr>
              </thead>
              <tbody>
                {unitsFor(p.track).flatMap((u) =>
                  u.skills.map((s) => {
                    const st = p.skills[s.id];
                    const recent = st?.recent.length ? Math.round((100 * st.recent.filter(Boolean).length) / st.recent.length) : null;
                    const role = roleFor(p.track!, s);
                    return (
                      <tr key={s.id} className={recent !== null && recent < 60 ? 'weak' : ''}>
                        <td>{u.emoji} {s.name} {role !== 'core' && <span className="tag">{role}</span>} {p.skipped.includes(s.id) && <span className="tag">skipped</span>}</td>
                        <td className="muted small">{s.std}</td>
                        <td>{st ? (st.mastered ? '⭐ mastered' : `${st.level} / 5`) : '-'}</td>
                        <td>{recent !== null ? `${recent}%` : '-'}</td>
                        <td className="muted">{st ? `${st.correct}/${st.attempts}` : '-'}</td>
                      </tr>
                    );
                  }),
                )}
              </tbody>
            </table>
          </div>
          <div className="card">
            <h3>Recent mistakes</h3>
            {mistakes.length === 0 && <div className="muted">None yet!</div>}
            {mistakes.map((m, i) => (
              <div key={i} className="mistake">
                <div className="small muted">{SKILL_BY_ID[m.skill]?.name} · level {m.level} · {new Date(m.ts).toLocaleString()}</div>
                <div><MathText text={m.prompt || ''} /></div>
                <div className="small">Answered: <code>{m.given}</code> · Correct: {m.correct && <Tex tex={m.correct} />}</div>
              </div>
            ))}
          </div>
          <FamilySync />
          <div className="card">
            <h3>Reset</h3>
            <button
              className="danger"
              onClick={() => {
                if (confirm(`Erase ALL of ${p.name}'s progress on this device? This cannot be undone.`))
                  updateProfile(p.id, (x) => ({ ...x, xp: 0, skills: {}, log: [], days: {}, badges: [], bestCombo: 0, seconds: 0 }));
              }}
            >
              Reset {p.name}'s progress
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------- Test Prep ----------

const PRESETS: { label: string; units: string[] }[] = [
  { label: '8.2 Algebra test', units: ['Line Lab', 'Power Plant', 'Polynomial Peak', 'Quadratic Quest', 'Function Forest'] },
  { label: 'Factoring & quadratics', units: ['Polynomial Peak', 'Quadratic Quest'] },
  { label: '8.2 Geometry (all)', units: ['Congruence Castle', 'Similarity Springs', 'Solid City', 'Coordinate Cove', 'Circle Circus', 'Transform Tower'] },
  { label: 'Congruence, proofs & constructions', units: ['Congruence Castle', 'Transform Tower'] },
  { label: 'Similarity, proofs & trig', units: ['Similarity Springs'] },
  { label: '3-D shapes & volume', units: ['Solid City'] },
  { label: 'Coordinate geometry', units: ['Coordinate Cove'] },
  { label: 'Circles', units: ['Circle Circus'] },
  { label: 'Unit circle & Pre-Calc', units: ['Trig Temple', 'Summit'] },
  { label: 'Math 7 test', units: ['Number Ninjas', 'Ratio Rapids', 'Expression Engine', 'Shape Shop', 'Chance Canyon'] },
  { label: 'Grade 8 test', units: ['Power Plant', 'Line Lab', 'Transform Tower'] },
];

export function TestPrep({ p, onStart, onBack }: { p: Profile; onStart: (skills: string[], label: string) => void; onBack: () => void }) {
  const units = unitsFor(p.track!);
  const short = (n: string) => n.split(':')[0];
  const [sel, setSel] = useState<string[]>(p.focus?.units ?? []);
  const [label, setLabel] = useState(p.focus?.label ?? '');
  const toggle = (u: string) => {
    setLabel('');
    setSel((s) => (s.includes(u) ? s.filter((x) => x !== u) : [...s, u]));
  };
  const skills = units.filter((u) => sel.includes(u.name)).flatMap((u) => u.skills.map((s) => s.id));
  const name = label || (sel.length === 1 ? short(sel[0]) : `${sel.length} worlds`);
  return (
    <div className="prep">
      <div className="page-head">
        <button className="back-btn" onClick={onBack}>‹ Home</button>
        <h1>🎯 Test Prep</h1>
        <span />
      </div>
      <p className="muted">Got a test coming up? Pick what it covers. Test Prep mixes questions from just those worlds, starting at your level and pushing you a little further each time.</p>
      <h3>Quick picks</h3>
      <div className="preset-row">
        {PRESETS.map((pr) => (
          <button
            key={pr.label}
            className={'chip' + (label === pr.label ? ' on' : '')}
            onClick={() => {
              setSel(units.filter((u) => pr.units.includes(short(u.name))).map((u) => u.name));
              setLabel(pr.label);
            }}
          >
            {pr.label}
          </button>
        ))}
      </div>
      <h3>Or choose worlds</h3>
      <div className="world-strip">
        {units.map((u) => {
          const on = sel.includes(u.name);
          return (
            <button key={u.name} className={'world-chip pick' + (on ? ' on' : '')} style={{ ['--c' as any]: u.color }} onClick={() => toggle(u.name)}>
              <span className="check">{on ? '✓' : ''}</span>
              <span className="wemoji">{u.emoji}</span>
              <span className="wname">{short(u.name)}</span>
              <span className="muted tiny">{u.name.split(':')[1]}</span>
            </button>
          );
        })}
      </div>
      <div className="actions center">
        <button className="primary big" disabled={!skills.length} onClick={() => { updateProfile(p.id, (x) => ({ ...x, focus: { units: sel, label: name } })); onStart(skills, name); }}>
          Start Test Prep: {skills.length ? name : 'pick something'} 🚀
        </button>
      </div>
    </div>
  );
}

// ---------- Sync UI ----------

export function useSyncStatus(): SyncStatus {
  const [s, setS] = useState<SyncStatus>('off');
  useEffect(() => {
    const off = onStatus(setS);
    return () => {
      off();
    };
  }, []);
  return s;
}

function SyncBadge() {
  const s = useSyncStatus();
  if (s === 'off') return null;
  const label = s === 'synced' ? '☁️ Synced' : s === 'syncing' ? '⏳ Syncing' : '⚠️ Offline';
  return <div className={'sync-badge ' + s} title="Progress syncs across your family's devices">{label}</div>;
}

export function FamilySync() {
  const s = useSyncStatus();
  const [link, setLink] = useState(familyLink());
  const [copied, setCopied] = useState(false);
  const [paste, setPaste] = useState('');
  const [bad, setBad] = useState(false);
  if (!syncAvailable())
    return (
      <div className="card">
        <h3>☁️ Family sync</h3>
        <div className="muted small">Sync isn't switched on yet.</div>
      </div>
    );
  return (
    <div className="card">
      <h3>☁️ Family sync {s !== 'off' && <span className={'sync-badge ' + s}>{s}</span>}</h3>
      {link ? (
        <>
          <p className="small">Open this link on every device the girls use (and bookmark it, or add it to the Home Screen). Progress follows them automatically.</p>
          <div className="link-box">{link}</div>
          <div className="hero-buttons">
            <button className="secondary" onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }}>{copied ? '✓ Copied' : '📋 Copy link'}</button>
            {typeof navigator.share === 'function' && <button className="secondary" onClick={() => navigator.share({ title: 'MathQuest', url: link })}>📤 Share</button>}
            <button className="ghost" onClick={() => { if (confirm('Stop syncing on this device? Progress stays here, and you can rejoin with the family link.')) { leaveFamily(); setLink(null); } }}>Stop syncing here</button>
          </div>
          <p className="muted tiny">Anyone with this link can see and change the progress, so share it only with family.</p>
        </>
      ) : (
        <>
          <p className="small">Create a family link once, from the device with the most progress. Then open the link on the other devices, or paste it below (in the iPhone/iPad app, paste it here).</p>
          <button className="primary" onClick={async () => setLink(await createFamily())}>Create family link</button>
          <div className="join-row">
            <input placeholder="Paste a family link to join it" value={paste} onChange={(e) => { setPaste(e.target.value); setBad(false); }} />
            <button className="secondary" disabled={!paste.trim()} onClick={async () => { if (await joinFamily(paste)) setLink(familyLink()); else setBad(true); }}>Join</button>
          </div>
          {bad && <div className="small" style={{ color: '#fda4af' }}>That doesn't look like a family link. It should end in #f= and a long code.</div>}
        </>
      )}
      {familyKey() === null && link === null && null}
    </div>
  );
}
