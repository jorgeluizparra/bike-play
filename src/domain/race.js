import { advanceWheel } from './csc.js';

export function createRace(config, riders) {
  if (!Number.isFinite(config.lapDistanceM) || config.lapDistanceM <= 0 || !Number.isInteger(config.lapCount) || config.lapCount < 1) throw new Error('Configuração da corrida inválida');
  if (riders.length < 1 || riders.length > 3) throw new Error('A corrida precisa de 1 a 3 ciclistas');
  return {
    lapDistanceMm: config.lapDistanceM * 1000,
    lapCount: config.lapCount,
    winnerId: null,
    riders: riders.map(r => ({ ...r, distanceMm: 0, speedKmh: 0, lastSample: null, rejectedSample: null, connected: true })),
  };
}

export function applyWheelSample(state, riderId, sample) {
  if (state.winnerId) return state;
  const riders = state.riders.map(r => {
    if (r.id !== riderId) return r;
    if (!r.connected) return r;
    if (!r.lastSample) return { ...r, lastSample: sample, connected: true };
    const delta = advanceWheel(r.lastSample, sample, r.circumferenceMm);
    if (delta.distanceMm) return { ...r, lastSample: sample, rejectedSample: null, distanceMm: r.distanceMm + delta.distanceMm, speedKmh: delta.speedKmh };
    if (sample.cumulativeRevolutions === r.lastSample.cumulativeRevolutions) return { ...r, speedKmh: 0 };
    if (r.rejectedSample && advanceWheel(r.rejectedSample, sample, r.circumferenceMm).distanceMm) {
      return { ...r, lastSample: sample, rejectedSample: null, speedKmh: 0 };
    }
    return { ...r, rejectedSample: sample, speedKmh: 0 };
  });
  const rider = riders.find(r => r.id === riderId);
  return { ...state, riders, winnerId: rider && rider.distanceMm >= state.lapDistanceMm * state.lapCount ? riderId : null };
}

export function setRiderConnected(state, riderId, connected) {
  return { ...state, riders: state.riders.map(r => r.id === riderId ? { ...r, connected, speedKmh: 0, lastSample: null, rejectedSample: null } : r) };
}
