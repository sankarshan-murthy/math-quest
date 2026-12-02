// "Report a problem": the girls flag a question (e.g. a right answer that was
// marked wrong). Reports go to one shared inbox document in Firestore so they
// can be reviewed and fixed. No names are sent: just the question and answers.
import { SYNC_CONFIG } from './sync-config';

export const INBOX = 'reports-inbox-mathquest-v1';
const LOCAL = 'mathquest:reports';

export interface Report {
  ts: number;
  reason: 'right' | 'confusing' | 'broken' | 'other';
  note: string;
  track: string | null;
  skill: string;
  level: number;
  kind: string;
  prompt: string;
  tries: string[];
  correct: string;
  answer: unknown;
  phase: string;
  build: string;
}

export async function sendReport(r: Report): Promise<boolean> {
  const json = JSON.stringify(r);
  // keep a copy on the device too, so nothing is lost if offline
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL) || '[]');
    all.push({ ...r, sent: false });
    localStorage.setItem(LOCAL, JSON.stringify(all.slice(-50)));
  } catch {
    /* ignore */
  }
  const ok = await post([json]);
  if (ok) markAllSent();
  return ok;
}

/** Retry reports that couldn't be sent earlier. */
export async function flushReports() {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL) || '[]') as (Report & { sent: boolean })[];
    const unsent = all.filter((x) => !x.sent).map(({ sent, ...r }) => JSON.stringify(r));
    if (unsent.length && (await post(unsent))) markAllSent();
  } catch {
    /* ignore */
  }
}

function markAllSent() {
  try {
    const all = JSON.parse(localStorage.getItem(LOCAL) || '[]');
    localStorage.setItem(LOCAL, JSON.stringify(all.map((x: object) => ({ ...x, sent: true }))));
  } catch {
    /* ignore */
  }
}

async function post(items: string[]): Promise<boolean> {
  const { projectId, apiKey } = SYNC_CONFIG;
  if (!projectId || !apiKey) return false;
  const doc = `projects/${projectId}/databases/(default)/documents/families/${INBOX}`;
  const body = { writes: [{ transform: { document: doc, fieldTransforms: [{ fieldPath: 'items', appendMissingElements: { values: items.map((s) => ({ stringValue: s })) } }] } }] };
  try {
    const r = await fetch(`https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents:commit?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    return r.ok;
  } catch {
    return false;
  }
}
