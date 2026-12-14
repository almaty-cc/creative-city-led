/* Creative City · LED-ролики. Сцены по образцу бренд-платформы (Lenis + GSAP ScrollTrigger), примерка на LED, бриф → PDF → WhatsApp. */
(() => {
'use strict';
const cards = window.CC_EXAMPLES;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const byId = id => document.getElementById(id);
const pad2 = n => String(n).padStart(2, '0');
const clamp01 = v => Math.max(0, Math.min(1, v));
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const form = byId('request');
const chosen = new Map();
const WHOLE = 'Кадр целиком';
const WHATSAPP = 'https://wa.me/77752020022';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
let off = false; try { off = localStorage.getItem('cc-motion') === 'off'; } catch (e) {}
const motion = !off && !reduced && !!(window.gsap && window.ScrollTrigger);
const fine = matchMedia('(pointer:fine)').matches;
const BG = window.CCBG = window.CCBG || { s: 0, y: 0, mx: .5, my: .5, paused: false, still: false, active: 0 };
BG.still = !motion;
if (!motion) document.documentElement.classList.add('no-motion');
const formatPrices = { '2D': ['2D-ролик', '40 000 ₸'], '3D': ['ИИ-ролик', '120 000 ₸'] };
// внутреннее значение формата «3D» осталось прежним (каталог, папки examples/3D), на экране — «ИИ»
const kindLabel = k => k === '3D' ? 'ИИ' : k;
const labels = { format:'Формат', goal:'Задача', message:'Главное сообщение', company:'Компания', brand:'Бренд', screen:'Адрес экрана', language:'Язык', ru:'Текст RU', kk:'Текст KZ', idea:'Идея', avoid:'Чего избегать', refs:'Свои референсы', files:'Исходники', date:'Желаемая дата', person:'Контактное лицо', contact:'Телефон или email' };
const hints = { 'Акция':'Укажите главное предложение. Например, «Скидка 20% до воскресенья».', 'Открытие':'Напишите, что открывается, когда и где.', 'Продукт или услуга':'Назовите продукт и одну особенность, которую стоит выделить.', 'Бренд':'Какую одну мысль или ассоциацию вы хотите оставить?', 'Другое':'Опишите одной фразой, что зритель должен понять.' };
const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const preview = card => card.video ? card.poster : card.src;
let lenis = null;
const scrollToEl = target => { if (!target) return; lenis ? lenis.scrollTo(target, { duration: 1.6, offset: target.matches('main > .s') ? 0 : -84 }) : target.scrollIntoView({ behavior: motion ? 'smooth' : 'auto' }); };

// Ролики (без звука) сами играют, пока их видно, и встают на паузу, когда ушли с экрана.
// Если человек сам поставил паузу (любой кнопкой, в том числе нативной в «Крупно»), прокрутка ролик не включает.
// При кнопке сайта «Отключить анимацию» ролики сами не стартуют, только по кнопке.
const userPaused = new WeakSet();
// паузы, которые ставит сам сайт (ролик ушёл с экрана), не считаются ручными
function trackUserPause(v) {
  v.addEventListener('play', () => userPaused.delete(v));
  v.addEventListener('pause', () => { if (v._autoPause) v._autoPause = false; else if (!v.ended) userPaused.add(v); });
}
function autoPause(v) { if (v.paused) return; v._autoPause = true; v.pause(); }
const PLAY_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
const PAUSE_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 5h3v14h-3zM13.5 5h3v14h-3z"/></svg>';
function videoButton(v, box) {
  const b = el('button', 'vbtn'); b.type = 'button';
  const sync = () => { const p = v.paused; b.innerHTML = p ? PLAY_ICON : PAUSE_ICON; b.setAttribute('aria-label', (p ? 'Включить ролик' : 'Пауза') + (v.getAttribute('aria-label') ? ': ' + v.getAttribute('aria-label') : '')); };
  b.addEventListener('click', e => { e.stopPropagation(); if (v.paused) v.play().catch(() => {}); else v.pause(); });
  for (const ev of ['play', 'pause', 'playing']) v.addEventListener(ev, sync);
  sync(); box.append(b);
}
function freeVideo(v) { if (!v.getAttribute('src')) return; v.dataset.src = v.getAttribute('src'); autoPause(v); v.removeAttribute('src'); v.load(); }
function autoVideo(v, box, threshold = .35, free = false) {
  v.muted = true; v.defaultMuted = true; v.playsInline = true; v.controls = false;
  trackUserPause(v);
  if (box) videoButton(v, box);
  v._io = new IntersectionObserver(([e]) => {
    if (e.isIntersecting) { if (v.dataset.src && !v.getAttribute('src')) v.src = v.dataset.src; if (!off && !userPaused.has(v)) v.play().catch(() => {}); }
    else if (free) freeVideo(v); else autoPause(v);
  }, { threshold });
  v._io.observe(v);
}
// Файл, брошенный мимо плитки загрузки, не должен открываться вместо сайта.
for (const ev of ['dragover', 'drop']) document.addEventListener(ev, e => { if (e.dataTransfer?.types?.includes('Files')) e.preventDefault(); });
$$('.fcard__video').forEach(v => autoVideo(v, v.parentElement, .3));

/* ================= формат ================= */
function syncFormat() {
  const value = form.elements.format.value;
  $$('[data-format]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.format === value)));
  $$('.fcard').forEach(c => c.classList.toggle('is-selected', c.querySelector('[data-format]')?.dataset.format === value));
  const price = formatPrices[value];
  byId('summary-format').textContent = price ? price.join(' · ') : 'Помогите выбрать';
}
$$('[data-format]').forEach(b => b.addEventListener('click', () => {
  form.elements.format.value = b.dataset.format;
  syncFormat();
  if (b.closest('.hero')) scrollToEl(byId('formats'));
}));

/* ================= выбор референсов ================= */
function toggle(card, part) {
  const picks = chosen.get(card.id) ?? new Set();
  picks.has(part) ? picks.delete(part) : picks.add(part);
  picks.size ? chosen.set(card.id, picks) : chosen.delete(card.id);
  refreshSelection();
}
function refreshSelection() {
  const list = byId('selected');
  list.replaceChildren();
  for (const card of cards) {
    const picks = chosen.get(card.id);
    if (!picks?.size) continue;
    const row = el('div', 'pick');
    const img = el('img'); img.src = preview(card); img.alt = '';
    const text = el('div'); text.append(el('b', '', card.title), el('span', '', [...picks].join(', ')));
    const rm = el('button', '', '×'); rm.type = 'button';
    rm.setAttribute('aria-label', 'Убрать «' + card.title + '» из заявки');
    rm.addEventListener('click', () => { chosen.delete(card.id); refreshSelection(); });
    row.append(img, text, rm);
    list.append(row);
  }
  const n = chosen.size;
  byId('count').textContent = n;
  byId('empty').hidden = n > 0;
  byId('dockCount').textContent = n;
  byId('dockCount').hidden = !n;
  $$('.wpanel .part[data-part]').forEach(b => b.setAttribute('aria-pressed', String(!!chosen.get(b.dataset.card)?.has(b.dataset.part))));
  syncReference();
}

/* ================= 03 работы: панели ================= */
const track = byId('worksTrack');
let filter = 'Все';
const filtered = () => cards.filter(c => filter === 'Все' || c.kind === filter);
function renderFilters() {
  const box = byId('filters');
  box.replaceChildren();
  for (const name of ['Все', '2D', '3D']) {
    const total = name === 'Все' ? cards.length : cards.filter(c => c.kind === name).length;
    if (!total) continue;
    const b = el('button'); b.type = 'button';
    b.append(name === 'Все' ? name : kindLabel(name), el('span', '', String(total)));
    b.setAttribute('aria-pressed', String(name === filter));
    b.addEventListener('click', () => { filter = name; renderFilters(); renderPanels(); if (motion) ScrollTrigger.refresh(); });
    box.append(b);
  }
}
function renderPanels() {
  // старые панели: отключаем наблюдатели и освобождаем видео, чтобы буферы не копились при смене фильтра
  $$('.wpanel', track).forEach(p => { $$('video', p).forEach(v => { v._io?.disconnect(); clearMedia(v); }); p.remove(); });
  const list = filtered();
  list.forEach((card, i) => {
    const p = el('article', 'apanel wpanel');
    p.innerHTML = `<div class="apanel__top"><span>${pad2(i + 1)} / ${pad2(list.length)}</span><span>${esc(kindLabel(card.kind))} · ${esc(card.tag)}</span></div>
      <div class="wpanel__art"></div>
      <div><h3 class="wpanel__name">${esc(card.title)}</h3><p class="wpanel__why">${esc(card.why)}</p></div>
      <div class="parts" role="group" aria-label="Что взять из «${esc(card.title)}»"></div>`;
    const art = $('.wpanel__art', p);
    if (card.video) {
      const v = el('video'); v.src = card.src; v.loop = true; v.preload = 'none';
      if (card.poster) { v.poster = card.poster; art.classList.add('vbox'); art.style.setProperty('--poster', `url("${card.poster}")`); }
      v.setAttribute('aria-label', card.title);
      art.append(v);
      autoVideo(v, art, .35, true);
    } else {
      const img = el('img'); img.src = card.src; img.alt = card.title; img.loading = 'lazy'; art.append(img);
    }
    const parts = $('.parts', p);
    for (const part of [...card.parts, WHOLE]) {
      const b = el('button', 'part' + (part === WHOLE ? ' part--whole' : ''), part === WHOLE ? '♡ Кадр целиком' : part);
      b.type = 'button'; b.dataset.card = card.id; b.dataset.part = part;
      b.addEventListener('click', () => toggle(card, part));
      parts.append(b);
    }
    if (works.includes(card)) {
      const t = el('button', 'part part--try', 'Примерить →'); t.type = 'button';
      t.addEventListener('click', () => { showOriginal(card); scrollToEl(byId('tryon')); });
      parts.append(t);
    }
    track.append(p);
  });
  if (motion) panelMotion();
  refreshSelection();
}
let horiz = null;
function panelMotion() {
  $$('.wpanel').forEach(p => {
    gsap.fromTo(p, { rotation: 4, y: 70, scale: .9 }, { rotation: 0, y: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: p, containerAnimation: horiz, start: 'left right', end: 'center center', scrub: true } });
    const st = { trigger: p, containerAnimation: horiz, start: 'left 90%', end: 'center 60%', scrub: true };
    gsap.fromTo($('.wpanel__art', p), { clipPath: 'inset(12% 18% 12% 18% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 20px)', ease: 'none', scrollTrigger: st });
    gsap.from($('.wpanel__name', p), { xPercent: 22, opacity: 0, ease: 'none', scrollTrigger: st });
    gsap.from($$('.part', p), { y: 16, opacity: 0, stagger: .04, ease: 'none', scrollTrigger: st });
  });
  byId('works').style.height = (filtered().length * 46 + 110) + 'vh';
}

/* ================= 05 примерка на LED ================= */
const scenes = [
  { id: 'alfarabi-night', label: 'Аль-Фараби — Жамакаева', note: 'ночь', photo: 'assets/night-led.jpg', width: 1600, height: 900, corners: [[952, 148], [1414, 132], [1418, 461], [952, 468]] },
  { id: 'esentai', label: 'Аль-Фараби — Esentai', photo: 'assets/649376d13afd0a95.webp', width: 2048, height: 1365, corners: [[1018, 328], [1602, 313], [1601, 745], [1018, 746]] },
  { id: 'abaya', label: 'Абая — Байтурсынова', photo: 'assets/eb412720e3470def.webp', width: 2048, height: 1365, corners: [[398, 505], [819, 518], [815, 818], [375, 808]] },
  { id: 'khadzhimukan', label: 'Хаджимукана — Назарбаева', photo: 'assets/635724213911cb38.webp', width: 2048, height: 1365, corners: [[1082, 425], [1552, 409], [1547, 773], [1076, 773]] },
  { id: 'almaty', label: 'Аль-Фараби — Жарокова', photo: 'assets/acfd1a8e5ffd4e0c.webp', width: 2048, height: 1365, corners: [[1216, 299], [1794, 278], [1800, 698], [1220, 700]] },
  { id: 'traffic', label: 'Достык — Жолдасбекова', photo: 'assets/842c4806c952ed76.webp', width: 1601, height: 754, corners: [[743, 126], [1052, 122], [1053, 370], [740, 371]] },
];
const works = cards.some(c => c.tryon) ? cards.filter(c => c.tryon) : cards;
const streetStage = byId('street-stage'), streetImage = byId('street-image'), screenLayer = byId('screen-layer'), closeStage = byId('close-stage');
const referenceButton = byId('use-reference'), viewButtons = $$('[data-view]'), fileInput = byId('own-file');
const uploadStatus = byId('own-status'), resetButton = byId('own-reset'), playButton = byId('try-video-play'), playbackStatus = byId('try-video-status');
let scene = scenes[0], work = works[0], own = null, catalogVideo = null, pendingUpload = 0, stageVisible = false;

const activeVideo = () => { const m = own ? own.media : catalogVideo; return m instanceof HTMLVideoElement ? m : null; };
function setPlaybackStatus(msg) { playbackStatus.textContent = msg; playbackStatus.hidden = !msg; }
function updatePlayback() { const v = activeVideo(); playButton.hidden = !v; playButton.textContent = v && !v.paused ? '❚❚ Пауза' : '▶ Воспроизвести видео'; }
function playVideo(video, manual = false) {
  video.play().then(() => { if (activeVideo() === video) setPlaybackStatus(''); }).catch(error => {
    if (activeVideo() !== video || error.name === 'AbortError') return;
    if (video.error || error.name === 'NotSupportedError') setPlaybackStatus('Видео не удалось открыть. Для своего файла попробуйте MP4 с кодеком H.264.');
    else if (manual) setPlaybackStatus('Браузер не запустил видео. Попробуйте нажать «Воспроизвести видео» ещё раз.');
    updatePlayback();
  });
}
function makeVideo(label, poster) {
  const v = document.createElement('video');
  v.className = 'own-art'; v.muted = true; v.defaultMuted = true; v.loop = true; v.playsInline = true; v.preload = 'metadata';
  if (poster) v.poster = poster;
  v.setAttribute('aria-label', label);
  trackUserPause(v);
  for (const ev of ['playing', 'pause', 'ended']) v.addEventListener(ev, updatePlayback);
  v.addEventListener('error', () => { if (activeVideo() === v) { setPlaybackStatus('Видео не удалось открыть. Для своего файла попробуйте MP4 с кодеком H.264.'); updatePlayback(); } });
  return v;
}
playButton.addEventListener('click', () => { const v = activeVideo(); if (!v) return; v.paused ? playVideo(v, true) : v.pause(); });
// ролик на экране примерки играет, пока экран виден; ручную паузу прокрутка не снимает
new IntersectionObserver(([e]) => {
  stageVisible = e.isIntersecting;
  const v = activeVideo(); if (!v) return;
  if (stageVisible) { if (v.paused && !off && !userPaused.has(v)) playVideo(v); } else autoPause(v);
}, { threshold: .3 }).observe($('.city-frame'));
function setUploadStatus(msg, error = false) { uploadStatus.textContent = msg; uploadStatus.hidden = !msg; uploadStatus.classList.toggle('is-error', error); }
function positionArtwork() {
  const media = own?.media ?? catalogVideo;
  if (!media) { updatePlayback(); return; }
  const target = streetStage.hidden ? closeStage : screenLayer;
  const v = activeVideo();
  if (v) v.controls = streetStage.hidden;
  if (media.parentElement !== target) { const was = v && !v.paused; target.replaceChildren(media); if (was && v.paused) playVideo(v); }
  updatePlayback();
}
function clearMedia(m) { if (!m) return; if (m instanceof HTMLVideoElement) { m.pause(); m.removeAttribute('src'); m.load(); } m.remove(); }
function releaseOwn() { if (!own) return; const { media, url } = own; own = null; clearMedia(media); URL.revokeObjectURL(url); }
function releaseCatalog() { const v = catalogVideo; catalogVideo = null; clearMedia(v); }
function showOriginal(selected) {
  pendingUpload++; releaseOwn(); fileInput.value = '';
  resetButton.hidden = true; referenceButton.hidden = false;
  setUploadStatus(''); setPlaybackStatus('');
  setWork(selected);
}
resetButton.addEventListener('click', () => { showOriginal(work); byId('work-list').querySelector('[aria-checked=true]')?.focus(); });
fileInput.addEventListener('change', () => {
  const file = fileInput.files[0];
  if (!file) return;
  fileInput.value = '';
  openOwn(file);
});
async function openOwn(file) {
  const isVideo = /\.mp4$/i.test(file.name);
  if (!isVideo && !/\.(?:jpe?g|png|webp)$/i.test(file.name)) { setUploadStatus('Этот формат не подходит. Выберите JPG, PNG, WebP или MP4.', true); return; }
  const token = ++pendingUpload;
  setUploadStatus('Открываю макет…');
  const url = URL.createObjectURL(file);
  const media = isVideo ? makeVideo('Ваш макет') : new Image();
  media.className = 'own-art';
  if (!isVideo) media.alt = 'Ваш макет';
  const ready = await new Promise(resolve => {
    media.addEventListener(isVideo ? 'loadedmetadata' : 'load', () => resolve(true), { once: true });
    media.addEventListener('error', () => resolve(false), { once: true });
    media.src = url;
  });
  if (!ready || token !== pendingUpload) {
    clearMedia(media); URL.revokeObjectURL(url);
    if (token === pendingUpload) setUploadStatus('Браузер не смог открыть этот файл. Попробуйте другой макет.', true);
    return;
  }
  releaseOwn(); releaseCatalog();
  own = { url, media };
  screenLayer.replaceChildren(); closeStage.replaceChildren();
  resetButton.hidden = false; referenceButton.hidden = true;
  syncWorkList();
  byId('work-title').textContent = 'Ваш макет';
  byId('work-description').textContent = file.name;
  setUploadStatus(''); setPlaybackStatus('');
  positionLayer(); positionArtwork();
  if (isVideo && stageVisible && !off) playVideo(media);
}
// Четыре угла макета совпадают с углами экрана на фото (по часовой стрелке).
function projectLayer(layer, stage, target) {
  const { width, height } = stage.getBoundingClientRect();
  if (!width || !height) return null;
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = target.corners;
  const dx = x0 + x2 - x1 - x3, dy = y0 + y2 - y1 - y3;
  const det = (x1 - x2) * (y3 - y2) - (x3 - x2) * (y1 - y2);
  const g = (dx * (y3 - y2) - (x3 - x2) * dy) / det, h = ((x1 - x2) * dy - dx * (y1 - y2)) / det;
  const sx = width / target.width, sy = height / target.height;
  layer.style.transform = 'matrix3d(' + [
    (x1 * (1 + g) - x0) * sx / width, (y1 * (1 + g) - y0) * sy / width, 0, g / width,
    (x3 * (1 + h) - x0) * sx / height, (y3 * (1 + h) - y0) * sy / height, 0, h / height,
    0, 0, 1, 0, x0 * sx, y0 * sy, 0, 1].join(',') + ')';
  return { width, height };
}
function positionLayer() {
  const size = projectLayer(screenLayer, streetStage, scene);
  if (!size) return;
  screenLayer.style.setProperty('--own-x', size.width / 880);
  screenLayer.style.setProperty('--own-y', size.height / 640);
}
function artwork(target, alt) {
  const ex = target.firstElementChild;
  if (ex instanceof HTMLImageElement) { ex.src = work.src; ex.alt = alt; return; }
  const img = new Image(); img.src = work.src; img.alt = alt; target.replaceChildren(img);
}
function setScene(sel) {
  scene = sel;
  streetStage.style.aspectRatio = scene.width + ' / ' + scene.height;
  streetImage.width = scene.width; streetImage.height = scene.height;
  streetImage.src = scene.photo;
  streetImage.alt = 'Фото LED-экрана · ' + scene.label;
  byId('stage-where').textContent = scene.label + (scene.note ? ' · ' + scene.note : '');
  streetStage.classList.remove('is-entering');
  requestAnimationFrame(() => streetStage.classList.add('is-entering'));
  $$('#place-list .place').forEach(b => b.setAttribute('aria-checked', String(b.dataset.id === scene.id)));
  roving(byId('place-list'));
  positionLayer();
}
function syncReference() {
  const sel = chosen.get(work.id)?.has(WHOLE) ?? false;
  referenceButton.textContent = sel ? '✓ В заявке' : '♡ В заявку';
  referenceButton.setAttribute('aria-pressed', String(sel));
}
function syncWorkList() {
  $$('#work-list .thumb[data-id]').forEach(b => b.setAttribute('aria-checked', String(!own && b.dataset.id === work.id)));
  byId('own-pick').setAttribute('aria-checked', String(!!own));
  roving(byId('work-list'));
}
function setWork(sel) {
  releaseCatalog();
  work = sel;
  if (work.video) {
    screenLayer.replaceChildren(); closeStage.replaceChildren();
    catalogVideo = makeVideo(work.title, work.poster);
    catalogVideo.src = work.src;
    positionArtwork();
    if (stageVisible && !off) playVideo(catalogVideo);
  } else {
    artwork(screenLayer, ''); artwork(closeStage, 'Рекламный макет ' + work.title); updatePlayback();
  }
  byId('work-title').textContent = work.title;
  byId('work-description').textContent = work.why;
  syncWorkList(); syncReference();
}
// Группа radio: одна остановка Tab, стрелки переключают.
function roving(group) {
  const items = $$('[role=radio]', group);
  const cur = items.find(i => i.getAttribute('aria-checked') === 'true') ?? items[0];
  items.forEach(i => { i.tabIndex = i === cur ? 0 : -1; });
}
for (const group of [byId('work-list'), byId('place-list')]) {
  group.addEventListener('keydown', e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const items = $$('[role=radio]', group);
    const next = items[(items.indexOf(document.activeElement) + step + items.length) % items.length];
    items.forEach(i => { i.tabIndex = i === next ? 0 : -1; });
    next.focus();
    if (next.id !== 'own-pick') next.click();
  });
}
function revealStage() {
  const f = $('.city-frame').getBoundingClientRect();
  if (f.top < 64 || f.bottom > innerHeight) scrollToEl($('.city-frame'));
}
for (const entry of works) {
  const b = el('button', 'thumb'); b.type = 'button'; b.dataset.id = entry.id; b.setAttribute('role', 'radio');
  const img = el('img'); img.src = preview(entry); img.alt = ''; img.loading = 'lazy';
  b.append(img, el('span', '', (entry.video ? '▶ ' : '') + entry.title));
  b.setAttribute('aria-label', entry.title + (entry.video ? ', видео' : '')); b.title = entry.title;
  b.addEventListener('click', () => { showOriginal(entry); revealStage(); });
  byId('work-list').append(b);
}
{
  const add = el('button', 'thumb thumb--add'); add.type = 'button'; add.id = 'own-pick'; add.setAttribute('role', 'radio');
  add.setAttribute('aria-label', 'Загрузить свой макет: JPG, PNG, WebP или MP4');
  add.innerHTML = '<i class="thumb__icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 16V4m0 0-5 5m5-5 5 5M4 15v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/></svg></i><span><b>Загрузить свой макет</b><small>Нажмите или перетащите файл · JPG, PNG, WebP, MP4</small></span>';
  add.addEventListener('click', () => fileInput.click());
  // Перетаскивание файла на плитку.
  add.addEventListener('dragover', e => { e.preventDefault(); add.classList.add('is-drag'); });
  add.addEventListener('dragleave', () => add.classList.remove('is-drag'));
  add.addEventListener('drop', e => { e.preventDefault(); add.classList.remove('is-drag'); const f = e.dataTransfer?.files?.[0]; if (f) { openOwn(f); revealStage(); } });
  byId('work-list').append(add);
}
for (const entry of scenes) {
  const b = el('button', 'place'); b.type = 'button'; b.dataset.id = entry.id; b.setAttribute('role', 'radio');
  const img = el('img'); img.src = entry.photo; img.alt = ''; img.loading = 'lazy';
  const name = el('span', '', entry.label);
  if (entry.note) name.append(el('small', '', entry.note));
  b.append(img, name);
  b.addEventListener('click', () => { setScene(entry); revealStage(); });
  byId('place-list').append(b);
}
for (const b of viewButtons) b.addEventListener('click', () => {
  const street = b.dataset.view === 'street';
  streetStage.hidden = !street; closeStage.hidden = street;
  for (const v of viewButtons) v.setAttribute('aria-pressed', String(b === v));
  if (street) positionLayer();
  positionArtwork();
});
referenceButton.addEventListener('click', () => toggle(work, WHOLE));
new ResizeObserver(positionLayer).observe(streetStage);
setScene(scene);
setWork(work);

/* ================= 06 заявка ================= */
const errorSummary = byId('error-summary');
const required = { goal: 'Выберите, что рекламируем.', message: 'Напишите одну фразу, которую должен запомнить зритель.', company: 'Укажите компанию.', language: 'Выберите языковые версии.', person: 'Укажите, как к вам обращаться.', contact: 'Оставьте телефон или email для связи.', consent: 'Подтвердите согласие на обработку персональных данных.' };
const fieldTitles = { goal:'Что рекламируем', message:'Что зритель должен запомнить', company:'Компания', language:'Языковые версии', person:'Ваше имя', contact:'Телефон или email', refs:'Ссылка на референсы', files:'Ссылка на исходники', consent:'Согласие на обработку данных' };
function normalizeUrl(input) { const v = input.value.trim(); if (v && !/^[a-z]+:\/\//i.test(v) && /\.[a-z]{2,}/i.test(v)) input.value = 'https://' + v; }
function fieldError(name) {
  const c = form.elements[name], v = c.type === 'checkbox' ? (c.checked ? 'on' : '') : (c.value ?? '').trim();
  if (required[name] && !v) return required[name];
  if (name === 'contact' && v && !/(\d[\s\-()]*){6,}|\S+@\S+\.\S+/.test(v)) return 'Похоже на опечатку: нужен телефон (от 6 цифр) или email.';
  if ((name === 'refs' || name === 'files') && v && !c.checkValidity()) return 'Вставьте ссылку целиком, например https://drive.google.com/…';
  return '';
}
function showError(name, msg) {
  form.querySelector(`[data-field="${name}"]`).classList.toggle('is-invalid', !!msg);
  byId(name + '-error').textContent = msg;
  const c = form.elements[name];
  (c instanceof RadioNodeList ? [...c] : [c]).forEach(i => i.setAttribute('aria-invalid', String(!!msg)));
}
let attempted = false;
function validate() {
  normalizeUrl(form.elements.refs); normalizeUrl(form.elements.files);
  const errors = [];
  for (const name of [...Object.keys(required), 'refs', 'files']) { const m = fieldError(name); showError(name, m); if (m) errors.push(name); }
  if (errors.some(n => n === 'refs' || n === 'files')) form.querySelector('details.more').open = true;
  errorSummary.hidden = !errors.length;
  errorSummary.replaceChildren();
  if (errors.length) {
    errorSummary.append(el('b', '', errors.length === 1 ? 'Осталось заполнить одно поле:' : `Осталось заполнить полей: ${errors.length}`));
    errors.forEach((name, i) => {
      const a = el('a', '', fieldTitles[name]); a.href = '#';
      a.addEventListener('click', e => { e.preventDefault(); focusField(name); });
      errorSummary.append(a, document.createTextNode(i < errors.length - 1 ? ' · ' : ''));
    });
  }
  return errors;
}
function focusField(name) {
  const c = form.elements[name], t = c instanceof RadioNodeList ? c[0] : c;
  t.focus({ preventScroll: true });
  scrollToEl(t.closest('[data-field]'));
}
form.addEventListener('input', e => {
  byId('hint').textContent = hints[form.elements.goal.value] ?? 'Одна фраза, которую зритель может повторить после просмотра.';
  syncFormat();
  const name = e.target.name;
  if (attempted && (required[name] || name === 'refs' || name === 'files')) { showError(name, fieldError(name)); if (!form.querySelector('.is-invalid')) errorSummary.hidden = true; }
});
form.addEventListener('change', syncFormat);
function briefData() {
  const data = new FormData(form), now = new Date();
  const format = formatPrices[data.get('format')];
  const order = ['goal', 'message', 'company', 'brand', 'person', 'contact', 'screen', 'language', 'date', 'refs', 'files', 'ru', 'kk', 'idea', 'avoid'];
  const fields = order.flatMap(key => { const v = data.get(key)?.trim(); return v ? [[labels[key], key === 'date' ? v.split('-').reverse().join('.') : v]] : []; });
  const refs = cards.flatMap(c => { const p = chosen.get(c.id); return p?.size ? [{ title: c.title, kind: kindLabel(c.kind), parts: [...p], src: preview(c), slide: c.slide }] : []; });
  return {
    number: `CC-${String(now.getFullYear()).slice(2)}${pad2(now.getMonth() + 1)}${pad2(now.getDate())}-${pad2(now.getHours())}${pad2(now.getMinutes())}`,
    date: `${pad2(now.getDate())}.${pad2(now.getMonth() + 1)}.${now.getFullYear()}`,
    format: { name: format ? format[0] : 'Помогите выбрать формат', price: format ? format[1] : '' }, fields, refs,
  };
}
function briefText(b) {
  const lines = [`Бриф на LED-ролик ${b.number}`, `Формат: ${b.format.name}${b.format.price ? ' · ' + b.format.price : ''}`];
  b.fields.forEach(([l, v]) => lines.push(`${l}: ${v}`));
  if (b.refs.length) { lines.push('', 'Референсы из галереи'); b.refs.forEach(r => lines.push(`${r.title}${r.slide ? ' (слайд ' + r.slide + ')' : ''} — ${r.parts.join(', ')}`)); }
  return lines.join('\n');
}
const done = byId('done'), status = byId('status');
let pdf = null;
form.addEventListener('submit', async e => {
  e.preventDefault();
  attempted = true;
  form.querySelectorAll('input:not([type=radio]):not([type=checkbox]):not([type=date]),textarea').forEach(i => { i.value = i.value.trim(); });
  const errors = validate();
  if (errors.length) { errorSummary.focus({ preventScroll: true }); scrollToEl(errorSummary); return; }
  const submit = form.querySelector('[type=submit]');
  submit.disabled = true; submit.textContent = 'Собираю PDF…';
  const brief = briefData(), text = briefText(brief);
  byId('result').value = text;
  try {
    const built = await window.CCPDF.build(brief);
    pdf = { blob: built.blob, name: `Creative-City-brief-${brief.number}.pdf` };
    byId('pdf-preview').src = built.preview;
    status.textContent = built.pages > 1 ? `PDF готов: ${built.pages} стр.` : '';
  } catch (err) {
    pdf = null;
    status.textContent = 'PDF не собрался в этом браузере. Скопируйте текст заявки ниже и отправьте его в WhatsApp.';
  }
  byId('pdf-download').hidden = !pdf;
  const intro = `Здравствуйте! Заявка на LED-ролик ${brief.number}.\n${brief.format.name}${brief.format.price ? ' · ' + brief.format.price : ''}\nКомпания: ${form.elements.company.value}\nКонтакт: ${form.elements.person.value}, ${form.elements.contact.value}\n\nPDF-бриф прикрепляю к сообщению.`;
  byId('wa-send').href = WHATSAPP + '?text=' + encodeURIComponent(pdf ? intro : text);
  const file = pdf && new File([pdf.blob], pdf.name, { type: 'application/pdf' });
  const shareable = !!(file && navigator.canShare?.({ files: [file] }));
  const share = byId('pdf-share');
  share.hidden = !shareable;
  share.className = shareable ? 'btn btn--neon btn--wide' : 'btn btn--sm';
  share.textContent = shareable ? 'Отправить PDF в WhatsApp или другой чат' : 'Поделиться PDF';
  submit.disabled = false; submit.textContent = 'Сформировать заявку в PDF';
  lenis?.stop();
  done.showModal();
});
byId('pdf-download').addEventListener('click', () => {
  if (!pdf) return;
  const url = URL.createObjectURL(pdf.blob), a = document.createElement('a');
  a.href = url; a.download = pdf.name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  status.textContent = 'PDF скачан. Теперь отправьте его менеджеру в WhatsApp.';
});
byId('pdf-share').addEventListener('click', async () => {
  try { await navigator.share({ files: [new File([pdf.blob], pdf.name, { type: 'application/pdf' })], title: 'Бриф Creative City' }); }
  catch (err) { if (err.name !== 'AbortError') status.textContent = 'Не удалось поделиться файлом. Скачайте PDF и отправьте его вручную.'; }
});
byId('copy').addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(byId('result').value); status.textContent = 'Текст заявки скопирован.'; }
  catch { byId('result').select(); status.textContent = 'Текст выделен — скопируйте его вручную.'; }
});
byId('done-close').addEventListener('click', () => done.close());
done.addEventListener('click', e => { if (e.target === done) done.close(); });
done.addEventListener('close', () => { lenis?.start(); form.querySelector('[type=submit]').focus({ preventScroll: true }); });

