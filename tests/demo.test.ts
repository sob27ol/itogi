/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeStreak, petGrowth, localNow, totalSparks, planReminders } from '../src/core/index.ts';
import { demoNow, demoState } from '../src/demo/state.ts';

test('демо: вечер без отчёта, серия 19, одна заморозка, Юный Космик', () => {
  const now = demoNow(localNow(new Date('2026-12-01T12:00:00')));
  const s = demoState(now);
  const st = computeStreak(Object.keys(s.reports), now);
  assert.equal(st.current, 19);
  assert.equal(st.todayDone, false);
  assert.equal(st.freezes, 1);
  assert.equal(st.frozenDates.length, 1);
  assert.equal(petGrowth(st.totalReports).stage, 'teen');
  assert.ok(totalSparks(s, st) > 200);
  assert.ok(Object.keys(s.weeks).length === 1);
  assert.ok(planReminders(s, st, now).length > 0);
});
