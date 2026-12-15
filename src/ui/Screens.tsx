import { useState } from 'react';
import { TRACKS, TRACK_ORDER, Track, trackName, unitsFor, roleFor, ALL_SKILLS, SKILL_BY_ID, searchSkills, searchWorlds, Unit } from '../skills';
import { Skill } from '../skills/types';
import { masteryPct, playerLevel } from '../engine/adaptive';
import { Profile, Store, Look, updateProfile, setStore, dayStreak, today, AVATARS, COLORS, exportCode, importCode, addKid, renameKid, removeKid } from '../store';
import { Avatar, AvatarBuilder, defaultLook } from './Avatar';
import { minutesOn, goalMet, goalStreak, gainsIn, weekStart, youVsYou, bests, addDays } from '../goals';
import { Account, account, onAccount, signIn, signOut, friendlyError, stopWaiting, signInForApp } from '../account';
import { SITE } from '../sync';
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
  const kids = store.profiles.filter((p) => p.id !== 'guest');
  return (
    <div className="picker">
      <div className="logo">
        <span className="logo-icon">∑</span> Math<span className="grad">Quest</span>
      </div>
      <p className="tagline">Who's ready to level up?</p>
      <div className="profile-cards">
        {store.profiles.map((p, i) => (
          <button key={p.id} className="profile-card" style={{ ['--c' as any]: p.color, animationDelay: `${i * 0.12}s` }} onClick={() => { sfx.click(); onPick(p.id); }}>
            <div className="avatar"><Avatar p={p} size={92} /></div>
            <div className="pname">{p.name}</div>
            <div className="muted small">{p.track ? `${trackName(p.track)} · Lv ${playerLevel(p.xp).level}` : 'Tap to set up'}</div>
            {dayStreak(p) > 0 && <div className="flame">🔥 {dayStreak(p)} day{dayStreak(p) > 1 ? 's' : ''}</div>}
          </button>
        ))}
      </div>
      {!kids.length && <p className="muted small center">Parents: sign in and add your kids in the Parent view. Or tap Guest to try it out.</p>}
      <button className="ghost parent-btn" onClick={onParent}>👨‍👩‍👧 Parent view{kids.length ? '' : ': add your kids'}</button>
    </div>
  );
}

// ---------- First-time setup ----------

export function Setup({ p, onDone }: { p: Profile; onDone: () => void }) {
  const [track, setTrack] = useState<Track | null>(p.track && TRACKS[p.track] ? p.track : null);
  const [avatar, setAvatar] = useState(p.avatar);
  const [look, setLook] = useState<Look | undefined>(p.look ?? (p.track ? undefined : defaultLook()));
  const [color, setColor] = useState(p.color);
  return (
    <div className="setup">
      <h1>Hi {p.name}! Let's set you up ✨</h1>
      <h3>Which math class are you in?</h3>
      <p className="muted small">The levels of the Mountain View Whisman School District, plus Above &amp; Beyond for high school math.</p>
      <div className="track-cards">
        {TRACK_ORDER.map((t) => (
          <button key={t} className={'track-card' + (track === t ? ' sel' : '')} onClick={() => setTrack(t)}>
            <div className="track-name">{TRACKS[t].name}</div>
            <div className="small">{TRACKS[t].label}</div>
            <div className="muted small">{TRACKS[t].blurb}</div>
            <div className="muted tiny">{TRACKS[t].next}</div>
          </button>
        ))}
      </div>
      <h3>Make your avatar</h3>
      {look ? (
        <>
          <AvatarBuilder look={look} onChange={setLook} />
          <button className="ghost" onClick={() => setLook(undefined)}>Use an emoji instead</button>
        </>
      ) : (
        <>
          <div className="avatar-grid">
            {AVATARS.map((a) => (
              <button key={a} className={'avatar-opt' + (avatar === a ? ' sel' : '')} onClick={() => setAvatar(a)}>{a}</button>
            ))}
          </div>
          <button className="secondary" onClick={() => setLook(defaultLook())}>🥷 Build my own avatar</button>
        </>
      )}
      <h3>Pick your color</h3>
      <div className="color-grid">
        {COLORS.map((c) => (
          <button key={c} className={'color-opt' + (color === c ? ' sel' : '')} style={{ background: c }} onClick={() => setColor(c)} />
        ))}
      </div>
      <div className="muted small">Not sure? Every skill starts easy and adapts to you within a few questions, and you can change this later.</div>
      <button className="primary big" disabled={!track} onClick={() => { updateProfile(p.id, (x) => ({ ...x, track, avatar, color, look })); onDone(); }}>
        Let's go! 🚀
      </button>
    </div>
  );
}

