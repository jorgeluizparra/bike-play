import { parseCscMeasurement } from '../domain/csc.js';

/** Connect one CYCPLUS S3 after a user click. Call once for each bicycle. */
export async function connectCycplus(onSample, onDisconnect, onError = () => {}, bluetooth = navigator.bluetooth, excludedIds = []) {
  if (!bluetooth?.requestDevice) throw new Error('Este navegador não oferece Web Bluetooth. Use o Chrome.');
  const device = await bluetooth.requestDevice({ filters: [{ namePrefix: 'CYCPLUS S3' }], optionalServices: [0x1816] });
  if (excludedIds.includes(device.id)) throw new Error('Este sensor já pertence a outro ciclista. Escolha outro CYCPLUS S3.');
  let characteristic = null;
  let missingWheelReported = false;
  const handleValue = event => {
    const sample = parseCscMeasurement(event.target.value);
    if (sample) onSample(sample);
    else if (!missingWheelReported) {
      missingWheelReported = true;
      onError('O sensor não está enviando rotações da roda. Confira a montagem e o modo do CYCPLUS S3.');
    }
  };
  const handleDisconnect = () => onDisconnect();
  device.addEventListener('gattserverdisconnected', handleDisconnect);
  const connect = async () => {
    if (characteristic) characteristic.removeEventListener('characteristicvaluechanged', handleValue);
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(0x1816);
    characteristic = await service.getCharacteristic(0x2a5b);
    characteristic.addEventListener('characteristicvaluechanged', handleValue);
    await characteristic.startNotifications();
  };
  try { await connect(); }
  catch (error) {
    if (characteristic) characteristic.removeEventListener('characteristicvaluechanged', handleValue);
    device.removeEventListener('gattserverdisconnected', handleDisconnect);
    if (device.gatt?.connected) device.gatt.disconnect();
    throw error;
  }
  return {
    deviceId: device.id,
    deviceName: device.name || 'CYCPLUS S3',
    get connected() { return !!device.gatt?.connected; },
    disconnect() { device.gatt?.disconnect(); },
    reconnect: connect,
  };
}
