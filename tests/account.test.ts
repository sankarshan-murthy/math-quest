// Parent sign-in plumbing (beta), with the network faked.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const mem = new Map<string, string>();
vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
vi.stubGlobal('location', { hash: '' });

const { account, idToken, claimHandoff, handoffCodeFromHash, signOut } = await import('../src/account');

const saved = { uid: 'u1', email: 'parent@example.com', name: 'Parent', refreshToken: 'r1' };

beforeEach(() => {
  mem.clear();
  vi.restoreAllMocks();
});

describe('parent account', () => {
  it('refreshes the ID token with the refresh token, and reuses it while fresh', async () => {
    mem.set('mathquest:account', JSON.stringify(saved));
    const f = vi.fn(async () => new Response(JSON.stringify({ id_token: 'id-2', refresh_token: 'r2', expires_in: '3600' })));
    vi.stubGlobal('fetch', f);
    expect(await idToken()).toBe('id-2');
    expect(await idToken()).toBe('id-2');
    expect(f).toHaveBeenCalledTimes(1);
    expect(account()?.refreshToken).toBe('r2');
  });
  it('a revoked session signs the device out', async () => {
    mem.set('mathquest:account', JSON.stringify(saved));
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 400 })));
    await expect(idToken()).rejects.toThrow();
    expect(account()).toBeNull();
  });
  it('the app claims a handoff once, and ignores an expired one', async () => {
    const doc = (exp: number) => new Response(JSON.stringify({ fields: { data: { stringValue: JSON.stringify(saved) }, exp: { integerValue: String(exp) } } }));
    const calls: string[] = [];
    vi.stubGlobal('fetch', vi.fn(async (_u: string, o?: RequestInit) => (calls.push(o?.method ?? 'GET'), o?.method === 'DELETE' ? new Response('{}') : doc(Date.now() + 60000))));
    expect((await claimHandoff('code'))?.uid).toBe('u1');
    expect(calls).toEqual(['GET', 'DELETE']);
    vi.stubGlobal('fetch', vi.fn(async (_u: string, o?: RequestInit) => (o?.method === 'DELETE' ? new Response('{}') : doc(Date.now() - 1))));
    expect(await claimHandoff('code')).toBeNull();
    vi.stubGlobal('fetch', vi.fn(async () => new Response('{}', { status: 404 })));
    expect(await claimHandoff('code')).toBeNull();
  });
  it('reads the one-time code from the link the app opens', () => {
    (location as { hash: string }).hash = '#signin=abcdefghijkmnpqrstuvwxyz23mz1';
    expect(handoffCodeFromHash()).toBe('abcdefghijkmnpqrstuvwxyz23mz1');
    (location as { hash: string }).hash = '#f=abc';
    expect(handoffCodeFromHash()).toBeNull();
  });
  it('signing out forgets the session', () => {
    mem.set('mathquest:account', JSON.stringify(saved));
    signOut();
    expect(account()).toBeNull();
  });
});