// ---------- Home ----------

export function Home({ p, store, onMix, onMap, onTrophies, onSwitch, onSettings, onPrep, onResumePrep }: { p: Profile; store: Store; onMix: () => void; onMap: () => void; onTrophies: () => void; onSwitch: () => void; onSettings: () => void; onPrep: () => void; onResumePrep: () => void }) {
  void store;
  const day = today();
  const mins = minutesOn(p, day);
  const goal = p.dailyMinutes || 10;
  const goalPct = Math.min(100, Math.round((100 * mins) / goal));
  const met = goalMet(p, day);
  const streak = goalStreak(p);
  const units = unitsFor(p.track!);
  const coreSkills = ALL_SKILLS.filter((s) => roleFor(p.track!, s) === 'core');
  const coreMastery = Math.round(coreSkills.reduce((s, k) => s + masteryPct(p.skills[k.id]), 0) / Math.max(1, coreSkills.length));
  const weak = ALL_SKILLS.map((s) => ({ s, st: p.skills[s.id] }))
    .filter((x) => x.st && x.st.recent.length >= 3)
    .map((x) => ({ ...x, acc: x.st!.recent.filter(Boolean).length / x.st!.recent.length }))
    .filter((x) => x.acc < 0.7)
    .sort((a, b) => a.acc - b.acc)
    .slice(0, 3);
  // weekly goal: skills leveled up (or mastered) since Monday
  const mon = weekStart();
  const grown = gainsIn(p, mon, 7);
  const weekGoal = p.weeklyGoal || 3;
  const masteredThisWeek = grown.filter((id) => p.skills[id]?.mastered).length;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(mon, i);
    return { d: today(d), label: d.toLocaleDateString(undefined, { weekday: 'narrow' }), met: goalMet(p, today(d)), future: today(d) > day };
  });
  const mine = (u: Unit) => ['core', 'stretch'].includes(roleFor(p.track!, u.skills[0])) || p.addedWorlds.includes(u.name);
  return (
    <div className="home">
      <header className="home-head">
        <button className="me" onClick={onSwitch} title="Switch player">
          <Avatar p={p} size={44} />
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
          <Ring pct={goalPct} size={150} color={met ? '#34d399' : p.color}>
            <div className="goal-num">{mins}</div>
            <div className="muted small">of {goal} min today</div>
          </Ring>
          <div className="small center goal-label">{met ? 'You showed up today! 🎉' : 'Daily goal: just show up'}</div>
          {streak > 0 && <div className="muted tiny center">🎯 Goal met {streak} day{streak > 1 ? 's' : ''} in a row</div>}
        </div>
      </section>

      <section className="cards3">
        <div className="card">
          <h3>🌱 Weekly goal</h3>
          <div className="big-num">{Math.min(grown.length, 99)}<span className="muted small"> / {weekGoal} skills</span></div>
          <div className="bar"><div className="fill" style={{ width: `${Math.min(100, (100 * grown.length) / weekGoal)}%`, background: grown.length >= weekGoal ? '#34d399' : p.color }} /></div>
          <div className="muted small">
            {grown.length >= weekGoal ? 'Weekly goal reached! 🎉 ' : 'Level up or master skills this week. '}
            {masteredThisWeek ? `⭐ ${masteredThisWeek} mastered.` : ''}
          </div>
          {grown.length > 0 && <div className="tiny grown-list">{grown.slice(0, 4).map((id) => SKILL_BY_ID[id]?.name).filter(Boolean).join(' · ')}</div>}
          <div className="week-dots" aria-label="Days this week you met your daily goal">
            {week.map((w) => (
              <span key={w.d} className={'wd' + (w.met ? ' met' : '') + (w.d === day ? ' today' : '') + (w.future ? ' future' : '')} title={w.d}>
                <span className="wd-dot">{w.met ? '✓' : ''}</span>
                <span className="tiny muted">{w.label}</span>
              </span>
            ))}
          </div>
        </div>
        <YouVsYou p={p} />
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
          <div className="class-progress">
            <div className="small">📊 {trackName(p.track)}: <b>{coreMastery}%</b> of your class skills mastered</div>
            <div className="bar"><div className="fill" style={{ width: `${coreMastery}%`, background: p.color }} /></div>
          </div>
        </div>
      </section>

      <WorldsSection p={p} units={units} mine={mine} onMap={onMap} />
    </div>
  );
}

