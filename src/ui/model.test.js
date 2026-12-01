import test from 'node:test';
import assert from 'node:assert/strict';
import { validateSetup, riderProgress } from './model.js';

test('accepts one to three connected riders and configurable race', () => {
  assert.equal(validateSetup({lapDistanceM:500,lapCount:3},[{name:'Ana',circumferenceMm:2300,connected:true}]),null);
  assert.equal(validateSetup({lapDistanceM:500,lapCount:3},[]), 'Adicione pelo menos um ciclista.');
  assert.equal(validateSetup({lapDistanceM:500,lapCount:3},Array(4).fill({name:'Ana',circumferenceMm:2300,connected:true})), 'O máximo é de três ciclistas.');
});
test('rejects invalid settings and missing connections', () => {
  assert.match(validateSetup({lapDistanceM:0,lapCount:2},[{name:'Ana',circumferenceMm:2300,connected:true}]),/distância/);
  assert.match(validateSetup({lapDistanceM:500,lapCount:0},[{name:'Ana',circumferenceMm:2300,connected:true}]),/voltas/);
  assert.match(validateSetup({lapDistanceM:500,lapCount:2},[{name:'Ana',circumferenceMm:0,connected:true}]),/circunferência/);
  assert.match(validateSetup({lapDistanceM:500,lapCount:2},[{name:'Ana',circumferenceMm:2300,connected:false}]),/Conecte/);
});
test('maps accumulated distance to lap and track position', () => {
  assert.deepEqual(riderProgress(1250000,500000,3),{lap:3, fraction:0.5, totalFraction:1250000/1500000});
});
