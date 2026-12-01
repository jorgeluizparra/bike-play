export function validateSetup(config, riders) {
  if (riders.length < 1) return 'Adicione pelo menos um ciclista.';
  if (riders.length > 3) return 'O máximo é de três ciclistas.';
  if (!Number.isFinite(config.lapDistanceM) || config.lapDistanceM <= 0) return 'Informe uma distância de volta válida.';
  if (!Number.isInteger(config.lapCount) || config.lapCount < 1) return 'Informe uma quantidade de voltas válida.';
  if (riders.some(r => !r.name?.trim())) return 'Informe o nome de cada ciclista.';
  if (riders.some(r => !Number.isFinite(r.circumferenceMm) || r.circumferenceMm <= 0)) return 'Informe a circunferência de cada roda.';
  if (riders.some(r => !r.connected)) return 'Conecte todos os sensores antes da largada.';
  return null;
}

export function riderProgress(distanceMm, lapDistanceMm, lapCount) {
  const total = lapDistanceMm * lapCount;
  const clamped = Math.max(0, Math.min(distanceMm, total));
  return {
    lap: Math.min(lapCount, Math.floor(clamped / lapDistanceMm) + 1),
    fraction: clamped >= total ? 1 : (clamped % lapDistanceMm) / lapDistanceMm,
    totalFraction: clamped / total,
  };
}
