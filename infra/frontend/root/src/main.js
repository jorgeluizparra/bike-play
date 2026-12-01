import { connectCycplus } from './bluetooth/cycplus.js';
import { createRace, applyWheelSample, setRiderConnected } from './domain/race.js';
import { validateSetup, riderProgress } from './ui/model.js';

const app = document.querySelector('#app');
const colors = ['#f8b84e', '#5ee1c0', '#f17d98'];
const pathD = 'M 200 490 C 75 490 55 395 110 330 C 160 270 190 300 255 315 C 340 335 385 265 400 190 C 415 100 480 75 560 100 C 640 125 675 185 710 200 C 770 220 840 175 885 230 C 930 285 910 390 855 450 C 800 510 720 490 650 455 C 585 420 540 425 480 465 C 400 520 320 510 200 490 Z';
const saved = (() => { try { return JSON.parse(localStorage.getItem('bike-play-settings') || '{}'); } catch { return {}; } })();
let config = { lapDistanceM: saved.lapDistanceM ?? 500, lapCount: saved.lapCount ?? 3 };
let riders = [{ id: crypto.randomUUID(), name: saved.riders?.[0]?.name || '', circumferenceMm: saved.riders?.[0]?.circumferenceMm || 2300, connection: null, hasData: false, latestSample: null, error: '' }];
let race = null;
let stage = 'setup';
let countdown = 3;
let pairing = false;
let lastReceived = new Map();

