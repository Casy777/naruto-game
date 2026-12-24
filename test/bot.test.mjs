import test from 'node:test';
import assert from 'node:assert/strict';
import { driveFull } from '../src/bot.mjs';

function assertComplete(result) {
  assert.equal(result.phase, 'done');
  assert.equal(result.clearedRoute, result.routeGoal);
  assert.deepEqual(result.contracts, [0, 1]);
  assert.equal(result.stars, 3);
  assert.equal(result.rescue, 'done');
  assert.equal(result.parcel, 'delivered');
  assert.ok(result.points.busArrival > 0);
  assert.ok(result.points.festival > 0);
  assert.ok(result.controls.length > 0);
}

test('U 430 mit Tarron schließt alle Missionsziele ab', () => {
  assertComplete(driveFull('u430', 'tarron', '12345670'));
});

test('Die Missionssteuerung adaptiert zu anderen Sternpositionen', () => {
  assertComplete(driveFull('u430', 'tarron', 'deadbeef'));
  assertComplete(driveFull('u430', 'tarron', '33333333'));
});