/* ================= сцены прокрутки (как в бренд-платформе) ================= */
const SECTIONS = $$('main > .s');
const COVERED = { formats: [0, 1], works: [0, 1] };
function setWhere(sec) { if (!sec.dataset.n) return; byId('whereN').textContent = sec.dataset.n; byId('whereT').textContent = sec.dataset.label; }
function updateScene() {
  const mid = innerHeight * .5;
  let s = 0, paused = false;
  SECTIONS.forEach((sec, i) => {
    const r = sec.getBoundingClientRect();
    if (r.top <= mid && r.bottom > mid) s = i + clamp01((mid - r.top) / r.height);
    if (COVERED[sec.id] && r.top <= 0 && r.bottom >= innerHeight) paused = true;
  });
  BG.s = s; BG.y = (window.scrollY || 0) / innerHeight; BG.paused = paused; BG.active = performance.now();
  if (!motion) setWhere(SECTIONS[Math.min(SECTIONS.length - 1, Math.floor(s))]);
}
function scenesMotion() {
  gsap.registerPlugin(ScrollTrigger);
  lenis = window.Lenis ? new Lenis({ lerp: .085, autoRaf: false }) : null;
  if (lenis) { lenis.on('scroll', ScrollTrigger.update); gsap.ticker.add(t => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0); }
  ScrollTrigger.create({ start: 0, end: 'max', onUpdate: s => { gsap.set('#bar', { scaleX: s.progress }); updateScene(); } });
  SECTIONS.forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 50%', end: 'bottom 50%', onToggle: s => { if (s.isActive) setWhere(sec); } }));
  $$('[data-theme="light"]').forEach(sec => ScrollTrigger.create({ trigger: sec, start: 'top 60px', end: 'bottom 60px', onToggle: s => $('.top').classList.toggle('on-light', s.isActive) }));
  // 01 обложка
  gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom bottom', scrub: 1 } })
    .to('.hero .kicker, .hero__aside', { y: -40, opacity: 0, duration: .3, ease: 'power1.in' }, .15)
    .to('.hero__line:nth-child(1) > span', { xPercent: -38, filter: 'blur(14px)', opacity: 0, duration: .85, ease: 'power2.in' }, .15)
    .to('.hero__line:nth-child(2) > span', { xPercent: 28, filter: 'blur(14px)', opacity: 0, duration: .85, ease: 'power2.in' }, .2)
    .to('.hero__line:nth-child(3) > span', { xPercent: -22, filter: 'blur(14px)', opacity: 0, duration: .85, ease: 'power2.in' }, .25);
  // заголовки: слова выезжают из-под маски; вводные абзацы проявляются по словам (как миссия в бренд-платформе)
  if (window.SplitText) {
    gsap.registerPlugin(SplitText);
    $$('main .h2').forEach(h => {
      const { words } = SplitText.create(h, { type: 'words', mask: 'words' });
      gsap.from(words, { yPercent: 115, duration: 1.1, stagger: .06, ease: 'expo.out', scrollTrigger: { trigger: h, start: 'top 88%' } });
    });
    $$('.anti__lead, .anchors__lead, .lab__lead').forEach(p => {
      const { words } = SplitText.create(p, { type: 'words' });
      gsap.fromTo(words, { opacity: .14 }, { opacity: 1, stagger: .05, ease: 'none', scrollTrigger: { trigger: p, start: 'top 88%', end: 'top 50%', scrub: true } });
    });
  }
  // 02 формат
  gsap.from('.formats .char__head', { y: 90, opacity: 0, scrollTrigger: { trigger: '.formats', start: 'top 85%', end: 'top 30%', scrub: 1 } });
  gsap.from('.fcard', { y: 80, opacity: 0, stagger: .1, scrollTrigger: { trigger: '.fmt', start: 'top 95%', end: 'top 55%', scrub: 1 } });
  gsap.fromTo('.fcard__media', { clipPath: 'inset(14% 10% 0% 10% round 28px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.fmt', start: 'top 90%', end: 'top 35%', scrub: 1 } });
  gsap.from('.rules li', { y: 30, opacity: 0, stagger: .08, ease: 'none', scrollTrigger: { trigger: '.rules', start: 'top 95%', end: 'top 65%', scrub: 1 } });
  // 03 работы
  gsap.fromTo('.works', { clipPath: 'inset(16% 12% 16% 12% round 48px)' }, { clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none', scrollTrigger: { trigger: '.works', start: 'top bottom', end: 'top top', scrub: true } });
  horiz = gsap.to(track, { x: () => -(track.scrollWidth - innerWidth + innerWidth * .06), ease: 'none', scrollTrigger: { trigger: '.works', start: 'top top', end: 'bottom bottom', scrub: 1, invalidateOnRefresh: true } });
  // примерка и заявка
  for (const sel of ['.tryon', '.brief']) {
    gsap.from(`${sel} .lab__head`, { y: 70, opacity: 0, scrollTrigger: { trigger: sel, start: 'top 85%', end: 'top 35%', scrub: 1 } });
    gsap.from(`${sel} .glass`, { y: 60, opacity: 0, stagger: .06, ease: 'power3.out', scrollTrigger: { trigger: sel, start: 'top 70%', end: 'top 20%', scrub: 1 } });
  }
  gsap.from('#work-list .thumb, #place-list .place', { y: 24, opacity: 0, stagger: .025, ease: 'power2.out', scrollTrigger: { trigger: '.try', start: 'top 80%', end: 'top 30%', scrub: 1 } });
  gsap.from('.bf__form > .group, .bf__form > .field, .bf__form > .fields, .bf__form > .more', { y: 34, opacity: 0, stagger: .05, ease: 'power2.out', scrollTrigger: { trigger: '.bf__form', start: 'top 85%', end: 'top 15%', scrub: 1 } });
  // финал
  gsap.timeline({ scrollTrigger: { trigger: '.final__track', start: 'top bottom', end: 'bottom bottom', scrub: 1 } })
    .fromTo('.fw--1', { xPercent: -30, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power3.out', duration: .35 }, 0)
    .fromTo('.fw--2', { xPercent: 30, opacity: 0 }, { xPercent: 0, opacity: 1, ease: 'power3.out', duration: .35 }, .05)
    .fromTo('#slabFloat', { yPercent: 130, rotation: -7, scale: .86 }, { yPercent: 0, rotation: 0, scale: 1, ease: 'power2.out', duration: 1 }, 0);
}
$$('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = document.querySelector(a.getAttribute('href'));
  if (!t) return;
  e.preventDefault();
  scrollToEl(t);
  if (t.id === 'brief' || t.id === 'tryon') t.querySelector('h2')?.setAttribute('tabindex', '-1');
}));

/* ================= заставка, курсор, блики стекла, кнопка анимации ================= */
function runLoader(doneCb) {
  const L = byId('loader');
  let seen = false; try { seen = sessionStorage.getItem('cc-led-seen') === '1'; sessionStorage.setItem('cc-led-seen', '1'); } catch (e) {}
  if (!motion || seen) { L.style.display = 'none'; doneCb(); return; }
  document.documentElement.classList.add('loading');
  const n = byId('loaderN'), bar = byId('loaderBar'), o = { v: 0 };
  gsap.to(o, { v: 100, duration: .9, ease: 'power2.inOut', onUpdate: () => { n.textContent = String(Math.round(o.v)).padStart(3, '0'); bar.style.transform = `scaleX(${o.v / 100})`; },
    onComplete: () => { gsap.to(L, { clipPath: 'inset(0 0 100% 0)', duration: .85, ease: 'expo.inOut', onComplete: () => { L.style.display = 'none'; document.documentElement.classList.remove('loading'); } }); setTimeout(doneCb, 250); } });
}
function heroIntro() {
  if (!motion) return;
  gsap.from('.hero__line > span', { yPercent: 110, duration: 1.5, stagger: .12, ease: 'expo.out' });
  gsap.from('.hero .kicker, .hero__aside', { y: 24, opacity: 0, duration: 1.2, delay: .6, stagger: .1, ease: 'power3.out' });
}
function initPointer() {
  addEventListener('pointermove', e => {
    BG.mx = e.clientX / innerWidth; BG.my = 1 - e.clientY / innerHeight; BG.active = performance.now();
    if (BG.redraw && BG.still) BG.redraw();
    const g = e.target.closest && e.target.closest('.glass');
    if (g) { const r = g.getBoundingClientRect(); g.style.setProperty('--gx', ((e.clientX - r.left) / r.width * 100) + '%'); g.style.setProperty('--gy', ((e.clientY - r.top) / r.height * 100) + '%'); }
    const slab = motion && byId('slab');
    if (slab) { const r = slab.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) { const dx = (e.clientX - (r.left + r.width / 2)) / innerWidth, dy = (e.clientY - (r.top + r.height / 2)) / innerHeight; slab.style.transform = `perspective(1200px) rotateY(${(dx * 14).toFixed(2)}deg) rotateX(${(-dy * 14).toFixed(2)}deg)`; } }
  }, { passive: true });
  if (!fine || !motion) return;
  document.documentElement.classList.add('has-cursor');
  const cur = $('.cursor'), dot = $('.cursor__dot'), ring = $('.cursor__ring');
  let x = innerWidth / 2, y = innerHeight / 2, rx = x, ry = y;
  addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; }, { passive: true });
  gsap.ticker.add(() => { rx += (x - rx) * .16; ry += (y - ry) * .16; dot.style.transform = `translate(${x - 3}px,${y - 3}px)`; const s = ring.offsetWidth / 2; ring.style.transform = `translate(${rx - s}px,${ry - s}px)`; });
  document.addEventListener('pointerover', e => cur.classList.toggle('is-hover', !!e.target.closest('a,button,label,.thumb')));
}
function initMotionToggle() {
  const b = byId('motionToggle');
  b.textContent = off ? 'Включить анимацию' : 'Отключить анимацию';
  b.setAttribute('aria-pressed', String(off));
  b.setAttribute('aria-label', b.textContent);
  b.addEventListener('click', () => { try { off ? localStorage.removeItem('cc-motion') : localStorage.setItem('cc-motion', 'off'); } catch (e) {} location.reload(); });
}