const esc = value => String(value).replace(/[&<>"']/g, char => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[char]);
const formatDistance = meters => meters < 1000 ? `${Math.round(meters)} m` : `${(meters / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 2 })} km`;
const persist = () => localStorage.setItem('bike-play-settings', JSON.stringify({ ...config, riders: riders.map(({name,circumferenceMm}) => ({name,circumferenceMm})) }));

function setupHtml() {
  return `<main class="shell"><header class="topbar"><div class="brand"><span class="brand-icon">↗</span><span>BIKE<span class="accent">PLAY</span></span></div><span class="top-note">CORRIDA LOCAL · ATÉ 3 BIKES</span></header>
    <section class="hero"><div class="eyebrow"><span class="live-dot"></span> PREPARE A LARGADA</div><h1>A pista espera por <em>vocês.</em></h1><p>Conecte os sensores, ajuste o desafio e veja cada pedalada virar distância na pista.</p></section>
    <div class="setup-grid"><section class="panel riders-panel"><div class="panel-heading"><div><span class="step">01</span><h2>Ciclistas</h2></div><span class="meta">${riders.length} / 3</span></div>
      <div class="rider-list">${riders.map((r,i) => `<article class="rider-card" data-rider-id="${r.id}" style="--rider:${colors[i]}"><div class="rider-number">0${i+1}</div><div class="rider-fields"><label>Nome do ciclista<input data-id="${r.id}" data-field="name" maxlength="24" placeholder="Ex.: Ana" value="${esc(r.name)}"></label><label>Circunferência da roda <span>mm</span><input data-id="${r.id}" data-field="circumferenceMm" type="number" min="1000" max="4000" step="1" value="${r.circumferenceMm}"></label></div><div class="connection"><span class="status ${r.connection?.connected ? (r.hasData ? 'ok':'waiting') : 'off'}">${r.connection?.connected ? (r.hasData ? '● Pronto':'● Aguardando pedalada') : '○ Desconectado'}</span><button class="small-btn" data-action="${r.connection ? 'reconnect':'connect'}" data-id="${r.id}">${r.connection?.connected ? 'Conectado' : r.connection ? 'Reconectar' : 'Conectar sensor'}</button>${riders.length > 1 ? `<button class="remove-btn" data-action="remove" data-id="${r.id}" aria-label="Remover ${esc(r.name || 'ciclista')}">×</button>` : ''}</div>${r.error ? `<p class="field-error">${esc(r.error)}</p>` : ''}</article>`).join('')}</div>
      ${riders.length < 3 ? '<button class="add-btn" data-action="add">＋ Adicionar ciclista</button>' : ''}<p class="helper">Cada bicicleta precisa do seu próprio CYCPLUS S3. Pedale um pouco após conectar para confirmar a leitura.</p></section>
      <section class="panel settings-panel"><div class="panel-heading"><div><span class="step">02</span><h2>Desafio</h2></div><span class="meta">CONFIGURAÇÃO</span></div><div class="settings-body"><label>Distância de cada volta <span>metros</span><input id="lapDistance" type="number" min="1" step="1" value="${config.lapDistanceM}"></label><label>Quantidade de voltas<input id="lapCount" type="number" min="1" step="1" value="${config.lapCount}"></label><div class="goal-card"><span>DISTÂNCIA TOTAL</span><strong>${formatDistance(config.lapDistanceM * config.lapCount)}</strong><small>por ciclista até a chegada</small></div></div><div class="start-area"><p id="setup-error" class="field-error"></p><button class="start-btn" data-action="start">INICIAR CORRIDA <span>→</span></button><small>O primeiro a completar a meta vence.</small></div></section></div><footer class="footer">BIKE PLAY <span>·</span> PEDALE. DISPUTE. VENÇA.</footer></main>`;
}

function trackHtml() {
  const totalM = config.lapDistanceM * config.lapCount;
  return `<main class="shell race-shell"><header class="topbar"><div class="brand"><span class="brand-icon">↗</span><span>BIKE<span class="accent">PLAY</span></span></div><span class="race-indicator"><span class="live-dot"></span> ${stage === 'countdown' ? 'PREPARANDO LARGADA' : race?.winnerId ? 'CORRIDA ENCERRADA' : 'CORRIDA EM ANDAMENTO'}</span></header>
  <div class="race-header"><div><div class="eyebrow">O CIRCUITO</div><h1>${race?.winnerId ? 'Temos um vencedor.' : 'Cada volta conta.'}</h1></div><div class="target"><span>META DA CORRIDA</span><strong>${formatDistance(totalM)}</strong><small>${config.lapCount} volta${config.lapCount > 1 ? 's':''} de ${formatDistance(config.lapDistanceM)}</small></div></div>
  <div class="race-grid"><section class="track-card"><div class="track-top"><span>VISTA DA PISTA</span><span>LINHA DE CHEGADA <b>▨</b></span></div><svg id="track" viewBox="0 0 1000 600" role="img" aria-label="Circuito visto de cima"><defs><pattern id="grass" width="32" height="32" patternUnits="userSpaceOnUse"><circle cx="4" cy="4" r="1" fill="#2d5a49"/></pattern></defs><rect width="1000" height="600" fill="#174335"/><rect width="1000" height="600" fill="url(#grass)"/><path d="${pathD}" fill="none" stroke="#0a2824" stroke-width="112" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD}" fill="none" stroke="#d4bea0" stroke-width="96" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD}" fill="none" stroke="#47555a" stroke-width="82" stroke-linecap="round" stroke-linejoin="round"/><path d="${pathD}" fill="none" stroke="#778183" stroke-width="2" stroke-dasharray="12 18"/><path id="track-path" d="${pathD}" fill="none" stroke="transparent" stroke-width="1"/><g transform="translate(198 490) rotate(-90)"><rect x="-6" y="-45" width="12" height="90" fill="#f5f1dc"/><path d="M-6 -45v90 M0 -45v90 M6 -45v90" stroke="#1d292b" stroke-width="3" stroke-dasharray="8 8"/></g><text x="490" y="305" text-anchor="middle" fill="#87b59d" font-size="20" font-weight="800" letter-spacing="5">BIKE PLAY</text><g id="rider-markers"></g></svg><div class="track-bottom"><span>● SENSOR BLE ATIVO</span><span>${riders.length} CICLISTA${riders.length > 1 ? 'S' : ''}</span></div></section>
  <aside class="leaderboard"><div class="board-title"><span>CLASSIFICAÇÃO</span><span>↗</span></div><div id="leader-list"></div><button class="exit-btn" data-action="new">↺ Nova corrida</button></aside></div>
  ${stage === 'countdown' ? `<div class="overlay"><div class="countdown-box"><span>PREPARE-SE</span><strong>${countdown}</strong><small>A largada está chegando</small></div></div>` : ''}
  ${race?.winnerId ? `<div class="overlay"><div class="winner-box"><div class="trophy">🏆</div><span>VENCEDOR DA CORRIDA</span><h2>${esc(riders.find(r => r.id === race.winnerId)?.name || '')}</h2><p>Primeiro a completar ${formatDistance(totalM)}</p><button class="start-btn" data-action="new">NOVA CORRIDA <span>→</span></button></div></div>` : ''}</main>`;
}

function render() {
  app.innerHTML = stage === 'setup' ? setupHtml() : trackHtml();
  if (stage === 'race' || stage === 'countdown') renderRaceData();
}

function updateSetupConnection(r) {
  const card = [...document.querySelectorAll('[data-rider-id]')].find(el => el.dataset.riderId === r.id);
  if (!card) return;
  const status = card.querySelector('.status');
  const connected = !!r.connection?.connected;
  status.className = `status ${connected ? (r.hasData ? 'ok' : 'waiting') : 'off'}`;
  status.textContent = connected ? (r.hasData ? '● Pronto' : '● Aguardando pedalada') : '○ Desconectado';
  const button = card.querySelector('.small-btn');
  button.textContent = connected ? 'Conectado' : r.connection ? 'Reconectar' : 'Conectar sensor';
  button.dataset.action = r.connection ? 'reconnect' : 'connect';
  let error = card.querySelector('.field-error');
  if (r.error && !error) { error = document.createElement('p'); error.className = 'field-error'; card.append(error); }
  if (error) error.textContent = r.error;
}

function renderRaceData() {
  if (!race) return;
  const path = document.querySelector('#track-path');
  const markers = document.querySelector('#rider-markers');
  const board = document.querySelector('#leader-list');
  if (!path || !markers || !board) return;
  const totalLength = path.getTotalLength();
  markers.innerHTML = race.riders.map((r,i) => {
    const fraction = riderProgress(r.distanceMm, race.lapDistanceMm, race.lapCount).fraction;
    const point = path.getPointAtLength(fraction * totalLength);
    const offset = i * 16 - (race.riders.length-1)*8;
    return `<g transform="translate(${point.x + offset} ${point.y + offset})"><circle r="22" fill="${colors[i]}" stroke="#10272b" stroke-width="5"/><text text-anchor="middle" dominant-baseline="central" font-size="18" font-weight="900" fill="#10272b">${i+1}</text></g>`;
  }).join('');
  const ranked = [...race.riders].sort((a,b) => b.distanceMm-a.distanceMm);
  board.innerHTML = ranked.map((r,rank) => {
    const index = race.riders.findIndex(item => item.id === r.id);
    const progress = riderProgress(r.distanceMm,race.lapDistanceMm,race.lapCount);
    const fresh = Date.now() - (lastReceived.get(r.id) || 0) < 3000;
    return `<div class="leader" style="--rider:${colors[index]}"><div class="leader-head"><span class="place">${String(rank+1).padStart(2,'0')}</span><div><strong>${esc(r.name)}</strong><small>${!r.connected ? 'Sensor desconectado' : !fresh && stage === 'race' ? 'Aguardando pedalada' : `Volta ${progress.lap} de ${race.lapCount}`}</small></div><b>${(fresh ? r.speedKmh : 0).toLocaleString('pt-BR',{maximumFractionDigits:1})}<small> km/h</small></b></div><div class="progress"><span style="width:${progress.totalFraction*100}%"></span></div><div class="leader-foot"><span>${formatDistance(r.distanceMm/1000)} percorridos</span><span>${Math.floor(progress.totalFraction*100)}%</span></div>${!r.connected ? `<button class="small-btn reconnect-race" data-action="reconnect" data-id="${r.id}">Reconectar sensor</button>` : ''}</div>`;
  }).join('');
  ranked.forEach((r, index) => {
    if (!r.error) return;
    const message = document.createElement('p');
    message.className = 'field-error';
    message.textContent = r.error;
    board.children[index].append(message);
  });
}

function updateConfigFromInputs() {
  config.lapDistanceM = Number(document.querySelector('#lapDistance')?.value);
  config.lapCount = Number(document.querySelector('#lapCount')?.value);
  persist();
  const goal = document.querySelector('.goal-card strong');
  if (goal) goal.textContent = formatDistance(config.lapDistanceM * config.lapCount);
}

async function connectRider(r) {
  if (pairing || !riders.includes(r)) return;
  pairing = true;
  r.error = '';
  try {
    if (r.connection) { await r.connection.reconnect(); if (race) race=setRiderConnected(race,r.id,true); }
    else {
      const connection = await connectCycplus(
      sample => {
        r.latestSample = sample; r.hasData = true; lastReceived.set(r.id,Date.now());
        if (stage === 'race' && race && !race.winnerId) {
          race = applyWheelSample(race,r.id,sample);
          if (race.winnerId) render(); else renderRaceData();
        } else if (stage === 'setup') updateSetupConnection(r);
      },
      () => { r.hasData=false; r.latestSample=null; if (race) race=setRiderConnected(race,r.id,false); if (stage === 'setup') updateSetupConnection(r); else render(); },
      message => { r.error=message; if (stage === 'setup') updateSetupConnection(r); else alert(message); },
      navigator.bluetooth,
      riders.filter(other => other !== r && other.connection).map(other => other.connection.deviceId)
    );
      if (!riders.includes(r)) { connection.disconnect(); return; }
      r.connection = connection;
    }
    render();
  } catch (error) { r.error = error?.message || 'Não foi possível conectar o sensor.'; if (stage === 'setup') updateSetupConnection(r); else render(); }
  finally { pairing = false; }
}

function startRace() {
  updateConfigFromInputs();
  const error = validateSetup(config,riders.map(r => ({...r,connected:!!r.connection?.connected && r.hasData})));
  if (error) { document.querySelector('#setup-error').textContent=error; return; }
  persist();
  race=createRace(config,riders.map(r => ({id:r.id,name:r.name.trim(),circumferenceMm:r.circumferenceMm})));
  stage='countdown'; countdown=3; render();
  const timer=setInterval(() => {
    countdown--;
    if (countdown <= 0) {
      clearInterval(timer);
      stage='race';
    }
    render();
  },1000);
}

app.addEventListener('input', event => {
  const target=event.target;
  if (target.id === 'lapDistance' || target.id === 'lapCount') { updateConfigFromInputs(); return; }
  if (!target.dataset?.id) return;
  const r=riders.find(item => item.id === target.dataset.id);
  if (!r) return;
  if (target.dataset.field === 'name') r.name=target.value;
  if (target.dataset.field === 'circumferenceMm') r.circumferenceMm=Number(target.value);
  persist();
});
app.addEventListener('click', event => {
  const button=event.target.closest('[data-action]');
  if (!button) return;
  const r=riders.find(item => item.id === button.dataset.id);
  switch(button.dataset.action) {
    case 'add': if (riders.length < 3) { riders.push({id:crypto.randomUUID(),name:saved.riders?.[riders.length]?.name || '',circumferenceMm:saved.riders?.[riders.length]?.circumferenceMm || 2300,connection:null,hasData:false,latestSample:null,error:''}); render(); } break;
    case 'remove': if (r && riders.length > 1) { r.connection?.disconnect(); riders=riders.filter(item=>item!==r); persist(); render(); } break;
    case 'connect': case 'reconnect': if (r) connectRider(r); break;
    case 'start': startRace(); break;
    case 'new': race=null; stage='setup'; riders.forEach(r => { r.hasData=false; r.latestSample=null; }); render(); break;
  }
});

render();
setInterval(() => { if (stage === 'race' && race && !race.winnerId) renderRaceData(); }, 1000);
