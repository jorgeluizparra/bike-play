/** Parse the wheel portion of Bluetooth Cycling Speed and Cadence Measurement. */
export function parseCscMeasurement(value) {
  if (!(value instanceof DataView) || value.byteLength < 1) return null;
  if (!(value.getUint8(0) & 1) || value.byteLength < 7) return null;
  return {
    cumulativeRevolutions: value.getUint32(1, true),
    eventTimeTicks: value.getUint16(5, true),
  };
}

export function advanceWheel(previous, current, circumferenceMm) {
  const revolutions = (current.cumulativeRevolutions - previous.cumulativeRevolutions) >>> 0;
  const ticks = (current.eventTimeTicks - previous.eventTimeTicks + 65536) % 65536;
  if (!revolutions || !ticks || !Number.isFinite(circumferenceMm) || circumferenceMm <= 0) {
    return { distanceMm: 0, speedKmh: 0 };
  }
  const speedKmh = revolutions * circumferenceMm * 1024 * 0.0036 / ticks;
  if (speedKmh > 100 || revolutions > 100) return { distanceMm: 0, speedKmh: 0 };
  return { distanceMm: revolutions * circumferenceMm, speedKmh: Math.round(speedKmh * 100) / 100 };
}