/* ================= город: узкая лента, экраны сменяют друг друга сами ================= */
function initFrame() {
  const imgs = $$('#frameWin img'), cap = byId('frameCap'), num = $('#frameCount b');
  if (!imgs.length) return;
  let i = 0, timer = 0;
  const show = n => {
    imgs[i].classList.remove('is-on'); i = n; imgs[i].classList.add('is-on');
    cap.textContent = imgs[i].dataset.cap; if (num) num.textContent = pad2(i + 1);
  };
  imgs[0].classList.add('is-on');
  if (!motion) return;
  imgs.forEach(im => { im.loading = 'eager'; });
  new IntersectionObserver(([e]) => {
    clearInterval(timer);
    if (e.isIntersecting) timer = setInterval(() => show((i + 1) % imgs.length), 3200);
  }, { threshold: .2 }).observe(byId('frame'));
}
/* бегущие строки: одна половина копируется, строка едет по кругу без шва (анимация в CSS) */
function initBand() {
  $$('.band .vrow').forEach(row => {
    const half = el('div', 'vrow__half');
    half.append(...row.childNodes);
    row.append(half, half.cloneNode(true));
  });
}

/* ================= старт ================= */
initMotionToggle();
initBand();
initFrame();
renderFilters();
// «Пропустить примеры»: сразу к заявке, без прокрутки через все панели
byId('worksSkip').addEventListener('click', () => {
  const brief = byId('brief');
  lenis ? lenis.scrollTo(brief, { immediate: true }) : brief.scrollIntoView();
  const h = brief.querySelector('h2'); h.setAttribute('tabindex', '-1'); h.focus({ preventScroll: true });
});
if (motion) scenesMotion();
renderPanels();
refreshSelection();
syncFormat();
if (motion) { ScrollTrigger.refresh(); runLoader(heroIntro); }
else {
  runLoader(() => {});
  addEventListener('scroll', updateScene, { passive: true });
  $$('[data-theme="light"]').forEach(sec => new IntersectionObserver(([en]) => $('.top').classList.toggle('on-light', en.isIntersecting), { rootMargin: '-60px 0px -90% 0px' }).observe(sec));
}
updateScene();
initPointer();
window.__lenis = lenis;
})();
