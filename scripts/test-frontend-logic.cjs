/* global __dirname */
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const ts = require('typescript');

function load(relative) {
  const code = ts.transpileModule(readFileSync(join(__dirname, '..', relative), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  const module = { exports: {} };
  new Function('module', 'exports', 'require', code)(module, module.exports, require);
  return module.exports;
}
const { parseInteger, exerciseError, parseSetInput, recordedVolumeKg, activeSetKey, completeSessionSet, KG_TO_LB } = load('src/lib/workout-validation.ts');
const { ImportAttemptGuard, shouldResetImportRequest } = load('src/lib/import-attempt.ts');

test('editor preserves valid integers and rejects decimals, signs, timestamps and empty fields', () => {
  for (const input of ['', '2.5', '-1', 'NaN', 'Infinity', '1e2', '1:30', '9007199254740992']) assert.equal(parseInteger(input, 1), null, input);
  assert.equal(parseInteger(' 3 ', 1), 3);
  assert.equal(parseInteger('0', 1), null);
  assert.equal(parseInteger('0', 0), 0);
  assert.equal(exerciseError({ name: 'Squat', sets: 3, restSeconds: 0 }), null);
  assert.match(exerciseError({ name: 'Squat', sets: 2.5, restSeconds: 30 }), /Sets/);
  assert.match(exerciseError({ name: 'Squat', sets: 3, restSeconds: 15.5 }), /Rest/);
});
test('optional logs do not invent reps or weights', () => {
  assert.deepEqual(parseSetInput({ reps: '', weight: '', units: 'kg' }), { reps: '', weightKg: null, error: null });
  assert.deepEqual(parseSetInput({ reps: '0010', weight: '', units: 'kg' }), { reps: '10', weightKg: null, error: null });
  assert.equal(parseSetInput({ reps: '10', weight: '0', units: 'kg' }).weightKg, 0);
});
test('session validation accepts decimal weights, converts lb and enforces API limits', () => {
  const result = parseSetInput({ reps: '8', weight: String(50 * KG_TO_LB), units: 'lb' });
  assert.equal(result.error, null);
  assert.ok(Math.abs(result.weightKg - 50) < 1e-9);
  assert.equal(parseSetInput({ reps: '12', weight: '12.5', units: 'kg' }).weightKg, 12.5);
  assert.equal(parseSetInput({ reps: '1', weight: '2000', units: 'kg' }).error, null);
  for (const weight of ['-1', 'Infinity', '2000.1', '1e2', 'abc']) assert.ok(parseSetInput({ reps: '8', weight, units: 'kg' }).error, weight);
  for (const reps of ['0', '-1', '2.5', '8-12', '30 sec']) assert.ok(parseSetInput({ reps, weight: '', units: 'kg' }).error, reps);
});
test('volume distinguishes unrecorded from an explicitly logged zero', () => {
  assert.equal(recordedVolumeKg([{ reps: '', weightKg: null }, { reps: '8-12', weightKg: 10 }]), null);
  assert.equal(recordedVolumeKg([{ reps: '10', weightKg: 0 }]), 0);
  assert.equal(recordedVolumeKg([{ reps: '8', weightKg: 20 }, { reps: '10', weightKg: 5 }, { reps: '10', weightKg: null }]), 210);
});
test('import submission lock survives another screen attempt', () => {
  const guard = new ImportAttemptGuard(), token = guard.begin();
  assert.equal(guard.busy, true);
  assert.equal(guard.begin(), null);
  guard.finish(token);
  assert.equal(guard.busy, false);
  const retry = guard.begin();
  assert.notEqual(token, retry);
  guard.finish(token);
  assert.equal(guard.busy, true, 'late cleanup cannot unlock a newer attempt');
});
test('late import response cannot attach to another URL', async () => {
  const guard = new ImportAttemptGuard(), token = guard.begin();
  let resolve;
  const response = new Promise(done => { resolve = done; });
  let attached = null;
  const pending = response.then(id => { if (guard.isCurrent(token)) attached = id; });
  guard.changeSource(); resolve('old-import'); await pending;
  assert.equal(attached, null);
  guard.finish(token);
});
test('metadata rejections reset identity while ambiguous network failures retain it', () => {
  for (const code of ['VIDEO_TOO_LONG', 'VIDEO_DURATION_UNKNOWN', 'VIDEO_METADATA_TIMEOUT']) assert.equal(shouldResetImportRequest(code), true);
  for (const code of ['NETWORK_ERROR', 'UNEXPECTED_RESPONSE', undefined]) assert.equal(shouldResetImportRequest(code), false);
});
const routine = { id: 'routine', exercises: [{ sets: 2, restSeconds: 0 }] };
function session() {
  return { routineId: 'routine', startedAt: 100, exerciseIndex: 0, completed: {}, restUntil: null, restTotal: 60, note: '',
    setInput: { reps: '8', weight: String(50 * KG_TO_LB), units: 'lb' } };
}
test('a completed set retains reps and kg weight and rejects repeat/stale completion', () => {
  const original = session(), key = activeSetKey(original);
  const result = completeSessionSet(original, routine, key, 200, 'kg');
  assert.equal(result.error, null);
  assert.equal(result.session.completed[0].length, 1);
  assert.equal(result.session.completed[0][0].reps, '8');
  assert.ok(Math.abs(result.session.completed[0][0].weightKg - 50) < 1e-9);
  assert.equal(result.session.setInput, undefined);
  assert.equal(result.session.restUntil, 200, 'zero rest still gates another completion until rest advances');
  assert.ok(completeSessionSet(result.session, routine, key, 201, 'kg').error);
  const next = { ...result.session, restUntil: null };
  assert.ok(completeSessionSet(next, routine, key, 202, 'kg').error, 'old set identity cannot log the next set');
  const finished = completeSessionSet(next, routine, activeSetKey(next), 300, 'kg');
  assert.equal(finished.session.finishedAt, 300);
  assert.equal(finished.session.completed[0].length, 2);
  assert.equal(finished.session.completed[0][1].weightKg, null, 'optional inputs reset between sets');
  assert.ok(completeSessionSet(finished.session, routine, activeSetKey(finished.session), 400, 'kg').error);
});
test('invalid and paused sessions preserve unfinished inputs without recording a set', () => {
  const original = session(); original.setInput.reps = '2.5';
  assert.equal(completeSessionSet(original, routine, activeSetKey(original), 200, 'kg').session, original);
  original.setInput.reps = '8'; original.pausedAt = 150;
  assert.equal(completeSessionSet(original, routine, activeSetKey(original), 200, 'kg').session, original);
  const restored = JSON.parse(JSON.stringify(original));
  assert.deepEqual(restored.setInput, original.setInput, 'session storage round trip retains unfinished inputs and their units');
});
