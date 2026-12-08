import { effectiveOps } from './overlay';
import { isNetworkError, isNotFoundError, ignoreNotFound } from './errors';
import { Outbox, enqueueOp } from './outbox';
import { createMemoryStore, createUserStore } from './storage';
import { SyncEngine } from './sync-engine';
import type { NewOp, Op, OpHandlers } from './types';

let counter = 0;
const meta = () => ({ id: `op${(counter += 1)}`, createdAt: '2026-12-03T00:00:00.000Z' });

function op(
  action: NewOp['action'],
  id: string,
  extra: Partial<NewOp> = {},
  entityType = 'thing',
): NewOp {
  return {
    type: `${entityType}.${action}`,
    entity: { type: entityType, id },
    action,
    refs: [],
    payload: { id },
    label: `${action} ${id}`,
    ...extra,
  };
}

function queue(...steps: NewOp[]): Op[] {
  return steps.reduce<Op[]>((ops, step) => enqueueOp(ops, step, meta()), []);
}

describe('enqueueOp', () => {
  it('appends independent changes in order', () => {
    const ops = queue(op('create', 'a'), op('create', 'b'));
    expect(ops.map((o) => o.entity.id)).toEqual(['a', 'b']);
  });
  it('cancels create + delete of an unsent record', () => {
    expect(queue(op('create', 'a'), op('delete', 'a'))).toEqual([]);
    expect(
      queue(
        op('create', 'a'),
        op('update', 'a', { payload: { id: 'a', x: 1 } }),
        op('delete', 'a'),
      ),
    ).toEqual([]);
  });
  it('keeps create + delete when another change refers to the record', () => {
    const ops = queue(
      op('create', 'p', {}, 'product'),
      op('create', 's', { refs: ['p'] }, 'sale'),
      op('delete', 'p', {}, 'product'),
    );
    expect(ops.map((o) => o.type)).toEqual(['product.create', 'sale.create', 'product.delete']);
  });
  it('merges an update into an unsent create', () => {
    const ops = queue(
      op('create', 'a', { payload: { id: 'a', familyId: 'f', input: 1 } }),
      op('update', 'a', { payload: { id: 'a', input: 2 } }),
    );
    expect(ops).toHaveLength(1);
    expect(ops[0].payload).toEqual({ id: 'a', familyId: 'f', input: 2 });
  });
  it('merges consecutive updates and lets a delete replace updates', () => {
    const twice = queue(
      op('update', 'a', { payload: { id: 'a', input: 1 } }),
      op('update', 'a', { payload: { id: 'a', input: 2 } }),
    );
    expect(twice).toHaveLength(1);
    expect(twice[0].payload).toEqual({ id: 'a', input: 2 });
    const del = queue(op('update', 'a'), op('delete', 'a'));
    expect(del.map((o) => o.action)).toEqual(['delete']);
  });
  it('keeps a delete of a record that already reached the server', () => {
    expect(queue(op('delete', 'a')).map((o) => o.action)).toEqual(['delete']);
  });
});

describe('isNetworkError / isNotFoundError', () => {
  it('recognises connection problems', () => {
    for (const m of [
      'TypeError: Network request failed',
      'Failed to fetch',
      'fetch failed',
      'Request timed out',
      'java.net.UnknownHostException: Unable to resolve host',
      '503 Service Unavailable',
    ]) {
      expect(isNetworkError(new Error(m))).toBe(true);
    }
  });
  it('does not treat rejections as network errors', () => {
    for (const m of [
      'permission denied for table sales',
      'Only the store owner can record sales',
      'Entry not found',
      'Payment is more than what is owed',
    ]) {
      expect(isNetworkError(new Error(m))).toBe(false);
    }
  });
  it('detects not-found and ignores it for deletes', async () => {
    expect(isNotFoundError(new Error('Entry not found'))).toBe(true);
    await expect(
      ignoreNotFound(async () => {
        throw new Error('Bill not found');
      }),
    ).resolves.toBeUndefined();
    await expect(
      ignoreNotFound(async () => {
        throw new Error('boom');
      }),
    ).rejects.toThrow('boom');
  });
});

describe('user store', () => {
  it('keeps users separate and clears only one user', async () => {
    const base = createMemoryStore();
    const a = createUserStore(base, 'a');
    const b = createUserStore(base, 'b');
    await a.setJson('k', { v: 1 });
    await b.setJson('k', { v: 2 });
    expect(await a.getJson('k')).toEqual({ v: 1 });
    await a.clear();
    expect(await a.getJson('k')).toBeNull();
    expect(await b.getJson('k')).toEqual({ v: 2 });
  });
  it('treats corrupted data as missing', async () => {
    const base = createMemoryStore();
    await base.set('fl:a:k', '{not json');
    expect(await createUserStore(base, 'a').getJson('k')).toBeNull();
  });
});

describe('Outbox persistence', () => {
  it('survives a restart', async () => {
    const base = createMemoryStore();
    let n = 0;
    const first = new Outbox(createUserStore(base, 'u'), () => `id${(n += 1)}`);
    await first.load();
    await first.enqueue(op('create', 'a'));
    const second = new Outbox(createUserStore(base, 'u'), () => `id${(n += 1)}`);
    await second.load();
    expect(second.list().map((o) => o.entity.id)).toEqual(['a']);
  });
});

