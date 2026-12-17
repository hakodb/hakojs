// Smoke: the HQL surface in the FFI (hakodb#668 - the HQL Phase 7).
//
// The rows' JSON shape, the named and the positional parameters, the
// session's commit and rollback, and the error classes.
import { loadNativeBindings } from './src/native.ts';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'hakojs-hql-'));
try {
  const n = await loadNativeBindings(process.env.HAKODB_LIB ?? 'C:/Dev/libs/hakodb/target/release/hakodb.dll');
  const engine = n.engineOpen(dir);
  for (const [id, name, age] of [['u1', 'alice', 30], ['u2', 'bob', 25]]) {
    const doc = n.docNew();
    n.docInsertStr(doc, 'name', name);
    n.docInsertInt(doc, 'age', age);
    if (n.engineInsert(engine, 'users', id, doc) !== 0) throw new Error('insert failed');
    n.docFree(doc);
  }

  // The rows: the identity under _id, the columns in the SELECT's order.
  const rows = JSON.parse(n.hqlExecute(engine, 'SELECT name, age FROM users WHERE age >= $min', JSON.stringify({ min: 30 })) ?? '[]');
  if (rows.length !== 1) throw new Error(`expected 1 row, got ${JSON.stringify(rows)}`);
  if (rows[0]._id !== 'u1' || rows[0].name !== 'alice' || rows[0].age !== 30) {
    throw new Error(`wrong row: ${JSON.stringify(rows)}`);
  }
  console.log('OK: the rows carry the id and the columns', JSON.stringify(rows));

  // The positional parameters.
  const positional = JSON.parse(n.hqlExecute(engine, 'SELECT name FROM users WHERE age = $1', JSON.stringify([25])) ?? '[]');
  if (positional.length !== 1 || positional[0].name !== 'bob') {
    throw new Error(`the positional parameter did not bind: ${JSON.stringify(positional)}`);
  }
  console.log('OK: the positional parameters bind');

  // The session: the transaction holds across the calls.
  const session = n.hqlBegin(engine);
  if (!session) throw new Error('hk_hql_begin failed');
  const inserted = JSON.parse(n.hqlExecuteIn(session, "BEGIN; INSERT INTO users ID 'u3' VALUES {name: 'carol', age: 41}", null) ?? '[]');
  if (inserted.length !== 1 || inserted[0]._id !== 'u3') {
    throw new Error(`the insert did not answer its row: ${JSON.stringify(inserted)}`);
  }
  if (n.hqlCommit(session) !== 0) throw new Error(`commit failed: ${n.lastError()}`);
  const committed = JSON.parse(n.hqlExecute(engine, 'SELECT name FROM users WHERE age = 41', null) ?? '[]');
  if (committed.length !== 1) throw new Error(`the commit did not land: ${JSON.stringify(committed)}`);
  console.log('OK: the session commits its writes');

  // The rollback: the writes never reach the engine.
  const session2 = n.hqlBegin(engine);
  n.hqlExecuteIn(session2, "BEGIN; INSERT INTO users ID 'u4' VALUES {name: 'dave', age: 50}", null);
  if (n.hqlRollback(session2) !== 0) throw new Error(`rollback failed: ${n.lastError()}`);
  const rolled = JSON.parse(n.hqlExecute(engine, 'SELECT name FROM users WHERE age = 50', null) ?? '[]');
  if (rolled.length !== 0) throw new Error(`the rollback did not drop the write: ${JSON.stringify(rolled)}`);
  console.log('OK: the session rolls its writes back');

  // The error classes: the SDK reads the class, never the message.
  const parse = n.hqlExecute(engine, 'SELECT FROM users', null);
  if (parse !== null) throw new Error('the broken script must fail');
  if (n.hqlErrorKind() !== 1) throw new Error(`expected the parse class, got ${n.hqlErrorKind()}`);
  const plan = n.hqlExecute(engine, "INSERT INTO users/u1 ID 'x' VALUES {name: 'x'}", null);
  if (plan !== null) throw new Error('the refused mutation must fail');
  if (n.hqlErrorKind() !== 2) throw new Error(`expected the plan class, got ${n.hqlErrorKind()}`);
  const runtime = n.hqlExecute(engine, 'SELECT name * 2 AS doubled FROM users', null);
  if (runtime !== null) throw new Error('the broken arithmetic must fail');
  if (n.hqlErrorKind() !== 3) throw new Error(`expected the runtime class, got ${n.hqlErrorKind()}`);
  console.log('OK: the error classes are parse, plan and runtime');

  n.hqlFree(session);
  n.hqlFree(session2);
  n.engineFree(engine);
} finally {
  rmSync(dir, { recursive: true, force: true });
}
