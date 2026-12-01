import test from 'node:test';
import assert from 'node:assert/strict';
import { connectCycplus } from './cycplus.js';

function fakeBluetooth() {
  const handlers = new Map();
  let connected = false;
  const characteristic = {
    addEventListener(name, fn) { handlers.set(name, fn); },
    removeEventListener(name) { handlers.delete(name); },
    async startNotifications() { return this; },
    async stopNotifications() {},
    emit(value) { handlers.get('characteristicvaluechanged')?.({ target: { value } }); },
  };
  const device = {
    id:'sensor-1', name:'CYCPLUS S3 32017',
    addEventListener(name, fn) { handlers.set(name, fn); },
    removeEventListener(name) { handlers.delete(name); },
    gatt: { get connected() { return connected; }, async connect() { connected = true; return { getPrimaryService: async () => ({ getCharacteristic: async () => characteristic }) }; }, disconnect() { connected = false; handlers.get('gattserverdisconnected')?.(); } },
  };
  return { device, characteristic, bluetooth: { requestDevice: async () => device } };
}

test('streams wheel measurements and reports missing wheel fields', async () => {
  const fake=fakeBluetooth(), samples=[], errors=[];
  const connection=await connectCycplus(s => samples.push(s), () => {}, e => errors.push(e), fake.bluetooth);
  fake.characteristic.emit(new DataView(Uint8Array.from([1,1,0,0,0,0,4]).buffer));
  fake.characteristic.emit(new DataView(Uint8Array.from([2,1,0,1,0]).buffer));
  assert.equal(connection.connected,true);
  assert.deepEqual(samples,[{cumulativeRevolutions:1,eventTimeTicks:1024}]);
  assert.equal(errors.length,1);
});

test('disconnects and explicitly reconnects', async () => {
  const fake=fakeBluetooth(); let disconnected=0;
  const connection=await connectCycplus(() => {}, () => disconnected++, () => {}, fake.bluetooth);
  connection.disconnect();
  assert.equal(connection.connected,false);
  assert.equal(disconnected,1);
  await connection.reconnect();
  assert.equal(connection.connected,true);
});

test('chooser cancellation propagates', async () => {
  await assert.rejects(connectCycplus(() => {}, () => {}, () => {}, {requestDevice: async () => { throw new Error('cancelled'); }}), /cancelled/);
});
test('prevents assigning one sensor to two cyclists', async () => {
  const fake=fakeBluetooth();
  await assert.rejects(connectCycplus(() => {}, () => {}, () => {}, fake.bluetooth, ['sensor-1']), /outro ciclista/);
  assert.equal(fake.device.gatt.connected,false);
});
test('disconnects if service discovery fails after pairing', async () => {
  let connected=false, disconnected=false;
  const device={id:'bad',addEventListener(){},removeEventListener(){},gatt:{get connected(){return connected},connect:async()=>{connected=true;return {getPrimaryService:async()=>{throw new Error('missing CSC')}}},disconnect:()=>{connected=false;disconnected=true}}};
  await assert.rejects(connectCycplus(()=>{},()=>{},()=>{},{requestDevice:async()=>device}),/missing CSC/);
  assert.equal(disconnected,true);
});