describe('SyncEngine', () => {
  async function setup(handlers: OpHandlers) {
    const base = createMemoryStore();
    let n = 0;
    const outbox = new Outbox(createUserStore(base, 'u'), () => `id${(n += 1)}`);
    await outbox.load();
    const synced: string[] = [];
    const engine = new SyncEngine(outbox, handlers, { onSynced: (o) => synced.push(o.entity.id) });
    return { outbox, engine, synced };
  }

  it('sends changes in order and empties the queue', async () => {
    const sent: string[] = [];
    const { outbox, engine } = await setup({
      'thing.create': async (p) => void sent.push(String(p.id)),
    });
    await outbox.enqueue(op('create', 'a'));
    await outbox.enqueue(op('create', 'b'));
    expect(await engine.run()).toEqual({ synced: 2, failed: 0, offline: false });
    expect(sent).toEqual(['a', 'b']);
    expect(outbox.list()).toHaveLength(0);
  });

  it('stops on a network error and keeps order and everything queued', async () => {
    let online = false;
    const sent: string[] = [];
    const { outbox, engine } = await setup({
      'thing.create': async (p) => {
        if (!online) throw new Error('Network request failed');
        sent.push(String(p.id));
      },
    });
    await outbox.enqueue(op('create', 'a'));
    await outbox.enqueue(op('create', 'b'));
    expect(await engine.run()).toMatchObject({ synced: 0, offline: true });
    expect(outbox.list().map((o) => [o.entity.id, o.attempts, o.status])).toEqual([
      ['a', 1, 'pending'],
      ['b', 0, 'pending'],
    ]);
    online = true;
    expect(await engine.run()).toMatchObject({ synced: 2, offline: false });
    expect(sent).toEqual(['a', 'b']);
  });

  it('marks rejected changes failed and keeps going', async () => {
    const sent: string[] = [];
    const { outbox, engine } = await setup({
      'thing.create': async (p) => {
        if (p.id === 'bad') throw new Error('permission denied');
        sent.push(String(p.id));
      },
    });
    await outbox.enqueue(op('create', 'bad'));
    await outbox.enqueue(op('create', 'good'));
    expect(await engine.run()).toEqual({ synced: 1, failed: 1, offline: false });
    expect(sent).toEqual(['good']);
    expect(outbox.list()).toMatchObject([{ status: 'failed', error: 'permission denied' }]);
    await outbox.retryFailed();
    expect(outbox.list()[0].status).toBe('pending');
  });

  it('fails unknown operation types instead of looping forever', async () => {
    const { outbox, engine } = await setup({});
    await outbox.enqueue(op('create', 'a'));
    expect(await engine.run()).toMatchObject({ failed: 1 });
    expect(outbox.list()[0].error).toMatch(/Unknown/);
  });

  it('does not double-send when run is called twice at once', async () => {
    let calls = 0;
    const { outbox, engine } = await setup({
      'thing.create': async () => {
        calls += 1;
        await new Promise((r) => setTimeout(r, 5));
      },
    });
    await outbox.enqueue(op('create', 'a'));
    await Promise.all([engine.run(), engine.run()]);
    expect(calls).toBe(1);
  });

  it('is safe to re-run after a crash between send and removal (handlers are idempotent)', async () => {
    const serverRows = new Set<string>();
    const { outbox, engine } = await setup({
      'thing.create': async (p) => void serverRows.add(String(p.id)),
    });
    await outbox.enqueue(op('create', 'a'));
    serverRows.add('a'); // the server already has it from an earlier, interrupted run
    await engine.run();
    expect([...serverRows]).toEqual(['a']);
  });
});

describe('changes made while one is being sent', () => {
  it('queues them after it instead of merging, so they are not lost', async () => {
    let n = 0;
    const outbox = new Outbox(createUserStore(createMemoryStore(), 'u'), () => `x${(n += 1)}`);
    const change = (checked: boolean) => ({
      type: 'tick',
      entity: { type: 'item', id: 'i' },
      action: 'update' as const,
      refs: [],
      payload: { checked },
      label: 'tick',
    });
    await outbox.enqueue(change(true));
    outbox.sendingId = 'x1';
    await outbox.enqueue(change(false));
    await outbox.remove('x1');
    expect(outbox.list().map((o) => o.payload.checked)).toEqual([false]);
  });
});

describe('a change that is confirmed but not yet removed', () => {
  it('is applied exactly once, and is reported before it leaves the queue', async () => {
    let n = 0;
    const outbox = new Outbox(createUserStore(createMemoryStore(), 'u'), () => `y${(n += 1)}`);
    await outbox.enqueue({
      type: 'tick',
      entity: { type: 'item', id: 'i' },
      action: 'update',
      refs: [],
      payload: {},
      label: 'tick',
    });
    let seen: string[] = [];
    const engine = new SyncEngine(
      outbox,
      { tick: async () => undefined },
      {
        onSynced: (op) => {
          seen = effectiveOps(outbox.list(), [{ op, at: 1 }], 0).map((o) => o.id);
        },
      },
    );
    await engine.run();
    expect(seen).toEqual(['y1']);
  });
});