/** Your worlds, with a search of every world right next to the title. */
function WorldsSection({ p, units, mine, onMap }: { p: Profile; units: Unit[]; mine: (u: Unit) => boolean; onMap: () => void }) {
  const [query, setQuery] = useState('');
  const [browsing, setBrowsing] = useState(false);
  const pct = (u: Unit) => Math.round(u.skills.reduce((s, k) => s + masteryPct(p.skills[k.id]), 0) / u.skills.length);
  const roleLabel = (u: Unit) => {
    if (p.addedWorlds.includes(u.name) && !['core', 'stretch'].includes(roleFor(p.track!, u.skills[0]))) return 'Added by you';
    const role = roleFor(p.track!, u.skills[0]);
    return role === 'core' ? 'Your class' : role === 'stretch' ? 'Stretch' : role === 'review' ? 'Review' : 'Challenge';
  };
  const add = (u: Unit) => updateProfile(p.id, (x) => ({ ...x, addedWorlds: [...new Set([...x.addedWorlds, u.name])] }));
  const drop = (u: Unit) => updateProfile(p.id, (x) => ({ ...x, addedWorlds: x.addedWorlds.filter((n) => n !== u.name) }));
  const searching = browsing || !!query.trim();
  const found = searchWorlds(query, units);
  return (
    <section>
      <div className="worlds-head">
        <h2 className="section-title">{searching ? 'All worlds' : 'Your worlds'}</h2>
        <input
          className="world-search"
          type="search"
          placeholder="🔍 Search all worlds"
          value={query}
          onFocus={() => setBrowsing(true)}
          onChange={(e) => setQuery(e.target.value)}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Search all worlds"
        />
        {searching && <button className="ghost" onClick={() => { setQuery(''); setBrowsing(false); }}>Done</button>}
      </div>
      {searching ? (
        <>
          <p className="muted small">Add any world to Your worlds. Its skills join your Quick Mix.</p>
          {found.length ? (
            <div className="world-strip">
              {found.map((u) => {
                const isMine = mine(u);
                const removable = p.addedWorlds.includes(u.name) && !['core', 'stretch'].includes(roleFor(p.track!, u.skills[0]));
                return (
                  <div key={u.name} className="world-chip result" style={{ ['--c' as any]: u.color }}>
                    <span className="wemoji">{u.emoji}</span>
                    <span className="wname">{u.name.split(':')[0]}</span>
                    <span className="wsub">{u.sub}</span>
                    <span className="muted tiny">{roleLabel(u)} · {u.skills.length} skills · {pct(u)}%</span>
                    {removable ? (
                      <button className="chip small-chip" onClick={() => drop(u)}>✓ Added · Remove</button>
                    ) : isMine ? (
                      <span className="tiny added-tag">✓ In your worlds</span>
                    ) : (
                      <button className="chip on small-chip" onClick={() => { sfx.click(); add(u); }}>＋ Add world</button>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="muted">No worlds match "{query.trim()}". Try a shorter word, like slope or area.</div>
          )}
        </>
      ) : (
        <div className="world-strip">
          {units.filter(mine).map((u) => (
            <button key={u.name} className="world-chip" style={{ ['--c' as any]: u.color }} onClick={onMap}>
              <span className="wemoji">{u.emoji}</span>
              <span className="wname">{u.name.split(':')[0]}</span>
              <span className="wsub">{u.sub}</span>
              <span className="muted tiny">{roleLabel(u)} · {pct(u)}%</span>
            </button>
          ))}
          <button className="world-chip add-chip" onClick={() => setBrowsing(true)}>
            <span className="wemoji">＋</span>
            <span className="wname">Add a world</span>
            <span className="wsub">Search all {units.length} worlds</span>
          </button>
        </div>
      )}
    </section>
  );
}

/** Race against yourself: this week so far vs the same days last week. */
function YouVsYou({ p }: { p: Profile }) {
  const { days, now, then } = youVsYou(p);
  const b = bests(p);
  const rows: { label: string; a: number | null; b: number | null; unit: string }[] = [
    { label: '⏱️ Minutes', a: now.minutes, b: then.minutes, unit: '' },
    { label: '✏️ Questions', a: now.questions, b: then.questions, unit: '' },
    { label: '🌱 Skills grown', a: now.skills, b: then.skills, unit: '' },
    { label: '🎯 Accuracy', a: now.accuracy, b: then.accuracy, unit: '%' },
  ];
  const wins = rows.filter((r) => r.a !== null && r.b !== null && r.a > r.b).length;
  return (
    <div className="card vs-card">
      <h3>🆚 You vs you</h3>
      <div className="muted tiny">This week vs the same {days} day{days > 1 ? 's' : ''} last week</div>
      <div className="vs-table">
        <span />
        <span className="tiny muted">Now</span>
        <span className="tiny muted">Last week</span>
        {rows.map((r) => {
          const up = r.a !== null && r.b !== null && r.a > r.b;
          return (
            <div key={r.label} className="vs-row">
              <span className="small">{r.label}</span>
              <span className={'vs-now' + (up ? ' up' : '')}>{r.a === null ? '-' : r.a + r.unit}{up ? ' ▲' : ''}</span>
              <span className="muted">{r.b === null ? '-' : r.b + r.unit}</span>
            </div>
          );
        })}
      </div>
      <div className="small vs-verdict">{wins >= 2 ? `You're beating last week's you! 💪` : wins === 1 ? 'Ahead on one. Keep going!' : 'Last week\'s you is ahead. You can catch up!'}</div>
      <div className="muted tiny">Personal bests: {b.bestDay} min in a day · {b.bestWeek} min in a week · 🎯 {b.bestStreak}-day goal streak · 🔥 {b.bestCombo} combo</div>
    </div>
  );
}

// ---------- Skill map ----------

export function SkillMap({ p, onPractice, onBack }: { p: Profile; onPractice: (id: string) => void; onBack: () => void }) {
  const [editing, setEditing] = useState(false);
  const [query, setQuery] = useState('');
  // your class and stretch goals are open; review and next year's math fold away until tapped
  const [open, setOpen] = useState<Record<string, boolean>>({ core: true, stretch: true, added: true });
  const units = unitsFor(p.track!);
  const unitOf = (s: Skill) => units.find((u) => u.skills.includes(s))!;
  const groups: { title: string; role: string }[] = [
    { title: 'Your class: ' + trackName(p.track), role: 'core' },
    { title: 'Stretch goals', role: 'stretch' },
    { title: 'Worlds you added', role: 'added' },
    { title: 'Review', role: 'review' },
    { title: 'Challenge zone (next year\'s math!)', role: 'challenge' },
  ];
  /** a world's group: its best skill's role, or "added" for worlds added from search */
  const groupOf = (u: Unit) => {
    const r = roleFor(p.track!, u.skills[0]);
    return r !== 'core' && r !== 'stretch' && p.addedWorlds.includes(u.name) ? 'added' : r;
  };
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
        {!showWorld && roleFor(p.track!, s) !== roleFor(p.track!, u.skills[0]) && <div className="tiny node-role">{({ stretch: 'stretch', review: 'review', challenge: 'next year', core: 'your class' } as Record<string, string>)[roleFor(p.track!, s)]}</div>}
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
          const us = units.filter((u) => groupOf(u) === g.role);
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
        <h3>🎯 Daily goal: time</h3>
        <p className="muted small">Just show up! Practice this many minutes a day to keep your goal streak going.</p>
        <div className="seg">
          {[5, 10, 15, 20, 30].map((g) => (
            <button key={g} className={p.dailyMinutes === g ? 'on' : ''} onClick={() => updateProfile(p.id, (x) => ({ ...x, dailyMinutes: g }))}>{g} min</button>
          ))}
        </div>
        <h3 style={{ marginTop: 16 }}>🌱 Weekly goal: skills</h3>
        <p className="muted small">How many skills to level up or master each week (Monday to Sunday).</p>
        <div className="seg">
          {[2, 3, 5, 8].map((g) => (
            <button key={g} className={p.weeklyGoal === g ? 'on' : ''} onClick={() => updateProfile(p.id, (x) => ({ ...x, weeklyGoal: g }))}>{g} skills</button>
          ))}
        </div>
      </div>
      <div className="card">
        <h3>Class, avatar and color</h3>
        <div className="row-gap">
          <Avatar p={p} size={56} />
          <span className="small">{trackName(p.track)}</span>
          <button className="secondary" onClick={onSetup}>Change</button>
        </div>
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
  const p = store.profiles.find((x) => x.id === sel) ?? store.profiles[0];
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
      <AccountCard />
      <KidsCard store={store} onAdded={setSel} />
      <div className="seg">
        {store.profiles.map((x) => (
          <button key={x.id} className={'seg-av' + (p.id === x.id ? ' on' : '')} onClick={() => setSel(x.id)}><Avatar p={x} size={24} /> {x.name}</button>
        ))}
      </div>
      {!p.track ? (
        <>
          <div className="card">{p.name} hasn't set up a profile yet. Tap {p.name} on the start screen to pick a class and make an avatar. To bring over progress from another device, sign in above or join the family link below.</div>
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
            <h3>Skills ({trackName(p.track)})</h3>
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
                  updateProfile(p.id, (x) => ({ ...x, xp: 0, skills: {}, log: [], days: {}, daySecs: {}, gains: {}, badges: [], bestCombo: 0, seconds: 0, tally: undefined }));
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

// ---------- Parent account (beta) and kids ----------

export function useAccount(): Account | null {
  const [a, setA] = useState(account());
  useEffect(() => onAccount(setA), []);
  return a;
}

export function AccountCard() {
  const a = useAccount();
  const [busy, setBusy] = useState<'' | 'popup' | 'waiting'>('');
  const [err, setErr] = useState('');
  const go = async () => {
    setErr('');
    setBusy('popup');
    try {
      await signIn(SITE, () => setBusy('waiting'));
    } catch (e) {
      if ((e as Error)?.message !== 'timeout') setErr(friendlyError(e));
    }
    setBusy('');
  };
  return (
    <div className="card account-card">
      <h3>👤 Parent account <span className="tag">beta</span></h3>
      {a ? (
        <>
          <p className="small">Signed in as <b>{a.name}</b> ({a.email}). Your kids' progress is saved to your account and follows you to every device where you sign in.</p>
          <button className="ghost" onClick={() => { if (confirm('Sign out on this device? Progress stays on this device too.')) signOut(); }}>Sign out</button>
        </>
      ) : busy === 'waiting' ? (
        <>
          <p className="small">Finish signing in with Google in Safari, then come back here. This page updates by itself.</p>
          <button className="ghost" onClick={() => { stopWaiting(); setBusy(''); }}>Cancel</button>
        </>
      ) : (
        <>
          <p className="small">Sign in with Google to save your kids' progress to your account and use it on any device. Signing in is optional: without it, progress stays on this device.</p>
          <button className="google-btn" disabled={busy === 'popup'} onClick={go}>
            <GoogleG /> {busy === 'popup' ? 'Signing in…' : 'Sign in with Google'}
          </button>
        </>
      )}
      {err && <div className="small err">{err}</div>}
    </div>
  );
}

function GoogleG() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden>
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Parents add, rename and remove their kids' profiles. */
function KidsCard({ store, onAdded }: { store: Store; onAdded: (id: string) => void }) {
  const [name, setName] = useState('');
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState('');
  const kids = store.profiles.filter((x) => x.id !== 'guest');
  const add = () => {
    if (!name.trim()) return;
    onAdded(addKid(name));
    setName('');
  };
  return (
    <div className="card">
      <h3>👧 Kids</h3>
      {kids.length === 0 && <p className="muted small">Add each of your kids. They each get their own class, avatar, goals and progress.</p>}
      {kids.map((k) => (
        <div key={k.id} className="kid-row">
          <Avatar p={k} size={34} />
          {editing === k.id ? (
            <>
              <input value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={24} aria-label="Name" />
              <button className="secondary" onClick={() => { renameKid(k.id, draft); setEditing(null); }}>Save</button>
            </>
          ) : (
            <>
              <span className="kid-name">{k.name}</span>
              <span className="muted small">{k.track ? trackName(k.track) : 'not set up yet'}</span>
              <button className="ghost" onClick={() => { setEditing(k.id); setDraft(k.name); }}>Rename</button>
              <button className="ghost danger-text" onClick={() => { if (confirm(`Remove ${k.name} and ALL of ${k.name}'s progress${account() ? ' from your account and every device' : ' from this device'}? This cannot be undone.`)) removeKid(k.id); }}>Remove</button>
            </>
          )}
        </div>
      ))}
      <div className="join-row">
        <input placeholder="Kid's first name" value={name} maxLength={24} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button className="primary" disabled={!name.trim()} onClick={add}>＋ Add kid</button>
      </div>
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

/** The website page the app opens in Safari to sign a parent in with Google. */
export function SignInBridge({ code }: { code: string }) {
  const [state, setState] = useState<'ready' | 'busy' | 'done'>('ready');
  const [err, setErr] = useState('');
  const go = async () => {
    setErr('');
    setState('busy');
    try {
      await signInForApp(code);
      setState('done');
      history.replaceState(null, '', location.pathname);
    } catch (e) {
      setErr(friendlyError(e));
      setState('ready');
    }
  };
  return (
    <div className="picker bridge">
      <div className="logo">
        <span className="logo-icon">∑</span> Math<span className="grad">Quest</span>
      </div>
      {state === 'done' ? (
        <div className="card center">
          <h2>You're signed in ✅</h2>
          <p>Go back to the Math Quest app. It finishes signing in by itself.</p>
          <p className="muted small">You can close this tab.</p>
        </div>
      ) : (
        <div className="card center">
          <h2>Parent sign-in for the app</h2>
          <p className="small">Sign in with Google here, then go back to the Math Quest app.</p>
          <button className="google-btn" disabled={state === 'busy'} onClick={go}>
            <GoogleG /> {state === 'busy' ? 'Signing in…' : 'Sign in with Google'}
          </button>
          {err && <div className="small err">{err}</div>}
        </div>
      )}
    </div>
  );
}
