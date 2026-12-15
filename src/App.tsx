import { useEffect, useRef, useState } from 'react';
import { useStore } from './store';
import { ProfilePicker, Setup, Home, SkillMap, Trophies, Settings, Parent, TestPrep, SignInBridge } from './ui/Screens';
import { handoffCodeFromHash } from './account';
import { unitsFor } from './skills';
import { Practice, Mode } from './ui/Practice';

type View =
  | { v: 'pick' }
  | { v: 'parent' }
  | { v: 'setup'; id: string }
  | { v: 'home'; id: string }
  | { v: 'map'; id: string }
  | { v: 'trophies'; id: string }
  | { v: 'settings'; id: string }
  | { v: 'prep'; id: string }
  | { v: 'practice'; id: string; mode: Mode; from: 'home' | 'map' };

export function App() {
  const store = useStore();
  const [bridge] = useState(handoffCodeFromHash);
  const [view, setView] = useState<View>(() => {
    const last = localStorage.getItem('mathquest:last');
    const p = store.profiles.find((x) => x.id === last);
    return p && p.track ? { v: 'home', id: p.id } : { v: 'pick' };
  });
  const go = (v: View, push = true) => {
    setView(v);
    window.scrollTo({ top: 0 });
    // one browser-history entry per screen, so the phone's back gesture / button works
    if (push && v.v !== 'pick' && v.v !== 'home') history.pushState({ mq: true }, '');
  };
  const p = 'id' in view ? store.profiles.find((x) => x.id === view.id) : undefined;

  /** Where "back" goes from each screen (null: nowhere to go). */
  const backOf = (v: View): View | null => {
    if (v.v === 'practice') return { v: v.from, id: v.id } as View;
    if (v.v === 'map' || v.v === 'trophies' || v.v === 'settings' || v.v === 'prep') return { v: 'home', id: v.id };
    if (v.v === 'parent') return { v: 'pick' };
    return null;
  };
  const viewRef = useRef(view);
  viewRef.current = view;
  const back = () => {
    const to = backOf(viewRef.current);
    if (to) go(to, false);
  };
  /** in-app back buttons: step back through browser history too, so it stays in sync */
  const tapBack = () => (history.state?.mq ? history.back() : back());
  useEffect(() => {
    const onPop = () => back();
    window.addEventListener('popstate', onPop);
    // swipe right from the left edge = back (like iOS). A browser tab already
    // does this itself; the installed app and the home-screen web app don't.
    const app = !!(window as any).Capacitor?.isNativePlatform?.() || (navigator as any).standalone === true || matchMedia('(display-mode: standalone)').matches;
    let sx = -1, sy = 0;
    const start = (e: TouchEvent) => {
      const t = e.touches[0];
      sx = t.clientX <= 28 ? t.clientX : -1;
      sy = t.clientY;
    };
    const end = (e: TouchEvent) => {
      if (sx < 0) return;
      const t = e.changedTouches[0];
      if (t.clientX - sx > 70 && Math.abs(t.clientY - sy) < 60) (history.state?.mq ? history.back() : back());
      sx = -1;
    };
    if (app) {
      window.addEventListener('touchstart', start, { passive: true });
      window.addEventListener('touchend', end, { passive: true });
    }
    return () => {
      window.removeEventListener('popstate', onPop);
      window.removeEventListener('touchstart', start);
      window.removeEventListener('touchend', end);
    };
  }, []);

  let body: React.ReactNode;
  if (bridge) body = <SignInBridge code={bridge} />;
  else if (view.v === 'pick' || ('id' in view && !p)) {
    body = (
      <ProfilePicker
        store={store}
        onPick={(id) => {
          localStorage.setItem('mathquest:last', id);
          const pp = store.profiles.find((x) => x.id === id)!;
          go(pp.track ? { v: 'home', id } : { v: 'setup', id });
        }}
        onParent={() => go({ v: 'parent' })}
      />
    );
  } else if (view.v === 'parent') body = <Parent store={store} onBack={tapBack} />;
  else if (view.v === 'setup') body = <Setup p={p!} onDone={() => go({ v: 'home', id: p!.id })} />;
  else if (view.v === 'home')
    body = (
      <Home
        p={p!}
        store={store}
        onMix={() => go({ v: 'practice', id: p!.id, mode: { kind: 'mix' }, from: 'home' })}
        onMap={() => go({ v: 'map', id: p!.id })}
        onTrophies={() => go({ v: 'trophies', id: p!.id })}
        onSwitch={() => go({ v: 'pick' })}
        onSettings={() => go({ v: 'settings', id: p!.id })}
        onPrep={() => go({ v: 'prep', id: p!.id })}
        onResumePrep={() => {
          const f = p!.focus!;
          const skills = unitsFor(p!.track!).filter((u) => f.units.includes(u.name)).flatMap((u) => u.skills.map((s) => s.id));
          // worlds can be renamed in updates: if none match any more, pick again
          if (!skills.length) go({ v: 'prep', id: p!.id });
          else go({ v: 'practice', id: p!.id, mode: { kind: 'focus', skills, label: f.label }, from: 'home' });
        }}
      />
    );
  else if (view.v === 'map') body = <SkillMap p={p!} onBack={tapBack} onPractice={(skillId) => go({ v: 'practice', id: p!.id, mode: { kind: 'skill', skillId }, from: 'map' })} />;
  else if (view.v === 'prep') body = <TestPrep p={p!} onBack={tapBack} onStart={(skills, label) => go({ v: 'practice', id: p!.id, mode: { kind: 'focus', skills, label }, from: 'home' })} />;
  else if (view.v === 'trophies') body = <Trophies p={p!} onBack={tapBack} />;
  else if (view.v === 'settings') body = <Settings p={p!} store={store} onBack={tapBack} onSetup={() => go({ v: 'setup', id: p!.id })} />;
  else if (view.v === 'practice') body = <Practice key={JSON.stringify(view.mode)} profile={p!} mode={view.mode} onExit={tapBack} backLabel={view.from === 'map' ? 'Skills' : 'Home'} />;

  return (
    <div className="app" style={p ? ({ ['--me' as any]: p.color } as React.CSSProperties) : undefined}>
      <div className="bg-orbs" aria-hidden>
        <span />
        <span />
        <span />
      </div>
      <main className="container">{body}</main>
    </div>
  );
}
