import { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { SKILL_BY_ID, Track } from '../skills';
import { Question, Skill } from '../skills/types';
import { Rng } from '../skills/util';
import { check, answerTex, Result } from '../engine/check';
import { studentInput } from '../engine/sample';
import { Q } from '../engine/rational';
import { applyResult, newSkillState, pickSkill, startLevel, Change, levelProgress } from '../engine/adaptive';
import { getStore, updateProfile, today, Profile } from '../store';
import { newBadges, Badge } from '../badges';
import { MathText, Tex } from './MathText';
import { MathInput } from './MathInput';
import { VisualView, NumberLine, CoordPlane, IneqLineInput } from './Visual';
import { sfx } from './sound';
import { sendReport, flushReports, Report } from '../report';
import { SkillState } from '../engine/adaptive';

export type Mode = { kind: 'mix' } | { kind: 'skill'; skillId: string } | { kind: 'focus'; skills: string[]; label: string };

const ROUND = 10;
const CHEERS = ['Nice!', 'Awesome!', 'Boom! 💥', 'Nailed it!', 'Brilliant!', 'You got it!', 'Superb!', 'Math magic ✨', 'Crushed it!', 'Yes!'];
const COMBO_WORDS: Record<number, string> = { 3: 'Combo x3! 🔥', 5: 'On fire! 🔥🔥', 8: 'Unstoppable! ☄️', 12: 'LEGENDARY! 🌋', 20: 'MATH WIZARD 🧙' };

interface Round {
  done: number;
  right: number;
  xp: number;
  levelUps: { skill: string; level: number }[];
  mastered: string[];
  badges: Badge[];
  combo: number;
  bestCombo: number;
}

const rng = new Rng();

/** Seconds under which a first-try correct answer counts as Lightning fast. */
export function fastLimit(kind: string, level: number): number {
  if (kind === 'choice') return 7 + 2 * level;
  if (kind === 'numberline' || kind === 'plotPoint') return 9 + 2 * level;
  if (kind === 'plotLine' || kind === 'ineqLine') return 14 + 3 * level;
  return 12 + 5 * level;
}

type Cur = { skill: Skill; level: number; q: Question; assist: boolean; followUp: boolean };

/** `again`: after a miss, give a fresh question of the same skill so she can
 *  use what the worked solution just showed her. */
function makeQuestion(p: Profile, mode: Mode, avoid?: string, again?: Cur): Cur {
  const track = p.track as Track;
  const skill = again ? again.skill : mode.kind === 'skill' ? SKILL_BY_ID[mode.skillId] : pickSkill(track, p.skills, p.skipped, rng, avoid, Date.now(), mode.kind === 'focus' ? mode.skills : undefined);
  const st = p.skills[skill.id];
  const level = st?.level ?? startLevel(track, skill);
  let q = skill.gen(level, rng);
  for (let i = 0; again && q.prompt === again.q.prompt && i < 8; i++) q = skill.gen(level, rng);
  return { skill, level, q, assist: !!st?.assist, followUp: !!again };
}

function burst(big = false) {
  const colors = ['#facc15', '#f472b6', '#38bdf8', '#a78bfa', '#34d399'];
  confetti({ particleCount: big ? 220 : 90, spread: big ? 120 : 70, origin: { y: 0.6 }, colors, scalar: big ? 1.2 : 1 });
  if (big) setTimeout(() => confetti({ particleCount: 120, angle: 60, spread: 80, origin: { x: 0 }, colors }), 250);
  if (big) setTimeout(() => confetti({ particleCount: 120, angle: 120, spread: 80, origin: { x: 1 }, colors }), 400);
}

export function Practice({ profile, mode, onExit }: { profile: Profile; mode: Mode; onExit: () => void }) {
  const [cur, setCur] = useState(() => makeQuestion(profile, mode));
  const [text, setText] = useState('');
  const [choice, setChoice] = useState<number | null>(null);
  const [nl, setNl] = useState<Q | null>(null);
  const [pts, setPts] = useState<{ x: number; y: number }[]>([]);
  const [ineq, setIneq] = useState<{ op: any; value: number } | null>(null);
  const [attempt, setAttempt] = useState(1);
  const [hints, setHints] = useState(cur.assist ? 1 : 0);
  const [showSteps, setShowSteps] = useState(false);
  const [phase, setPhase] = useState<'answer' | 'right' | 'wrong'>('answer');
  const [nudge, setNudge] = useState<string | null>(null);
  // typing-format nudges don't cost a try, but after a couple the kid is stuck: offer the steps
  const [nudges, setNudges] = useState(0);
  const [shake, setShake] = useState(0);
  const [toast, setToast] = useState<{ text: string; kind: string } | null>(null);
  const [floatXp, setFloatXp] = useState<{ n: number; key: number } | null>(null);
  const [cheer, setCheer] = useState('');
  const [round, setRound] = useState<Round>({ done: 0, right: 0, xp: 0, levelUps: [], mastered: [], badges: [], combo: 0, bestCombo: 0 });
  const [summary, setSummary] = useState(false);
  const started = useRef(Date.now());
  const tries = useRef<string[]>([]);
  const before = useRef<{ skill: string; state: SkillState | undefined } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  useEffect(() => {
    flushReports();
  }, []);
  const a = cur.q.answer;

  useEffect(() => {
    started.current = Date.now();
    (window as any).__mq = { skill: cur.skill.id, level: cur.level, kind: a.kind, input: studentInput(a) };
  }, [cur]);

  const input = (): unknown => {
    switch (a.kind) {
      case 'choice':
        return choice;
      case 'numberline':
        return nl;
      case 'plotPoint':
        return pts[0];
      case 'plotLine':
        return pts;
      case 'ineqLine':
        return ineq;
      default:
        return text;
    }
  };
  const hasInput = (() => {
    switch (a.kind) {
      case 'choice':
        return choice !== null;
      case 'numberline':
        return nl !== null;
      case 'plotPoint':
        return pts.length === 1;
      case 'plotLine':
        return pts.length === 2;
      case 'ineqLine':
        return ineq !== null;
      default:
        return text.trim().length > 0;
    }
  })();

  function givenText(): string {
    const v = input();
    if (a.kind === 'choice') return choice !== null ? a.options[choice] : '';
    if (v instanceof Q) return v.toString();
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v ?? '');
  }

  function record(ok: boolean) {
    const p0 = getStore().profiles.find((x) => x.id === profile.id)!;
    before.current = { skill: cur.skill.id, state: p0.skills[cur.skill.id] };
    const st0 = p0.skills[cur.skill.id] ?? newSkillState(cur.level);
    const secs0 = (Date.now() - started.current) / 1000;
    const fast = ok && attempt === 1 && hints === 0 && !showSteps && secs0 <= fastLimit(a.kind, cur.level);
    const { s, change } = applyResult(st0, { ok, usedHint: hints > 0 || showSteps, firstTry: attempt === 1, fast });
    const combo = ok ? round.combo + 1 : 0;
    const comboBonus = ok && combo >= 3 ? Math.min(combo, 10) : 0;
    const xp = change.xp + comboBonus;
    const secs = Math.min(120, Math.round((Date.now() - started.current) / 1000));
    let earned: Badge[] = [];
    updateProfile(profile.id, (p) => {
      const np: Profile = {
        ...p,
        xp: p.xp + xp,
        skills: { ...p.skills, [cur.skill.id]: s },
        log: [...p.log, { skill: cur.skill.id, level: cur.level, ok, ts: Date.now(), prompt: cur.q.prompt, given: givenText(), correct: answerTex(a) }].slice(-300),
        days: { ...p.days, [today()]: (p.days[today()] || 0) + 1 },
        bestCombo: Math.max(p.bestCombo, combo),
        seconds: p.seconds + secs,
        fastCount: (p.fastCount || 0) + (fast ? 1 : 0),
      };
      earned = newBadges(np);
      np.badges = [...np.badges, ...earned.map((b) => b.id)];
      return np;
    });
    setRound((r) => ({
      ...r,
      done: r.done + 1,
      right: r.right + (ok ? 1 : 0),
      xp: r.xp + xp,
      combo,
      bestCombo: Math.max(r.bestCombo, combo),
      levelUps: change.levelUp ? [...r.levelUps, { skill: cur.skill.id, level: s.level }] : r.levelUps,
      mastered: change.newlyMastered ? [...r.mastered, cur.skill.id] : r.mastered,
      badges: [...r.badges, ...earned],
    }));
    celebrate(ok, change, combo, xp, earned, s.level, fast);
  }

  function celebrate(ok: boolean, change: Change, combo: number, xp: number, earned: Badge[], lvl: number, fast: boolean) {
    setFloatXp({ n: xp, key: Date.now() });
    if (!ok) return;
    if (fast) setCheer('⚡ Lightning fast!');
    if (change.newlyMastered) {
      sfx.levelUp();
      burst(true);
      setToast({ text: `⭐ MASTERED: ${cur.skill.name}!`, kind: 'gold' });
    } else if (change.levelUp) {
      sfx.levelUp();
      burst();
      setToast({ text: `⬆️ Level ${lvl} unlocked: ${cur.skill.name}`, kind: 'up' });
    } else if (COMBO_WORDS[combo]) {
      sfx.combo();
      setToast({ text: COMBO_WORDS[combo], kind: 'combo' });
    } else if (fast) {
      sfx.combo();
      setToast({ text: '⚡ Lightning! +5 XP', kind: 'up' });
    } else sfx.correct();
    if (earned.length) setTimeout(() => setToast({ text: `${earned[0].emoji} New trophy: ${earned[0].name}!`, kind: 'gold' }), change.levelUp || change.newlyMastered ? 1800 : 0);
  }

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2200);
    return () => clearTimeout(t);
  }, [toast]);

  function submit() {
    if (phase !== 'answer' || !hasInput) return;
    tries.current.push(givenText());
    const res: Result = check(a, input());
    if (!res.ok && res.msg) {
      // right value but wrong form, or a typing-format problem: no penalty
      setNudge(nudges >= 1 ? `${res.msg} (Stuck? Tap "Show me how".)` : res.msg);
      setNudges((n) => n + 1);
      sfx.hint();
      return;
    }
    setNudge(null);
    if (res.ok) {
      setCheer(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
      setPhase('right');
      record(true);
      return;
    }
    sfx.wrong();
    setShake((n) => n + 1);
    if (attempt === 1) {
      setAttempt(2);
      setHints((h) => Math.max(h, 1));
      setNudge("Not quite. Here's a hint. Give it one more try!");
      return;
    }
    setPhase('wrong');
    setShowSteps(true);
    record(false);
  }

  function next() {
    if (round.done >= ROUND && !summary) {
      setSummary(true);
      return;
    }
    const p = getStore().profiles.find((x) => x.id === profile.id)!;
    // missed it (or needed the worked solution)? one more like it, right away
    const struggled = phase === 'wrong' || (showSteps && phase === 'right' && attempt > 1);
    const nq = makeQuestion(p, mode, cur.skill.id, struggled && !cur.followUp ? cur : undefined);
    tries.current = [];
    before.current = null;
    setReportOpen(false);
    setCur(nq);
    setText('');
    setChoice(null);
    setNl(null);
    setPts([]);
    setIneq(null);
    setAttempt(1);
    setHints(nq.assist ? 1 : 0);
    setShowSteps(false);
    setPhase('answer');
    setNudge(null);
    setNudges(0);
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (reportOpen || e.defaultPrevented) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (e.key === 'Enter' && !e.isComposing) {
        if (phase !== 'answer') {
          // the keypress that submitted the answer must not also skip the feedback
          if (tag === 'INPUT' || tag === 'TEXTAREA') return;
          e.preventDefault();
          if (!e.repeat) next();
          return;
        }
        // the answer box handles its own Enter; everywhere else (a picked
        // choice, the number line, a hint button that has focus) Enter = Check
        if (tag !== 'INPUT' && tag !== 'TEXTAREA') {
          e.preventDefault();
          if (!e.repeat) submit();
        }
        return;
      }
      if (phase === 'answer' && a.kind === 'choice' && /^[1-4]$/.test(e.key) && tag !== 'INPUT' && tag !== 'TEXTAREA') setChoice(Number(e.key) - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  async function report(reason: Report['reason'], note: string) {
    const r: Report = {
      ts: Date.now(),
      reason,
      note: note.slice(0, 500),
      track: getStore().profiles.find((x) => x.id === profile.id)?.track ?? null,
      skill: cur.skill.id,
      level: cur.level,
      kind: a.kind,
      prompt: cur.q.prompt,
      tries: phase === 'answer' && hasInput && !tries.current.includes(givenText()) ? [...tries.current, givenText() + ' (not checked)'] : tries.current,
      correct: answerTex(a),
      answer: a,
      phase,
      build: __BUILD__,
    };
    setReportOpen(false);
    const sent = await sendReport(r);
    // a right answer marked wrong shouldn't cost her anything
    const undo = reason === 'right' && phase === 'wrong' && before.current?.skill === cur.skill.id;
    if (undo) {
      const prev = before.current!.state;
      updateProfile(profile.id, (p) => {
        const skills = { ...p.skills };
        if (prev) skills[cur.skill.id] = prev;
        else delete skills[cur.skill.id];
        return { ...p, skills };
      });
    }
    setToast({ text: sent ? (undo ? '🙏 Thanks! Sent, and this one won\'t count against you.' : '🙏 Thanks! Your report was sent.') : '📮 Saved. It will send when you\'re back online.', kind: 'up' });
    if (phase === 'answer' && (reason === 'right' || reason === 'broken')) next();
  }

  const st = getStore().profiles.find((x) => x.id === profile.id)!.skills[cur.skill.id];
  const lvl = cur.level;
  const locked = phase !== 'answer';

  if (summary) return <Summary round={round} onAgain={() => { setSummary(false); setRound({ done: 0, right: 0, xp: 0, levelUps: [], mastered: [], badges: [], combo: 0, bestCombo: 0 }); next(); }} onExit={onExit} />;

  return (
    <div className="practice">
      <div className="practice-top">
        <button className="ghost" onClick={onExit}>✕</button>
        <div className="round-dots">
          {Array.from({ length: ROUND }, (_, i) => (
            <span key={i} className={'dot' + (i < round.done ? ' filled' : '') + (i === round.done ? ' current' : '')} />
          ))}
        </div>
        <div className={'combo' + (round.combo >= 3 ? ' hot' : '')}>🔥 {round.combo}</div>
        <div className="xp-pill">+{round.xp} XP</div>
      </div>

      <div className={'qcard' + (phase === 'right' ? ' right' : phase === 'wrong' ? ' wrong' : '')} key={shake} style={shake ? { animation: 'shake 0.4s' } : undefined}>
        <div className="qmeta">
          <span className="skill-tag">{cur.skill.name}</span>
          <span className="level-stars" title={`Level ${lvl} of 5`}>
            {[1, 2, 3, 4, 5].map((i) => <span key={i} className={i <= lvl ? 'on' : ''}>★</span>)}
          </span>
          {st && lvl < 5 && (
            <span className="lvl-progress" title={`Progress toward level ${lvl + 1}`}>
              <span style={{ width: `${Math.round(levelProgress(st) * 100)}%` }} />
            </span>
          )}
          {mode.kind === 'focus' && <span className="focus-tag">🎯 {mode.label}</span>}
        </div>
        {cur.followUp && phase === 'answer' && <div className="assist">🔁 Your turn! Here's one just like it. Use the steps you just saw.</div>}
        {cur.assist && !cur.followUp && phase === 'answer' && <div className="assist">🧭 Let's slow down a bit. A hint is open to help you.</div>}
        <div className="prompt"><MathText text={cur.q.prompt} /></div>
        {cur.q.visual && <div className="visual"><VisualView v={cur.q.visual} /></div>}

        <div className="answer-area">
          {a.kind === 'choice' ? (
            <div className="choices">
              {a.options.map((o, i) => (
                <button
                  key={i}
                  disabled={locked}
                  className={'choice' + (choice === i ? ' sel' : '') + (locked && i === a.correct ? ' correct' : '') + (locked && choice === i && i !== a.correct ? ' incorrect' : '')}
                  onClick={() => { setChoice(i); sfx.click(); }}
                >
                  <span className="key">{i + 1}</span>
                  <MathText text={o.includes('$') ? o : /\\|\^|_/.test(o) ? `$${o}$` : o} />
                </button>
              ))}
            </div>
          ) : a.kind === 'numberline' ? (
            <NumberLine min={a.min} max={a.max} step={a.step} onPick={(v) => { setNl(v); sfx.click(); }} picked={nl} disabled={locked} points={locked && phase === 'wrong' ? [{ v: a.value.toNumber(), label: 'answer' }] : []} />
          ) : a.kind === 'plotPoint' || a.kind === 'plotLine' ? (
            <div className="plot-wrap">
              <CoordPlane
                min={-10}
                max={10}
                placed={pts}
                drawPlacedLine={a.kind === 'plotLine'}
                disabled={locked}
                lines={locked && phase === 'wrong' && a.kind === 'plotLine' ? [{ m: a.m.toNumber(), b: a.b.toNumber(), color: '#34d399' }] : []}
                points={locked && phase === 'wrong' && a.kind === 'plotPoint' ? [{ x: a.x, y: a.y, label: 'answer', color: '#34d399' }] : []}
                onPlace={(p) => {
                  sfx.click();
                  setPts((cur) => (a.kind === 'plotPoint' ? [p] : cur.length >= 2 ? [cur[1], p] : [...cur, p]));
                }}
              />
              <div className="muted small">{a.kind === 'plotPoint' ? 'Tap a grid point to plot it.' : `Tap two grid points on the line (${pts.length}/2). Tapping again replaces the oldest point.`}</div>
              {pts.length > 0 && !locked && <button className="ghost small" onClick={() => setPts([])}>Clear points</button>}
            </div>
          ) : a.kind === 'ineqLine' ? (
            <IneqLineInput min={a.min} max={a.max} value={ineq} onChange={setIneq} disabled={locked} />
          ) : (
            <MathInput value={text} onChange={(s) => { setText(s); setNudge(null); }} onSubmit={submit} placeholder={cur.q.placeholder} disabled={locked} status={phase === 'right' ? 'ok' : phase === 'wrong' ? 'bad' : null} />
          )}
        </div>

        {nudge && phase === 'answer' && <div className="nudge">💬 {nudge}</div>}

        {hints > 0 && (
          <div className="hints">
            {cur.q.hints.slice(0, hints).map((h, i) => (
              <div key={i} className="hint"><span>💡</span><MathText text={h} /></div>
            ))}
          </div>
        )}

        {phase === 'right' && (
          <div className="feedback good">
            <div className="big">{cheer}</div>
            {floatXp && <div className="float-xp" key={floatXp.key}>+{floatXp.n} XP</div>}
          </div>
        )}
        {phase === 'wrong' && (
          <div className="feedback bad">
            <div className="big">Good effort! Here's how it works 👇</div>
            <div>Correct answer: <Tex tex={answerTex(a)} /></div>
          </div>
        )}

        {showSteps && (
          <div className="steps">
            <div className="steps-title">Step by step</div>
            {cur.q.steps.map((s, i) => (
              <div key={i} className="step" style={{ animationDelay: `${i * 0.12}s` }}>
                <span className="num">{i + 1}</span>
                <MathText text={s} />
              </div>
            ))}
          </div>
        )}

        <div className="actions">
          {phase === 'answer' ? (
            <>
              <button className="ghost" disabled={hints >= cur.q.hints.length} onClick={() => { setHints((h) => h + 1); sfx.hint(); }}>
                💡 Hint {hints > 0 ? `(${hints}/${cur.q.hints.length})` : ''}
              </button>
              {/* learning order: try, then a hint, and only after a miss the full worked solution */}
              {(attempt > 1 || nudges >= 2) && <button className="ghost" onClick={() => setShowSteps(true)} disabled={showSteps}>🧠 Show me how</button>}
              <button className="primary" disabled={!hasInput} onClick={submit}>Check ✓</button>
            </>
          ) : (
            <>
              {phase === 'right' && !showSteps && <button className="ghost" onClick={() => setShowSteps(true)}>See the steps</button>}
              <button className="primary" onClick={next} autoFocus>{round.done >= ROUND ? 'See results 🎉' : 'Next →'}</button>
            </>
          )}
        </div>
        <div className="report-row">
          {phase === 'wrong' || (phase === 'answer' && attempt > 1) ? (
            <button className="report-btn loud" onClick={() => setReportOpen(true)}>🙋 I think my answer was right</button>
          ) : (
            <button className="report-btn" onClick={() => setReportOpen(true)}>🚩 Report a problem</button>
          )}
        </div>
        {reportOpen && <ReportSheet wrongShown={phase === 'wrong' || attempt > 1} onSend={report} onClose={() => setReportOpen(false)} />}
      </div>

      {toast && <div className={'toast ' + toast.kind}>{toast.text}</div>}
    </div>
  );
}

function ReportSheet({ wrongShown, onSend, onClose }: { wrongShown: boolean; onSend: (r: Report['reason'], note: string) => void; onClose: () => void }) {
  const [reason, setReason] = useState<Report['reason'] | null>(wrongShown ? 'right' : null);
  const [note, setNote] = useState('');
  const opts: [Report['reason'], string][] = [
    ['right', '✅ My answer is right but it said wrong'],
    ['confusing', '🤔 The question is confusing'],
    ['broken', '🛠️ Something looks broken'],
    ['other', '💬 Something else'],
  ];
  return (
    <div className="report-sheet" onKeyDown={(e) => e.key === 'Escape' && onClose()}>
      <div className="report-title">What went wrong?</div>
      <div className="report-opts">
        {opts.map(([k, label]) => (
          <button key={k} className={'report-opt' + (reason === k ? ' sel' : '')} onClick={() => setReason(k)}>{label}</button>
        ))}
      </div>
      <textarea placeholder="Tell us more (optional): what did you type, what did you expect?" value={note} onChange={(e) => setNote(e.target.value)} rows={2} />
      <div className="actions">
        <button className="ghost" onClick={onClose}>Cancel</button>
        <button className="primary" disabled={!reason} onClick={() => reason && onSend(reason, note)}>Send report</button>
      </div>
    </div>
  );
}

function Summary({ round, onAgain, onExit }: { round: Round; onAgain: () => void; onExit: () => void }) {
  const pct = round.done ? Math.round((100 * round.right) / round.done) : 0;
  const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
  useMemo(() => {
    if (stars >= 2) setTimeout(() => burst(stars === 3), 200);
  }, [stars]);
  const msg = stars === 3 ? 'Incredible round!' : stars === 2 ? 'Great work!' : stars === 1 ? 'Nice effort, keep going!' : 'Every mistake is your brain growing 🌱';
  return (
    <div className="summary">
      <div className="summary-stars">{[1, 2, 3].map((i) => <span key={i} className={i <= stars ? 'on' : ''} style={{ animationDelay: `${i * 0.25}s` }}>★</span>)}</div>
      <h1>{msg}</h1>
      <div className="summary-grid">
        <div className="stat"><div className="v">{round.right}/{round.done}</div><div className="l">correct</div></div>
        <div className="stat"><div className="v">+{round.xp}</div><div className="l">XP earned</div></div>
        <div className="stat"><div className="v">🔥 {round.bestCombo}</div><div className="l">best combo</div></div>
      </div>
      {round.levelUps.length > 0 && (
        <div className="summary-list">
          <h3>Leveled up</h3>
          {round.levelUps.map((l, i) => <div key={i}>⬆️ {SKILL_BY_ID[l.skill].name} → level {l.level}</div>)}
        </div>
      )}
      {round.mastered.length > 0 && (
        <div className="summary-list gold">
          <h3>Mastered</h3>
          {round.mastered.map((m) => <div key={m}>⭐ {SKILL_BY_ID[m].name}</div>)}
        </div>
      )}
      {round.badges.length > 0 && (
        <div className="summary-list gold">
          <h3>New trophies</h3>
          {round.badges.map((b) => <div key={b.id}>{b.emoji} {b.name}</div>)}
        </div>
      )}
      <div className="actions center">
        <button className="ghost" onClick={onExit}>Home</button>
        <button className="primary" onClick={onAgain}>Keep going →</button>
      </div>
    </div>
  );
}
