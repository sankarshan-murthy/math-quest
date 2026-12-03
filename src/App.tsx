import { useState } from 'react';
import { useStore } from './store';
import { ProfilePicker, Setup, Home, SkillMap, Trophies, Settings, Parent, TestPrep } from './ui/Screens';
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
  const [view, setView] = useState<View>(() => {
    const last = localStorage.getItem('mathquest:last');
    const p = store.profiles.find((x) => x.id === last);
    return p && p.track ? { v: 'home', id: p.id } : { v: 'pick' };
  });
  const go = (v: View) => {
    setView(v);
    window.scrollTo({ top: 0 });
  };
  const p = 'id' in view ? store.profiles.find((x) => x.id === view.id) : undefined;

  let body: React.ReactNode;
  if (view.v === 'pick' || ('id' in view && !p)) {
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
  } else if (view.v === 'parent') body = <Parent store={store} onBack={() => go({ v: 'pick' })} />;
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
  else if (view.v === 'map') body = <SkillMap p={p!} onBack={() => go({ v: 'home', id: p!.id })} onPractice={(skillId) => go({ v: 'practice', id: p!.id, mode: { kind: 'skill', skillId }, from: 'map' })} />;
  else if (view.v === 'prep') body = <TestPrep p={p!} onBack={() => go({ v: 'home', id: p!.id })} onStart={(skills, label) => go({ v: 'practice', id: p!.id, mode: { kind: 'focus', skills, label }, from: 'home' })} />;
  else if (view.v === 'trophies') body = <Trophies p={p!} onBack={() => go({ v: 'home', id: p!.id })} />;
  else if (view.v === 'settings') body = <Settings p={p!} store={store} onBack={() => go({ v: 'home', id: p!.id })} onSetup={() => go({ v: 'setup', id: p!.id })} />;
  else if (view.v === 'practice') body = <Practice key={JSON.stringify(view.mode)} profile={p!} mode={view.mode} onExit={() => go({ v: view.from, id: p!.id } as View)} />;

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
