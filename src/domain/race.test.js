import test from 'node:test';
import assert from 'node:assert/strict';
import { createRace, applyWheelSample, setRiderConnected } from './race.js';

test('first sample is baseline and solo rider wins', () => {
  let s=createRace({lapDistanceM:2.3,lapCount:1},[{id:'a',name:'Ana',circumferenceMm:2300}]);
  s=applyWheelSample(s,'a',{cumulativeRevolutions:10,eventTimeTicks:1000});
  assert.equal(s.riders[0].distanceMm,0);
  s=applyWheelSample(s,'a',{cumulativeRevolutions:11,eventTimeTicks:2024});
  assert.equal(s.winnerId,'a');
});
test('first finisher wins and freezes the other rider', () => {
  let s=createRace({lapDistanceM:2.3,lapCount:1},[{id:'a',name:'Ana',circumferenceMm:2300},{id:'b',name:'Bia',circumferenceMm:2300}]);
  for(const id of ['a','b']) s=applyWheelSample(s,id,{cumulativeRevolutions:0,eventTimeTicks:0});
  s=applyWheelSample(s,'a',{cumulativeRevolutions:1,eventTimeTicks:1024});
  s=applyWheelSample(s,'b',{cumulativeRevolutions:1,eventTimeTicks:1024});
  assert.equal(s.winnerId,'a');
  assert.equal(s.riders[1].distanceMm,0);
});
test('reconnection sets a new wheel baseline without counting missed rotations', () => {
  let s=createRace({lapDistanceM:100,lapCount:1},[{id:'a',name:'Ana',circumferenceMm:2300}]);
  s=applyWheelSample(s,'a',{cumulativeRevolutions:1,eventTimeTicks:1000});
  s=setRiderConnected(s,'a',false);
  s=setRiderConnected(s,'a',true);
  s=applyWheelSample(s,'a',{cumulativeRevolutions:20,eventTimeTicks:3000});
  assert.equal(s.riders[0].distanceMm,0);
});
