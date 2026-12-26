/* English Path — английский каждый день. Прогресс хранится на устройстве (localStorage + IndexedDB); отправка взрослому — только если её включили кодом. */
(function () {
'use strict';
const LV = window.RU_LV || {}; const META = window.EP_META;
const KEY = 'ep-v1';
if (!Array.prototype.flatMap) Object.defineProperty(Array.prototype,'flatMap',{value:function(f){return this.reduce((a,x,i)=>a.concat(f(x,i,this)),[]);}}); const DAY = 864e5;
const app = document.getElementById('app');
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ymd = (t = Date.now()) => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return ymd(new Date(y, m - 1, d + n).getTime()); };
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const toast = m => { const d = document.createElement('div'); d.className = 'toast'; d.textContent = m; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); };
const wc = s => (String(s || '').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g) || []).length;
const CYR = /[А-Яа-яЁё]/;
const plural = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return n + ' ' + (m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c); };

// ---------- нормализация ответов ----------
// Одинаковыми считаются: регистр, запятые и знак в конце, пробелы, вид апострофа, цифры/слова, краткие формы, брит./амер. написание
const GB = { colour: 'color', colours: 'colors', favourite: 'favorite', favourites: 'favorites', neighbour: 'neighbor', neighbours: 'neighbors', grey: 'gray', mum: 'mom', centre: 'center', theatre: 'theater', theatres: 'theaters', metre: 'meter', metres: 'meters', kilometre: 'kilometer', kilometres: 'kilometers', programme: 'program', programmes: 'programs', harbour: 'harbor', rumour: 'rumor', rumours: 'rumors', behaviour: 'behavior', practise: 'practice', practised: 'practiced', practising: 'practicing', travelled: 'traveled', travelling: 'traveling', traveller: 'traveler', travellers: 'travelers', organise: 'organize', organised: 'organized', organising: 'organizing', organisation: 'organization', realise: 'realize', realised: 'realized', recognise: 'recognize', recognised: 'recognized', apologise: 'apologize', apologised: 'apologized', analyse: 'analyze', analysed: 'analyzed', cancelled: 'canceled', learnt: 'learned', ok: 'okay', autumn: 'fall', pyjamas: 'pajamas', tidying: 'tidying' };
const NUM = (() => { const o = {}; 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ').forEach((w, i) => { o[w] = i; }); 'thirty forty fifty sixty seventy eighty ninety'.split(' ').forEach((w, i) => { o[w] = 30 + i * 10; }); return o; })();
const PRO = /^(he|she|it|that|there|here|what|who|where|when|how|why|this|everyone|everything|someone|nobody)$/;
function base(s) {
  s = String(s || '').toLowerCase().replace(/[’‘`´ʼ]/g, "'").replace(/[“”"«»]/g, '').replace(/[–—-]/g, ' ').replace(/[.,!?;:…()]/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(/\bcan't\b|\bcan not\b/g, 'cannot').replace(/\bwon't\b/g, 'will not').replace(/\blet's\b/g, 'let us').replace(/n't\b/g, ' not').replace(/'m\b/g, ' am').replace(/'re\b/g, ' are').replace(/'ll\b/g, ' will').replace(/'ve\b/g, ' have').replace(/\bo'clock\b/g, "o'clock");
  const w = s.split(' ').map(x => (Object.prototype.hasOwnProperty.call(GB, x) ? GB[x] : x)); const out = [];
  for (let i = 0; i < w.length; i++) { const n = Object.prototype.hasOwnProperty.call(NUM,w[i]) ? NUM[w[i]] : null; if (n >= 20 && n % 10 === 0 && NUM[w[i + 1]] > 0 && NUM[w[i + 1]] < 10) { out.push(String(n + NUM[w[i + 1]])); i++; } else out.push(n != null ? String(n) : w[i]); }
  return out.join(' ').replace(/\b(?:1|a) hundred\b/g, '100');
}
// все прочтения фразы: he's = he is / he has, I'd = I would / I had; у ответа ребёнка раскрываем и «Mom's» = Mom is
function forms(s, mine) {
  let L = [[]];
  base(s).split(' ').forEach(t => {
    const m = t.match(/^(.+)'(s|d)$/); let v = [t];
    if (m && m[2] === 'd') v = [m[1] + ' would', m[1] + ' had'];
    else if (m && m[2] === 's' && (PRO.test(m[1]) || mine)) v = PRO.test(m[1]) ? [m[1] + ' is', m[1] + ' has'] : [t, m[1] + ' is', m[1] + ' has'];
    if (L.length * v.length > 64) v = v.slice(0, 1);
    L = L.flatMap(a => v.map(x => a.concat(x)));
  });
  return L.map(a => a.join(' '));
}
const same = (a, b) => { const A = forms(a, true), B = new Set(forms(b, false)); return A.some(x => B.has(x)); };
const norm = base;
const sentences = t => (String(t || '').replace(/\b(a|p)\.m\./gi, '$1m').replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1').match(/[^.!?\n]+[.!?]*["'”’)]*/g) || []).map(x => x.trim()).filter(Boolean);

// ---------- состояние ----------
let S; try { S = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { S = null; }
S = S || { profiles: [], cur: null, pin: null };
try { if (navigator.storage && navigator.storage.persist && S.profiles.length) navigator.storage.persist().catch(() => {}); } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('⚠️ Не удалось сохранить: мало места на устройстве'); } SYNC.soon(); };
const P = () => S.profiles.find(p => p.id === S.cur);
// Старые номера недель меняются только один раз. Не переносим старые записи голоса на новые темы.
function migrate(state) {
  if(state.curriculum===2) return;
  function remap(k){return k.replace(/^([1-5])-([1-4])(?=-|$)/,(_,l,w)=>{const idx=LV[l].weeks.findIndex(W=>W.source===w);return l+'-'+(idx<0?+w:idx+1);});}
  for(const p of state.profiles){
    const move=obj=>{const result={};for(const k of Object.keys(obj))result[remap(k)]=obj[k];return result;};
    p.done=move(p.done);p.tests=move(p.tests);p.writing.forEach(w=>{if(w.id)w.id=remap(w.id);});
    p.pos.w=+remap(`${p.pos.lv}-${p.pos.w}`).split('-')[1];
    if(p.adapt && p.adapt.lv)p.adapt.w=+remap(`${p.adapt.lv}-${p.adapt.w}`).split('-')[1];
    p.legacyAudio=true;
  }
  state.curriculum=2;
}


// ---------- голос ----------
let voices = []; const loadV = () => { voices = (window.speechSynthesis && speechSynthesis.getVoices()) || []; };
if ('speechSynthesis' in window) { loadV(); speechSynthesis.onvoiceschanged = loadV; }
function pickVoice(sp) {
  const en = voices.filter(v => /^en(-|_)/i.test(v.lang));
  const fem = /Samantha|Karen|Victoria|Zira|Moira|Tessa|Serena|Ava|Allison|Susan|female|Google US English/i, mal = /Daniel|Alex|Fred|David|Mark|Tom|Oliver|male|Google UK English Male/i;
  if (sp === 'B') return en.find(v => mal.test(v.name) && !/female/i.test(v.name)) || en.find(v => /en-GB/i.test(v.lang)) || en[0];
  return en.find(v => fem.test(v.name)) || en.find(v => /en-US/i.test(v.lang)) || en[0];
}
const SPLIT = t => String(t || '').replace(/\n+/g, ' ').match(/[^.!?]+[.!?]*["'”’)]*\s*/g) || [String(t || '')];
let sayTok = 0, uttKeep = null, warnedVoice = false;
function stopSay() { sayTok++; try { if ('speechSynthesis' in window && (speechSynthesis.speaking || speechSynthesis.pending)) speechSynthesis.cancel(); } catch (e) {} }
const defRate = () => { const p = P(); if (!p) return 0.9; return p.age <= 8 ? 0.8 : [0.8, 0.8, 0.85, 0.9, 0.95, 0.95][p.pos.lv]; };
// Одиночную заглавную букву голоса Apple читают как «capital I», поэтому отдаём её строчной с точкой: «i.»
const spoken = t => { const s = String(t).replace(/~|…|_{2,}/g, ' ').trim(), m = s.match(/^[^A-Za-zА-Яа-яЁё0-9]*([A-Z])[^A-Za-zА-Яа-яЁё0-9]*$/); return m ? m[1].toLowerCase() + '.' : s; };
// Одно предложение. Если голос не начал говорить за 1,8 с (так бывает на iPhone/iPad) — сброс и вторая попытка
function utter(text, sp, rate, lang, tok) {
  return new Promise(res => {
    const ss = speechSynthesis; let done = false, tries = 0; const fin = () => { if (!done) { done = true; res(); } };
    const go = () => {
      if (done || tok !== sayTok) return fin(); tries++; const me = tries; let started = false;
      const u = uttKeep = new SpeechSynthesisUtterance(spoken(text));
      const v = lang === 'ru' ? voices.find(x => /^ru/i.test(x.lang)) : pickVoice(sp); if (v) u.voice = v; u.lang = v ? v.lang.replace('_', '-') : (lang === 'ru' ? 'ru-RU' : 'en-US'); u.rate = rate;
      if (sp === 'B' && v && v === pickVoice('A')) u.pitch = 0.7;
      u.onstart = () => { started = true; }; u.onend = () => { if (me === tries) fin(); }; u.onerror = () => { if (me === tries) fin(); };
      try { if (ss.paused) ss.resume(); ss.speak(u); } catch (e) { return fin(); }
      setTimeout(() => { if (!started && !done && me === tries && tok === sayTok && !ss.speaking) { if (tries < 2) { try { ss.cancel(); } catch (e) {} setTimeout(go, 120); } } }, 1800);
    };
    setTimeout(fin, 5000 + text.length * 130 / Math.max(0.5, rate)); go();
  });
}
function sayLines(lines, rate, lang) {
  if (!('speechSynthesis' in window)) { toast('На этом устройстве нет озвучки'); return Promise.resolve(); }
  const ss = speechSynthesis; const busy = ss.speaking || ss.pending; stopSay(); const tok = sayTok; if (!voices.length) loadV();
  if (voices.length && lang !== 'ru' && !warnedVoice && !voices.some(v => /^en(-|_)/i.test(v.lang))) { warnedVoice = true; toast('⚠️ На устройстве нет английского голоса — добавьте его в настройках (см. «О приложении»)'); }
  const parts = lines.flatMap(l => SPLIT(l.en).map(x => x.trim()).filter(Boolean).map((t, i, a) => ({ t, sp: l.sp || 'A', end: i === a.length - 1 })));
  const run = async () => { for (const q of parts) { if (tok !== sayTok) return; await utter(q.t, q.sp, rate || defRate(), lang, tok); if (tok !== sayTok) return; if (q.end && parts.length > 1) await new Promise(r => setTimeout(r, 300)); } };
  return busy ? new Promise(r => setTimeout(() => r(run()), 90)) : run();
}
const speak = (text, o = {}) => sayLines([{ sp: o.sp || 'A', en: text }], o.rate);
const speakLines = (lines, rate) => sayLines(lines, rate);
// Кнопки озвучки: текст лежит в data-say, поэтому апострофы (I'm, don't) ничего не ломают
const spk = (t, o = {}) => `<button class="spk ${o.sm ? 'sm' : ''} ${o.big ? 'big' : ''}" aria-label="${o.rate ? 'Медленно' : 'Послушать'}" data-say="${esc(t)}"${o.rate ? ` data-rate="${o.rate}"` : ''}>${o.rate ? '🐢' : '🔊'}</button>`;
const ruSay = t => (P() && P().age <= 9 ? `<button class="btn sm light" data-ru="${esc(t)}">🔈 Прочитай мне по-русски</button>` : '');
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-say],[data-lines],[data-ru]'); if (!b) return; if (b.dataset.ru) return void sayLines([{ en: b.dataset.ru }], 0.95, 'ru'); const r = +b.dataset.rate || undefined; if (b.dataset.lines) sayLines(JSON.parse(b.dataset.lines), r); else sayLines([{ sp: 'A', en: b.dataset.say }], r); });

// ---------- записи (только на устройстве) ----------
const REC = {
  db: null,
  open() { return this.db ? Promise.resolve(this.db) : new Promise((ok, ng) => { const r = indexedDB.open('ep-rec', 1); r.onupgradeneeded = () => r.result.createObjectStore('r'); r.onsuccess = () => { this.db = r.result; ok(this.db); }; r.onerror = ng; }); },
  put(k, blob) { return this.open().then(db => new Promise((ok,ng) => { const t = db.transaction('r', 'readwrite'); t.onabort=ng;t.onerror=ng; t.objectStore('r').put(blob, k); t.oncomplete = ok; })); },
  get(k) { return this.open().then(db => new Promise(ok => { const q = db.transaction('r').objectStore('r').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); })); },
  clear(prefix) { return this.open().then(db => new Promise(ok => { const st = db.transaction('r', 'readwrite').objectStore('r'); const q = st.openCursor(); q.onsuccess = () => { const c = q.result; if (!c) return ok(); if (String(c.key).startsWith(prefix)) c.delete(); c.continue(); }; })); }
};

// ---------- профиль ----------
function newProfile(o) {
  return Object.assign({ id: 'p' + Date.now().toString(36), created: ymd(), pos: { lv: 1, w: 1, d: 1 }, srs: {}, log: {}, done: {}, days: {}, tests: {}, writing: [], badges: {}, speak: 0, mins: 20 }, o);
}
const lvData = lv => LV[lv]; const week = p => (lvData(p.pos.lv) || { weeks: [] }).weeks[p.pos.w - 1];
function logRes(skill, ok, n) { const p = P(); const d = p.log[ymd()] = p.log[ymd()] || { mins: 0, ok: 0, n: 0, by: {} }; d.ok += ok; d.n += n; const b = d.by[skill] = d.by[skill] || [0, 0]; b[0] += ok; b[1] += n; save(); }
function logTime(ms) { const p = P(); const d = p.log[ymd()] = p.log[ymd()] || { mins: 0, ok: 0, n: 0, by: {} }; d.mins = Math.round((d.mins + Math.min(ms, 20 * 60e3) / 60e3) * 10) / 10; save(); }

// ---------- интервальное повторение ----------
const INT = [0, 1, 2, 4, 7, 15, 30];
function srsAdd(k, data) { const p = P(); if (!p.srs[k]) p.srs[k] = Object.assign({ box: 1, due: addDays(ymd(), 1), ok: 0, miss: 0 }, data); }
// Карточка «взрослеет» только раз в день и только в свой срок, иначе слово, угаданное дважды подряд, ушло бы на неделю вперёд
function srsHit(k, right, data) {
  const p = P(); const t = ymd(); const e = p.srs[k] || (p.srs[k] = Object.assign({ box: 0, due: t, ok: 0, miss: 0 }, data || {}));
  if (!right) { e.miss++; e.box = 1; e.due = addDays(t, 1); }
  else { e.ok++; if (e.due <= t) { if (e.box >= 6) e.due = addDays(t, 60); else { e.box++; e.due = addDays(t, INT[e.box]); } } }
  save();
}
const dueItems = p => Object.entries(p.srs).filter(([k, e]) => e.due <= ymd() && !!getItem(k)).sort((a, b) => a[1].box - b[1].box || b[1].miss - a[1].miss);

// ---------- план дня ----------
const EST = { words: 6, review: 4, grammar: 7, gmix: 5, spell: 4, listen: 5, read: 7, write: 7, speak: 5, test: 15, abc: 4 };
const INFO = {
  abc: ['🔡', 'Буквы и звуки'], words: ['🔤', 'Новые слова'], review: ['🔁', 'Повторение'], grammar: ['📐', 'Грамматика'], gmix: ['🧩', 'Грамматика: закрепление'], spell: ['✏️', 'Правописание'],
  listen: ['🎧', 'Аудирование'], read: ['📖', 'Чтение'], write: ['✍️', 'Письмо'], speak: ['🗣️', 'Говорение'], test: ['🏆', 'Тест недели']
};
const nWeeks = lv => (lvData(lv) || { weeks: [] }).weeks.length;
const revCap = p => ({ 10: 10, 20: 20, 30: 30, 45: 40 }[p.mins] || 20);
// 10 минут в день: слова + повторение + одно главное занятие, за неделю — все навыки
const MAIN10 = { 1: 'grammar', 2: 'speak', 3: 'grammar', 4: 'listen', 5: 'read', 6: 'write', 7: 'test' };
function dayPlan(p) {
  if (p.fin) { const x = { k: 'review', id: `fin-${ymd()}-review` }; const has = dueItems(p).length || p.done[x.id] != null; return { req: has ? [x] : [], opt: [], min: has ? 5 : 0 }; }
  const { lv, w, d } = p.pos; const W = week(p); if (!W) return { req: [], opt: [], min: 0 };
  const mins = p.mins || 20; const L = []; const has = k => L.some(x => x.k === k);
  if (d <= 6) L.push({ k: 'words', i: d - 1 });
  if (dueItems(p).length || p.done[`${lv}-${w}-${d}-review`] != null) L.unshift({ k: 'review' });
  const ai = (w - 1) * 6 + d - 1; if (lv === 1 && d <= 6 && window.EP_ABC && EP_ABC[ai]) L.push({ k: 'abc', i: ai });
  const R = { 1: [{ k: 'grammar', i: 0 }, { k: 'listen', i: 0 }], 2: [{ k: 'speak', i: 0 }, { k: 'read', i: 0 }, { k: 'spell' }], 3: [{ k: 'grammar', i: 1 }, { k: 'write', i: 0 }],
    4: [{ k: 'listen', i: 1 }, { k: 'spell' }], 5: [{ k: 'read', i: 1 }, { k: 'speak', i: 1 }], 6: [{ k: 'write', i: 1 }, { k: 'gmix' }], 7: [{ k: 'test' }] }[d];
  L.push(...R);
  if (mins >= 45 && d <= 6) { if (!has('spell')) L.push({ k: 'spell' }); if (d >= 4 && !has('gmix')) L.push({ k: 'gmix' }); }
  const f = [1, .7, .8, .9, 1, 1.15][lv]; const est = k => Math.max(2, Math.round((k === 'review' ? Math.min(5, revCap(p) / 6) : k === 'words' && mins <= 10 ? 4 : EST[k]) * f));
  const abcReq = p.exp === 'none' || p.exp === 'little' || p.age <= 7; const budget = mins + (mins <= 10 ? 3 : 4); let t = 0; const req = [], opt = [];
  L.forEach(x => {
    x.id = `${lv}-${w}-${d}-${x.k}${x.i != null ? x.i : ''}`; const e = est(x.k);
    const must = x.k === 'test' || x.k === 'words' || x.k === 'review' || (x.k === 'abc' && abcReq) || (x.k === MAIN10[d]) || (x.k === 'spell' && d === 4);
    const fits = mins <= 10 ? false : x.k === 'abc' ? false : t + e <= budget;
    if (must || fits) { req.push(x); t += e; } else opt.push(x);
  });
  return { req, opt, min: t };
}
const isDone = (p, x) => p.done[x.id] != null;
function dayComplete(p) { return dayPlan(p).req.every(x => isDone(p, x)); }
function advance(p) {
  let { lv, w, d } = p.pos; d++;
  if (d > 7) { d = 1; w++; }
  if (w > nWeeks(lv)) { if (lv < 5) { lv++; w = 1; d = 1; } else { p.fin = true; w = nWeeks(lv); d = 7; } }
  p.pos = { lv, w, d }; delete p.doneOn; badges(p); save();
}
// ---------- значки ----------
const BADGES = [
  ['first', '🌱', 'Первый день'], ['s3', '🔥', '3 дня подряд'], ['s7', '⭐', '7 дней подряд'], ['s14', '🏅', '14 дней подряд'], ['s30', '👑', '30 дней подряд'],
  ['w50', '📚', '50 слов'], ['w200', '🧠', '200 слов'], ['w500', '🚀', '500 слов'], ['t80', '🏆', 'Тест на 80%+'], ['wr5', '✍️', '5 текстов'], ['sp5', '🎤', '5 устных заданий'], ['lvup', '🎓', 'Новый уровень']
];
function streak(p) { let n = 0, d = ymd(); if (!p.days[d]) d = addDays(d, -1); while (p.days[d]) { n++; d = addDays(d, -1); } return n; }
const wordsKnown = p => Object.keys(p.srs).filter(k => k.startsWith('w:')).length;
function badges(p) {
  const s = streak(p), w = wordsKnown(p), give = id => { if (!p.badges[id]) { p.badges[id] = ymd(); const b = BADGES.find(x => x[0] === id); setTimeout(() => toast(`${b[1]} Новый значок: ${b[2]}!`), 600); } };
  if (Object.keys(p.days).length) give('first'); if (s >= 3) give('s3'); if (s >= 7) give('s7'); if (s >= 14) give('s14'); if (s >= 30) give('s30');
  if (w >= 50) give('w50'); if (w >= 200) give('w200'); if (w >= 500) give('w500'); if (Object.values(p.tests).some(t => t.ok / t.n >= .8)) give('t80');
  if (p.writing.length >= 5) give('wr5'); if (p.badges.lvup) give('lvup'); if ((p.speak || 0) >= 5) give('sp5');
}

// ---------- каркас ----------
let TAB = 'today', T0 = 0;
function nav() {
  return `<div class="nav">${[['today', '📅', 'Сегодня'], ['progress', '📈', 'Прогресс'], ['review', '🔁', 'Повторить'], ['more', '⚙️', 'Ещё']].map(([t, i, l]) => `<button class="${TAB === t ? 'on' : ''}" onclick="EP.tab('${t}')"><b>${i}</b>${l}</button>`).join('')}</div>`;
}
function render(h, withNav = true) { stopRecording(); stopSay(); app.innerHTML = h + (withNav ? nav() : ''); window.scrollTo(0, 0); }
function hdr(title, back = 'EP.home()') { return `<div class="hdr"><button class="back" onclick="${back}">‹ Назад</button><h1>${esc(title)}</h1></div>`; }

// ---------- старт / профили ----------
const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const standalone = () => (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
const installHint = () => (standalone() ? '' : `<div class="card" style="background:#fff6d6"><b>📲 Для взрослых: сначала добавьте на главный экран</b><p>${isIOS ? 'В Safari нажмите «Поделиться» → «На экран “Домой”» и дальше открывайте приложение только с этой иконки. Иначе Safari может стереть прогресс, если сайт не открывали 7 дней. У иконки и у Safari прогресс раздельный.' : 'В меню браузера выберите «Добавить на главный экран» / «Установить приложение». Так прогресс хранится надёжнее, и приложение открывается без интернета.'}</p></div>`);
function start() { if (!S.profiles.length) return onboard(); if (!P()) return pick(); home(); }
function pick() {
  render(`<h1>👋 Кто сегодня учится?</h1>${S.profiles.map(p => `<button class="task" onclick="EP.pick('${p.id}')"><span class="ic">${p.ava}</span><span>${esc(p.name)}<small>${esc(META.levels[p.pos.lv].name)} · неделя ${p.pos.w}, день ${p.pos.d}</small></span></button>`).join('')}
  <button class="btn light" onclick="EP.onboard()">➕ Добавить ученика</button>`, false); parentOK = false;
}
const AV = ['🐱', '🐶', '🦊', '🐼', '🐻', '🐰', '🦁', '🐯', '🐸', '🐧', '🦉', '🐬', '🦄', '🐲', '🚀', '⚽'];
let OB = null;
function onboard(step = 0) {
  if (!OB || step === 0) OB = OB && step === 0 && OB._keep ? OB : { name: '', ava: '🐱', age: 9, exp: 'little', goal: 'general', mins: 20 };
  const seg = (k, arr) => `<div class="seg">${arr.map(([v, l]) => `<button class="${OB[k] == v ? 'on' : ''}" onclick="EP.ob('${k}','${v}',${step})">${l}</button>`).join('')}</div>`;
  const steps = [
    () => `<h1>👋 Привет! Давай познакомимся</h1>${S.profiles.length ? '' : installHint()}<div class="card"><h3>Как тебя называть?</h3><p class="muted">Можно имя или прозвище. Мы не просим фамилию и почту. Прогресс хранится на этом устройстве и никуда не отправляется, пока взрослый не включит отправку в разделе «Для родителей».</p>
      <input class="txt" id="nm" maxlength="16" value="${esc(OB.name)}" placeholder="Например: Саша"><h3 style="margin-top:14px">Выбери картинку</h3><div class="avs">${AV.map(a => `<button class="${OB.ava === a ? 'on' : ''}" onclick="EP.ob('ava','${a}',0)">${a}</button>`).join('')}</div></div>
      <button class="btn" onclick="EP.obNext(1)">Дальше ›</button>${S.profiles.length ? '<button class="btn gray" onclick="EP.pickScreen()">Отмена</button>' : ''}`,
    () => `<h1>Сколько тебе лет?</h1><div class="card">${seg('age', [[6, '6'], [7, '7'], [8, '8'], [9, '9'], [10, '10'], [11, '11'], [12, '12'], [13, '13'], [14, '14'], [15, '15+']])}</div>
      <h1>Ты уже занимаешься английским?</h1><div class="card">${seg('exp', [['none', 'Нет, начинаю с нуля'], ['little', 'Немного (знаю буквы и слова)'], ['some', 'Да, 1–2 года'], ['lot', 'Да, давно']])}</div>
      <button class="btn" onclick="EP.obNext(2)">Дальше ›</button><button class="btn gray" onclick="EP.obNext(0)">‹ Назад</button>`,
    () => `<h1>Зачем тебе английский?</h1><div class="card">${seg('goal', [['general', 'Чтобы говорить и понимать'], ['school', 'Для школы'], ['exam', 'Готовлюсь к экзамену (например, Eiken)'], ['fun', 'Просто интересно']])}</div>
      <h1>Сколько минут в день?</h1><div class="card">${seg('mins', [[10, '10 минут'], [20, '20 минут'], [30, '30 минут'], [45, '45 минут']])}<p class="muted">Обычно хватает 20–30 минут. Если времени мало, приложение само сократит план, а остальное покажет как «если есть время».</p></div>
      <button class="btn" onclick="EP.obNext(3)">Дальше ›</button><button class="btn gray" onclick="EP.obNext(1)">‹ Назад</button>`,
    () => `<h1>🔎 Короткая проверка</h1><div class="card"><p>Вопросы идут от самых простых к трудным. Когда станет слишком трудно, проверка закончится сама. Это не экзамен — так мы выберем подходящий уровень.</p><p>Не угадывай: если не знаешь ответ, нажми «Не знаю».</p></div>
      <button class="btn g" onclick="EP.placement()">Начать проверку</button>${OB.exp === 'none' ? `<button class="btn light" onclick="EP.finishOb(1)">Пропустить и начать с уровня «Старт»</button>` : ''}<button class="btn gray" onclick="EP.obNext(2)">‹ Назад</button>`
  ];
  render(steps[step](), false);
}
const PASS = 4;
function placement() {
  const Q = META.placement.slice(); let i = 0; const res = [];
  const show = () => {
    if (i && (i >= Q.length || Q[i].lv !== Q[i - 1].lv) && res.filter(x => x.lv === Q[i - 1].lv && x.ok).length < PASS) return placeResult(res);
    if (i >= Q.length) return placeResult(res);
    const q = Q[i]; const ord = shuf(q.opts.map((_, j) => j)); render(`<div class="prog"><i style="width:${i / Q.length * 100}%"></i></div><p class="muted">Вопрос ${i + 1}</p><div class="card"><p class="muted">${esc(q.ru)}</p><div class="q en">${esc(q.q)}</div>
      <div class="opts">${ord.map(j => `<button data-j="${j}" class="${/[A-Za-z]/.test(q.opts[j]) ? 'en' : ''}">${esc(q.opts[j])}</button>`).join('')}</div><button class="btn gray" id="idk">Не знаю</button></div>`, false);
    app.querySelectorAll('.opts button').forEach(b => b.onclick = () => { res.push({ lv: q.lv, ok: +b.dataset.j === q.a }); i++; show(); });
    document.getElementById('idk').onclick = () => { res.push({ lv: q.lv, ok: false }); i++; show(); };
  };
  show();
}
// Начинаем с первого уровня, где меньше 4 верных ответов из 5
function placeResult(res) {
  let lv = 1; while (lv < 5 && res.filter(x => x.lv === lv && x.ok).length >= PASS) lv++;
  if (OB.age <= 7) lv = Math.min(lv, 2);
  const ok = res.filter(x => x.ok).length; OB.lv = lv;
  render(`<h1>🎉 Готово!</h1><div class="card center"><p>Правильных ответов: <b>${ok} из ${res.length}</b></p><p>Тебе подойдёт уровень</p><div class="big">${esc(META.levels[lv].name)}</div><p class="muted">${esc(META.levels[lv].guide)} (ориентир)</p><p>${esc(META.levels[lv].desc)}</p></div>
    <div class="card"><p class="muted">Можно выбрать другой уровень:</p><div class="seg">${[1, 2, 3, 4, 5].map(l => `<button class="${l === lv ? 'on' : ''}" onclick="EP.setObLv(${l})">${esc(META.levels[l].name)}</button>`).join('')}</div></div>
    <button class="btn g" onclick="EP.finishOb(${lv})">Начать учиться 🚀</button>`, false);
}
function finishOb(lv) {
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) {}
  const p = newProfile({ name: OB.name || 'Ученик', ava: OB.ava, age: +OB.age, exp: OB.exp, goal: OB.goal, mins: +OB.mins, pos: { lv, w: 1, d: 1 } });
  S.profiles.push(p); S.cur = p.id; OB = null; save(); TAB = 'today'; home();
}

// ---------- сегодня ----------
function home() {
  const p = P(); if (!p) return start(); TAB = 'today'; parentOK = false;
  if (!p.fin && !p.adapt && p.doneOn && p.doneOn < ymd()) advance(p);
  const W = week(p); const plan = dayPlan(p); const done = plan.req.filter(x => isDone(p, x)).length; const st = streak(p);
  const firstOpen = plan.req.find(x => !isDone(p, x));
  let h = `<div class="hdr"><span style="font-size:34px">${p.ava}</span><h1>Привет, ${esc(p.name)}!</h1>${S.profiles.length > 1 ? '<button class="back" onclick="EP.pickScreen()">👥</button>' : ''}</div>
  <div class="card"><div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px"><span class="pill">${esc(META.levels[p.pos.lv].name)}</span><span class="pill">${p.fin ? 'Курс пройден 🎓' : `Неделя ${p.pos.w} из ${nWeeks(p.pos.lv)} · день ${p.pos.d} из 7`}</span><span class="pill">🔥 ${plural(st, 'день', 'дня', 'дней')} подряд</span></div>
  ${W && !p.fin ? `<p style="margin:8px 0 0">Тема недели: <b>${esc(W.theme_ru)}</b> <span class="muted en">(${esc(W.theme_en)})</span></p>` : ''}
  <div class="prog"><i style="width:${plan.req.length ? done / plan.req.length * 100 : 0}%"></i></div><p class="muted">Сделано ${done} из ${plan.req.length} · примерно ${plan.min} мин</p></div>`;
  if (p.adapt) h += `<div class="card" style="background:#fff6d6">${esc(p.adapt.msg)}<div>${p.adapt.kind === 'level' ? '<button class="btn sm" onclick="EP.repeatLevel()">Пройти уровень ещё раз</button>' : '<button class="btn sm" onclick="EP.repeatWeek()">Повторить неделю</button>'}<button class="btn sm light" onclick="EP.dismissAdapt()">Идти дальше</button></div></div>`;
  if (Object.keys(p.days).length >= 5 && (!S.backupAt || Date.now() - S.backupAt > 7 * DAY)) h += `<div class="card" style="background:#eef4ff">💾 <b>Для взрослых:</b> пора сохранить резервную копию прогресса. <button class="btn sm light" onclick="EP.parent()">Открыть</button></div>`;
  if (p.fin) h += `<div class="card center" style="background:#e9f8ef"><div class="big">🎓</div><p><b>Последний уровень пройден!</b></p><p>Повторяй карточки каждый день — так слова не забудутся. Любой уровень можно пройти снова: «Ещё» → «Для родителей» → «Настройки ученика».</p></div>`;
  h += `<h2>📋 Сегодня</h2>` + plan.req.map(x => taskBtn(p, x, x === firstOpen)).join('');
  if (plan.opt.length) h += `<h2>⏳ Если есть время</h2>` + plan.opt.map(x => taskBtn(p, x, false)).join('');
  if (p.fin && !plan.req.length) h += '<div class="card center">👍 Сегодня повторять нечего.</div>';
  if (!p.fin && !p.adapt && plan.req.length && done === plan.req.length) h += `<div class="card center" style="background:#e9f8ef"><div class="big">🎉</div><p><b>План на сегодня выполнен!</b></p><p>До завтра! Новый день откроется сам.</p><button class="btn light" onclick="EP.nextDay()">Хочу ещё — открыть следующий день ›</button></div>`;
  if (!W) h += `<div class="card">Материалы этого уровня ещё не загружены.</div>`;
  render(h);
}
function taskSub(p, x) {
  const W = week(p);
  if (x.k === 'words') { const ch = chunk(W.words, x.i); return ch.map(w => w.en).slice(0, 4).join(', ') + (ch.length > 4 ? '…' : '') + ` (${ch.length})`; }
  if (x.k === 'review') { const n = dueItems(p).length; return n ? `${plural(Math.min(n, revCap(p)), 'карточка', 'карточки', 'карточек')} на сегодня` : 'Сейчас повторять нечего 👍'; }
  if (x.k === 'abc') return EP_ABC[x.i].t;
  if (x.k === 'grammar') return W.grammar[x.i].title_ru;
  if (x.k === 'gmix') return 'Обе темы недели';
  if (x.k === 'read') return W.reading[x.i].title;
  if (x.k === 'write') return W.writing[x.i].prompt_ru.slice(0, 60) + (W.writing[x.i].prompt_ru.length > 60 ? '…' : '');
  if (x.k === 'speak') return { read: 'Читаем вслух', shadow: 'Повторяем за диктором', answer: 'Отвечаем на вопросы' }[W.speaking[x.i].type] || '';
  if (x.k === 'listen') return 'Слова, фразы и диалоги';
  if (x.k === 'spell') return 'Собери слово · вставь буквы · диктант';
  if (x.k === 'test') return p.pos.w === nWeeks(p.pos.lv) ? 'Проверка уровня (30 вопросов)' : '20 вопросов по неделе';
  return '';
}
function taskBtn(p, x, next) { const d = isDone(p, x); const [ic, nm] = INFO[x.k]; const sc = p.done[x.id]; return `<button class="task ${d ? 'done' : ''} ${next ? 'next' : ''}" onclick="EP.run('${x.id}')"><span class="ic">${ic}</span><span>${nm}<small>${esc(p.fin ? plural(Math.min(dueItems(p).length, revCap(p)), 'карточка', 'карточки', 'карточек') : taskSub(p, x))}</small></span><span class="st">${d ? (typeof sc === 'number' ? sc + '%' : '✅') : '›'}</span></button>`; }
const chunk = (arr, i) => { return arr.slice(Math.ceil(i*arr.length/6), Math.ceil((i+1)*arr.length/6)); };
function findTask(id) { const p = P(); const pl = dayPlan(p); return pl.req.concat(pl.opt).find(x => x.id === id); }
function finishTask(x, pct) { const p = P(); p.done[x.id] = pct == null ? true : pct; logTime(Date.now() - T0); T0 = Date.now(); if (dayComplete(p) && (!p.doneOn || p.fin)) { p.doneOn = ymd(); p.days[ymd()] = 1; } badges(p); save(); }

// ---------- универсальный тест с вариантами ----------
function quiz(el, Q, done, opt = {}) {
  let i = 0, ok = 0; const wrong = []; const again = [];
  function show() {
    if (i >= Q.length) { if (again.length && opt.repeat !== false) { Q = Q.concat(again.splice(0).map(q => Object.assign({}, q, { retry: 1 }))); } else return done(ok, Q.filter(q => !q.retry).length, wrong); }
    if (i >= Q.length) return done(ok, Q.filter(q => !q.retry).length, wrong);
    const q = Q[i]; const isOrder = q.type === 'order', isWrite = q.type === 'write' || q.type === 'type'; const ord = isOrder || isWrite ? [] : shuf(q.opts.map((_, j) => j)); stopSay();
    el.innerHTML = `<div class="prog"><i style="width:${i / Q.length * 100}%"></i></div><p class="muted">${i + 1} / ${Q.length}${q.retry ? ' · ещё раз' : ''}${q.tag ? ' · ' + esc(q.tag) : ''}</p>
      <div class="card"><div class="muted">${q.hint || ''}</div><div class="q">${q.html || esc(q.q)}</div>
      ${isOrder ? `<div class="slots" id="sl"></div><div class="tiles" id="tl"></div><button class="btn" id="chk">Проверить</button>` :
        isWrite ? `<div class="kbhint">⌨️ Пиши по-английски (переключи клавиатуру на EN)</div><input class="txt en" id="inp" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false"><button class="btn" id="chk">Проверить</button><button class="btn gray sm" id="skip">Не знаю</button>` :
          `<div class="opts">${ord.map(j => `<button data-j="${j}" class="${/[A-Za-z]/.test(q.opts[j]) && !CYR.test(q.opts[j]) ? 'en' : ''}">${esc(q.opts[j])}</button>`).join('')}</div>`}
      <div id="fbx"></div></div>`;
    if (q.auto) { const position=i; setTimeout(()=>{if(el.isConnected && position===i && !el.querySelector('#nx'))q.auto();},250); }
    const finish = (right, answerText) => {
      if (right) ok += q.retry ? 0 : 1; else if (!q.retry) { wrong.push(q); again.push(q); }
      if (opt.onAns && !q.retry) opt.onAns(q, right);
      el.querySelector('#fbx').innerHTML = `<div class="fb ${right ? 'ok' : 'ng'}">${right ? '✅ Правильно!' : '❌ Не совсем.'}${!right && answerText ? ` Правильно: <b class="en">${esc(answerText)}</b>` : ''}${q.why ? '<br>' + esc(q.why) : ''}${q.after || ''}</div><button class="btn ${right ? 'g' : ''}" id="nx">${i + 1 < Q.length || again.length ? 'Дальше ›' : 'Результат'}</button>`;
      el.querySelector('#nx').onclick = () => { i++; show(); }; el.querySelector('#nx').focus();
      if(q.type==='write' && !right)el.querySelector('#fbx .fb').append(' Это один из возможных ответов. Другой верный перевод может не совпасть с образцом.'); if (q.say) speak(q.say);
    };
    if (isOrder) {
      const tiles = shuf(q.words.map((w, j) => ({ w, j }))); const placed = [];
      const draw = () => { el.querySelector('#sl').innerHTML = placed.map((t, k) => `<span data-k="${k}" class="en">${esc(t.w)}</span>`).join(''); el.querySelector('#tl').innerHTML = tiles.map((t, k) => `<button data-k="${k}" class="en" ${placed.includes(t) ? 'disabled' : ''}>${esc(t.w)}</button>`).join('');
        el.querySelectorAll('#tl button').forEach(b => b.onclick = () => { placed.push(tiles[+b.dataset.k]); draw(); }); el.querySelectorAll('#sl span').forEach(s => s.onclick = () => { placed.splice(+s.dataset.k, 1); draw(); }); };
      draw();
      el.querySelector('#chk').onclick = () => { if (placed.length < q.words.length) return toast('Используй все слова'); const a = placed.map(t => t.w).join(' '); el.querySelector('#chk').remove(); el.querySelectorAll('#tl button,#sl span').forEach(b => b.onclick = null); finish([q.words.join(' ')].concat(q.alts || []).some(b => norm(a) === norm(b)), q.words.join(' ')); };
    } else if (isWrite) {
      const inp = el.querySelector('#inp'); inp.focus();
      const check = () => { const v = inp.value; if (!v.trim()) return toast('Напиши ответ'); if (CYR.test(v)) return toast('Похоже, включена русская раскладка. Переключи на английскую (EN)'); el.querySelector('#chk').remove(); el.querySelector('#skip').remove(); inp.disabled = true; const right = q.answers.some(a => same(v, a)); finish(right, q.answers[0]); };
      el.querySelector('#chk').onclick = check; inp.onkeydown = e => { if (e.key === 'Enter') check(); };
      el.querySelector('#skip').onclick = () => { el.querySelector('#chk').remove(); el.querySelector('#skip').remove(); inp.disabled = true; finish(false, q.answers[0]); };
    } else {
      el.querySelectorAll('.opts button').forEach(b => b.onclick = () => { const j = +b.dataset.j; el.querySelectorAll('.opts button').forEach(x => { x.disabled = true; if (+x.dataset.j === q.a) x.classList.add('ok'); }); if (j !== q.a) b.classList.add('ng'); finish(j === q.a); });
    }
  }
  show();
}
function resultCard(title, ok, n, extra = '') {
  const pct = n ? Math.round(ok / n * 100) : 100;
  return `<div class="card center"><h2>${esc(title)}</h2><div class="big">${pct >= 90 ? '🌟' : pct >= 70 ? '👍' : '💪'} ${ok} / ${n}</div><p>${pct >= 90 ? 'Отлично!' : pct >= 70 ? 'Хорошо! Ошибки вернутся в повторении.' : 'Ничего страшного — ошибки вернутся в повторении, и ты их запомнишь.'}</p>${extra}</div><button class="btn g" onclick="EP.home()">К плану на сегодня</button>`;
}

// ---------- вопросы по словам ----------
const ruKeys = s => String(s).toLowerCase().replace(/\(.*?\)/g, '').split(/[,;/]/).map(x => x.trim()).filter(Boolean);
function wordQ(w, dir, pool, lv) {
  const mine = ruKeys(w.ru); const clean = pool.filter(x => x.en !== w.en && !ruKeys(x.ru).some(t => mine.includes(t)) && !(x.no || []).includes(w.en) && !(w.no || []).includes(x.en));
  const sp = clean.filter(x => x.pos === w.pos); const same = sp.length >= 3 ? sp : clean;
  const ds=[];const used=new Set(mine);for (const candidate of shuf(same).concat(shuf(clean))) {const keys=ruKeys(candidate.ru);if(keys.some(k=>used.has(k)) || ds.includes(candidate))continue;keys.forEach(k=>used.add(k));ds.push(candidate);if(ds.length===3)break;} const opts = shuf([w, ...ds]);
  const k = `w:${lv}:${w.en}`;
  if (dir === 'ru') return { k, w, html: `<span class="en">${esc(w.en)}</span> ${spk(w.en)}`, hint: 'Что значит это слово?', opts: opts.map(o => o.ru), a: opts.indexOf(w), why: `${w.en} — ${w.ru}. ${w.ex_en} — ${w.ex_ru}`, auto: () => speak(w.en) };
  return { k, w, html: esc(w.ru), hint: 'Как это по-английски?', opts: opts.map(o => o.en), a: opts.indexOf(w), why: `${w.ru} — ${w.en}. ${w.ex_en}`, say: w.en };
}
const levelWords = lv => (lvData(lv) ? lvData(lv).weeks.flatMap(W => W.words) : []);

function runWords(x) {
  const p = P(); const W = week(p); const ch = chunk(W.words, x.i); let i = 0;
  const card = () => {
    if (i >= ch.length) return wordsQuiz();
    const w = ch[i]; srsAdd(`w:${p.pos.lv}:${w.en}`, {}); save();
    render(hdr('Новые слова') + `<div class="prog"><i style="width:${i / ch.length * 100}%"></i></div><p class="muted">Слово ${i + 1} из ${ch.length}</p>
      <div class="card center"><div class="big en">${esc(w.en)}</div>${spk(w.en)} ${spk(w.en, { rate: .6 })}
      <p style="font-size:24px;margin:10px 0">${esc(w.ru)}</p><p class="muted">${esc(posRu(w.pos))}</p>
      <div class="card" style="background:#f4f7ff;text-align:left"><span class="en" style="font-size:19px">${esc(w.ex_en)}</span> ${spk(w.ex_en, { sm: 1 })}<br><span class="muted">${esc(w.ex_ru)}</span></div>
      ${w.tip_ru ? `<div class="kbhint">💡 ${esc(w.tip_ru)}</div>` : ''}</div>
      <button class="btn" id="nx">${i + 1 < ch.length ? 'Дальше ›' : 'Проверим себя ›'}</button>`, false);
    speak(w.en); document.getElementById('nx').onclick = () => { i++; card(); };
  };
  const wordsQuiz = () => {
    const pool = levelWords(p.pos.lv); const Q = p.mins <= 10 ? shuf(ch.map((w, j) => wordQ(w, j % 2 ? 'en' : 'ru', pool, p.pos.lv))) : shuf(ch.map(w => wordQ(w, 'ru', pool, p.pos.lv))).concat(shuf(ch.map(w => wordQ(w, 'en', pool, p.pos.lv))));
    render(hdr('Новые слова: проверка') + '<div id="qa"></div>', false);
    quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('words', ok, n); finishTask(x, Math.round(ok / n * 100)); render(hdr('Новые слова') + resultCard('Новые слова', ok, n, '<p class="muted">Слова будут возвращаться в повторении: через 1, 2, 4, 7… дней.</p>'), false); },
      { onAns: (q, r) => srsHit(q.k, r) });
  };
  card();
}
const posRu = p => ({ n: 'существительное', v: 'глагол', adj: 'прилагательное', adv: 'наречие', prep: 'предлог', pron: 'местоимение', conj: 'союз', phr: 'выражение', num: 'числительное' }[p] || '');

// ---------- повторение ----------
function getItem(k) {
  const [t, lv, ...rest] = k.split(':'); const L = lvData(+lv); if (!L) return null;
  if (t === 'w') { const en = rest.join(':'); for (const W of L.weeks) { const w = W.words.find(v => v.en === en); if (w) return { t, w, lv: +lv }; } }
  if (t === 'g') { const [gid, qi] = rest; for (const W of L.weeks) { const g = W.grammar.find(v => v.id === gid); if (g) return { t, g, q: g.qs[+qi], lv: +lv, k }; } }
  if (t === 'item') {
    const [wi,kind,part,qi]=rest;const W=L.weeks[wi-1]; if(!W)return null;
    if(kind==='g'){const q=W.exam.grammar[qi];if(!q)return null;const g=W.grammar.find(a=>a.id===q.g);return {t,k,g,q,make:()=>gramQ(g,q,k)};}
    const listening=kind==='l';const item=listening ? (part==='x'?W.exam.listening:W.listening[part].items)[qi] : (part==='f'?L.final:part==='x'?W.exam.reading:W.reading[part]);
    const q=listening?item:item.qs[qi]; const g={title_ru:listening?'Аудирование':'Чтение: '+item.title};
    return {t,k,g,q,make:()=>Object.assign(listening?listenQ(item):readQuestion(item,q),{k})};
  }
  return null;
}
function readQuestion(r,q){return {html:`<details open><summary>${esc(r.title)}</summary><p class="en" style="font-size:17px;font-weight:400;white-space:pre-line">${esc(r.text)}</p></details><span class="en">${esc(q.q)}</span>${q.q_ru?`<p class="muted">${esc(q.q_ru)}</p>`:''}`,opts:q.opts,a:q.a,why:q.why_ru};}
function trackItem(q,right){if(!right || P().srs[q.k])srsHit(q.k,right);}
function gramQ(g, q, k) {
  if (q.type === 'choice') return { k, q: q.q, html: `<span class="en">${esc(q.q)}</span>`, hint: esc(g.title_ru), opts: q.opts, a: q.a, why: q.why_ru };
  if (q.type === 'order') return { k, type: 'order', words: q.words, alts: q.alts, html: esc(q.ru), hint: `${esc(g.title_ru)} · Составь предложение из слов`, why: q.why_ru };
  return { k, type: 'write', answers: q.answers, html: esc(q.ru), hint: `${esc(g.title_ru)} · Переведи на английский`, why: q.why_ru };
}
function runReview(x) {
  const p = P(); const items = dueItems(p).slice(0, revCap(p)).map(([k]) => [k, getItem(k)]).filter(([, it]) => it && (it.w || it.q));
  if (!items.length) { if (x) finishTask(x); render(hdr('Повторение') + `<div class="card center"><div class="big">👍</div><p>Сегодня повторять нечего. Карточки вернутся, когда придёт время.</p></div><button class="btn g" onclick="EP.home()">К плану</button>`, false); return; }
  const Q = items.map(([k, it]) => it.make ? it.make() : it.t === 'w' ? wordQ(it.w, Math.random() < .5 ? 'ru' : 'en', levelWords(it.lv), it.lv) : gramQ(it.g, it.q, k));
  render(hdr('Повторение') + '<div id="qa"></div>', false);
  quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('review', ok, n); if (x) finishTask(x, Math.round(ok / n * 100)); else logTime(Date.now() - T0); render(hdr('Повторение') + resultCard('Повторение', ok, n), false); }, { onAns: (q, r) => srsHit(q.k, r) });
}

// ---------- правописание ----------
function runSpell(x) {
  const p = P(); const W = week(p); const d = p.pos.d; const recent = W.words.slice(0, Math.ceil(W.words.length*Math.max(1, Math.min(6, d))/6));
  const pool = shuf(recent.filter(w => /^[A-Za-z][A-Za-z' -]*$/.test(w.en) && w.en.length <= 16)).slice(0, p.mins <= 10 ? 3 : 6);
  const items = pool.map((w, j) => ({ w, mode: ['scramble', 'gap', 'speechSynthesis' in window ? 'dict' : 'gap'][j % 3] }));
  let i = 0, ok = 0;
  const show = () => {
    if (i >= items.length) { logRes('spell', ok, items.length); finishTask(x, Math.round(ok / items.length * 100)); return render(hdr('Правописание') + resultCard('Правописание', ok, items.length), false); }
    const { w, mode } = items[i]; const word = w.en;
    let body = '';
    if (mode === 'scramble') body = `<p class="muted">Собери слово из букв: <b>${esc(w.ru)}</b></p><div class="slots en" id="sl"></div><div class="tiles en" id="tl"></div>`;
    if (mode === 'gap') { const idx = shuf([...word].map((c, k) => k).filter(k => /[a-z]/i.test(word[k]))).slice(0, Math.max(1, Math.round(word.replace(/[^a-z]/gi, '').length / 3))); w._gap = word.split('').map((c, k) => idx.includes(k) ? '_' : c).join(''); body = `<p class="muted">Восстанови слово: <b>${esc(w.ru)}</b></p><div class="q en" style="letter-spacing:4px">${esc(w._gap)}</div><div class="kbhint">⌨️ Напиши всё слово целиком по-английски</div><input class="txt en" id="inp" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">`; }
    if (mode === 'dict') body = `<p class="muted">Послушай и напиши слово</p><p class="muted">Подсказка: ${esc(w.ru)}</p>${spk(word, { big: 1 })} ${spk(word, { rate: .55 })}<div class="kbhint">⌨️ Пиши по-английски (клавиатура EN)</div><input class="txt en" id="inp" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false">`;
    render(hdr('Правописание') + `<div class="prog"><i style="width:${i / items.length * 100}%"></i></div><p class="muted">${i + 1} / ${items.length}</p><div class="card">${body}<button class="btn" id="chk">Проверить</button><div id="fbx"></div></div>`, false);
    if (mode === 'dict') {const box=document.getElementById('chk');setTimeout(()=>{if(box.isConnected)speak(word);},300);}
    let getVal;
    if (mode === 'scramble') {
      let letters = shuf([...word.replace(/ /g, '')].map((c, k) => ({ c, k }))); if (letters.length > 2 && letters.map(t => t.c).join('') === word.replace(/ /g, '')) letters = letters.slice(1).concat(letters[0]); const placed = [];
      const draw = () => { document.getElementById('sl').innerHTML = placed.map((t, k) => `<span data-k="${k}">${esc(t.c)}</span>`).join(''); document.getElementById('tl').innerHTML = letters.map((t, k) => `<button data-k="${k}" ${placed.includes(t) ? 'disabled' : ''}>${esc(t.c)}</button>`).join('');
        document.querySelectorAll('#tl button').forEach(b => b.onclick = () => { placed.push(letters[+b.dataset.k]); draw(); }); document.querySelectorAll('#sl span').forEach(s => s.onclick = () => { placed.splice(+s.dataset.k, 1); draw(); }); };
      draw(); getVal = () => placed.map(t => t.c).join('');
    } else { const inp = document.getElementById('inp'); inp.focus(); getVal = () => inp.value; inp.onkeydown = e => { if (e.key === 'Enter') document.getElementById('chk').click(); }; }
    document.getElementById('chk').onclick = () => {
      const v = getVal(); if (!v.trim()) return toast('Напиши слово'); if (CYR.test(v)) return toast('Переключи клавиатуру на английскую (EN)');
      const spellNorm = a => a.trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,mode==='scramble'?'':' ').split(' ').map(w=>Object.prototype.hasOwnProperty.call(GB,w) && !['autumn','ok'].includes(w)?GB[w]:w).join(' '); const right = spellNorm(v) === spellNorm(word); if (right) ok++;
      srsHit(`w:${p.pos.lv}:${w.en}`, right);
      document.getElementById('chk').remove(); app.querySelectorAll('#inp,#tl button,#sl span').forEach(el=>{el.disabled=true;el.onclick=null;el.onkeydown=null;});
      document.getElementById('fbx').innerHTML = `<div class="fb ${right ? 'ok' : 'ng'}">${right ? '✅ Верно!' : '❌ Правильно:'} <b class="en">${esc(word)}</b> — ${esc(w.ru)}</div><button class="btn" id="nx">Дальше ›</button>`;
      speak(word); document.getElementById('nx').onclick = () => { i++; show(); };
    };
  };
  show();
}

// ---------- грамматика ----------
function runGrammar(x) {
  const p = P(); const W = week(p); const g = W.grammar[x.i];
  render(hdr('Грамматика') + `<div class="card"><h2>📐 ${esc(g.title_ru)}</h2><p style="font-size:18px">${esc(g.explain_ru)}</p>${ruSay(g.explain_ru + ' ' + g.pitfall_ru)}
    <div class="kbhint">⚠️ <b>Частая ошибка:</b> ${esc(g.pitfall_ru)}</div>
    <h3>Примеры</h3>${g.examples.map(e => `<p><span class="en" style="font-size:19px">${esc(e.en)}</span> ${spk(e.en, { sm: 1 })}<br><span class="muted">${esc(e.ru)}</span></p>`).join('')}</div>
    <button class="btn g" id="go">Упражнения (${g.qs.length}) ›</button>`, false);
  document.getElementById('go').onclick = () => {
    const Q = g.qs.map((q, i) => gramQ(g, q, `g:${p.pos.lv}:${g.id}:${i}`));
    render(hdr(g.title_ru) + '<div id="qa"></div>', false);
    quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('grammar', ok, n); finishTask(x, Math.round(ok / n * 100)); render(hdr('Грамматика') + resultCard(g.title_ru, ok, n), false); },
      { onAns: (q, r) => { if (!r) srsHit(q.k, false); else if (P().srs[q.k]) srsHit(q.k, true); } });
  };
}
function runGmix(x) {
  const p = P(); const W = week(p); const Q = shuf(W.grammar.flatMap(g => shuf(g.qs.map((q, i) => [g, q, i])).slice(0, 4))).map(([g, q, i]) => gramQ(g, q, `g:${p.pos.lv}:${g.id}:${i}`));
  render(hdr('Грамматика: закрепление') + `<div class="card muted">Вопросы по обеим темам недели: ${W.grammar.map(g => esc(g.title_ru)).join(' · ')}</div><div id="qa"></div>`, false);
  quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('grammar', ok, n); finishTask(x, Math.round(ok / n * 100)); render(hdr('Грамматика') + resultCard('Закрепление', ok, n), false); }, { onAns: (q, r) => { if (!r) srsHit(q.k, false); } });
}

// ---------- аудирование ----------
function listenQ(it) {
  const data = esc(JSON.stringify(it.lines)); const noVoice = !('speechSynthesis' in window);
  const play = `<button class="spk big" aria-label="Послушать" data-lines="${data}">🔊</button> <button class="spk" aria-label="Медленно" data-rate=".65" data-lines="${data}">🐢</button>${noVoice ? `<div class="en">${it.lines.map(l => esc(l.en)).join('<br>')}</div>` : `<details style="font-size:14px;font-weight:400"><summary class="muted">Нет звука?</summary><p class="muted">Проверь громкость и беззвучный режим. Если голоса всё равно нет, прочитай текст: <span class="en">${it.lines.map(l => esc(l.en)).join(' — ')}</span></p></details>`}`;
  return { html: play, hint: esc(it.q_ru) + (it.kind === 'dialog' ? '<br><small>Порядок реплик: '+it.lines.map(l=>l.sp==='A'?'👧 девочка':'👦 мальчик').join(' → ')+'</small>' : ''), opts: it.opts, a: it.a, why: it.why_ru || '', auto: () => speakLines(it.lines),
    after: `<div class="card" style="background:#fff;margin-top:8px"><b>Текст:</b>${it.lines.map(l => `<div class="en">${it.lines.length > 1 ? (l.sp === 'B' ? '👦 ' : '👧 ') : ''}${esc(l.en)}</div>`).join('')}<div class="muted" style="margin-top:6px">${esc(it.ru)}</div></div>` };
}
function runListen(x) {
  const p = P(); const set = week(p).listening[x.i]; const Q = set.items.map((it,i)=>Object.assign(listenQ(it),{k:`item:${p.pos.lv}:${p.pos.w}:l:${x.i}:${i}`}));
  render(hdr('Аудирование') + `<div class="card muted">Нажми 🔊, чтобы послушать ещё раз. 🐢 — медленнее. После ответа увидишь текст и перевод.</div><div id="qa"></div>`, false);
  quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('listen', ok, n); finishTask(x, Math.round(ok / n * 100)); render(hdr('Аудирование') + resultCard('Аудирование', ok, n), false); }, { repeat: false, onAns:trackItem });
}

// ---------- чтение ----------
function glossify(text, gl) { // gl отсортирован: длинные выражения первыми; один проход, чтобы не задеть уже размеченное
  const fix = s => s.replace(/’/g, "'").toLowerCase(); const used = {}; const re = new RegExp('(^|[^A-Za-z])(' + gl.map(g => g.en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/['’]/g, "['’]")).join('|') + ')(?![A-Za-z])', 'gi');
  let out = '', last = 0, m; while ((m = re.exec(text))) { const at = m.index + m[1].length; const i = gl.findIndex(g => fix(g.en) === fix(m[2])); if (i >= 0 && !used[i]) { used[i] = 1; out += esc(text.slice(last, at)) + `<span class="gl" data-g="${i}">${esc(m[2])}</span>`; last = at + m[2].length; } re.lastIndex = at + m[2].length; }
  return out + esc(text.slice(last));
}
function runRead(x) {
  const p = P(); const r = week(p).reading[x.i]; const gl = r.glossary;
  const sorted = gl.slice().sort((a, b) => b.en.length - a.en.length);
  render(hdr('Чтение') + `<div class="card"><h2 class="en">${esc(r.title)}</h2><button class="btn sm light" data-say="${esc(r.text)}">🔊 Послушать текст</button> <button class="btn sm gray" onclick="EP.hush()">⏹️ Стоп</button>
    <div id="rt" class="en" style="font-size:19px;line-height:1.8;margin-top:8px">${r.text.split(/\n+/).map(par => `<p>${glossify(par, sorted)}</p>`).join('')}</div>
    <p class="muted">💡 Нажми на подчёркнутое слово — увидишь перевод.</p>
    <details><summary>📌 Важные слова (${gl.length})</summary>${gl.map(g => `<div><b class="en">${esc(g.en)}</b> — ${esc(g.ru)}</div>`).join('')}</details></div><div id="qa"></div>`, false);
  app.querySelectorAll('.gl').forEach(s => s.onclick = () => { const g = sorted[+s.dataset.g]; toast(`${g.en} — ${g.ru}`); });
  const Q = r.qs.map((q,i) => ({ k:`item:${p.pos.lv}:${p.pos.w}:r:${x.i}:${i}`, html: `<span class="en">${esc(q.q)}</span>${q.q_ru ? `<div class="muted" style="font-size:15px;font-weight:400">${esc(q.q_ru)}</div>` : ''}`, opts: q.opts, a: q.a, why: q.why_ru }));
  quiz(document.getElementById('qa'), Q, (ok, n) => {
    logRes('read', ok, n); finishTask(x, Math.round(ok / n * 100));
    document.getElementById('qa').innerHTML = resultCard('Чтение', ok, n, `<details style="text-align:left"><summary>🇷🇺 Перевод текста</summary><p>${esc(r.translation_ru)}</p></details>`);
  }, { repeat: false, onAns:trackItem });
}

// ---------- письмо ----------
function autoChecks(text, t) {
  const out = []; const n = wc(text); const sents = sentences(text);
  out.push([n >= t.min_words && n <= t.max_words, `Количество слов: ${n} (нужно ${t.min_words}–${t.max_words})`]);
  out.push([!CYR.test(text), 'Нет русских букв (весь текст по-английски)']);
  out.push([sents.every(s => !/^["'“‘(]?[a-z]/.test(s)), 'Каждое предложение начинается с большой буквы']);
  out.push([/[.!?]["'”’]?\s*$/.test(text.trim()) || t.type === 'email', 'В конце стоит точка (или ! ?)']);
  out.push([!/(^|[\s"'“])i(?=[\s'’,.!?]|$)/.test(text), '«I» (я) всегда пишется с большой буквы']);
  out.push([!/\b(?!had\b|that\b)([A-Za-z]+)\s+\1\b/i.test(text), 'Нет случайных повторов (the the)']);
  out.push([!/[,!?][A-Za-z]|[a-z]\.[A-Z]/.test(text) && !/\s[,.!?]/.test(text), 'Пробел стоит после запятой и точки, а не перед ними']);
  return out;
}
// Типичные ошибки русскоязычных: только очень узнаваемые случаи. Это подсказки, а не оценка
const HINTS = [
  [/\b(i|you|we|they) (very|really) (like|love)\b(?=.*)/i, m => /very/i.test(m[2]) ? 'I very like → I like … very much / I really like …' : ''],
  [/\bi am agree\b|\bi'm agree\b/i, 'I am agree → I agree (agree — уже глагол)'],
  [/\b(he|she|it) (go|like|want|have|play|live|know|need|do|make|read|work|study|eat|drink|watch|say|think|love|help)\b/i, m => { return 'После he, she, it в настоящем времени нужно -s: ' + m[1] + ' ' + ({ have: 'has', go: 'goes', do: 'does', study: 'studies', watch: 'watches' }[m[2].toLowerCase()] || m[2] + 's') + ' (если это не вопрос и не после does, can, will)'; }, /\b(does|did|can|could|will|would|should|must|may|might|let|make|makes|made|help|helps|helped|doesn't|suggest|if)\b[^.!?]*$/i],
  [/\b(i|you|we|they) (has|does|goes)\b/i, m => `${m[1]} ${m[2]} → ${m[1]} ${{ has: 'have', does: 'do', goes: 'go' }[m[2].toLowerCase()]}`],
  [/\bi (happy|hungry|tired|sad|ready|sorry|a boy|a girl|from)\b/i, 'Пропущен глагол am: I am happy, I am from …'],
  [/\b(can|must|should|will|may|might|could) to\b/i, m => `${m[1]} to … → после ${m[1]} частица to не нужна`],
  [/\b(informations|advices|homeworks|furnitures|moneys|peoples|childrens|mans|womans|foots|tooths|mouses|sheeps)\b/i, m => ({ informations: 'information (без -s)', advices: 'advice (без -s)', homeworks: 'homework (без -s)', furnitures: 'furniture (без -s)', moneys: 'money (без -s)', peoples: 'people (уже множественное число)', childrens: 'children', mans: 'men', womans: 'women', foots: 'feet', tooths: 'teeth', mouses: 'mice', sheeps: 'sheep' }[m[1].toLowerCase()] ? `${m[1]} → ` + { informations: 'information (без -s)', advices: 'advice (без -s)', homeworks: 'homework (без -s)', furnitures: 'furniture (без -s)', moneys: 'money (без -s)', peoples: 'people (уже множественное число)', childrens: 'children', mans: 'men', womans: 'women', foots: 'feet', tooths: 'teeth', mouses: 'mice', sheeps: 'sheep' }[m[1].toLowerCase()] : '')],
  [/\bpeople (is|was|has)\b/i, m => `people ${m[1]} → people ${{ is: 'are', was: 'were', has: 'have' }[m[1].toLowerCase()]} (people — «они»)`],
  [/\bdepends? (from|of)\b/i, 'depend from → depend on'],
  [/\blisten(s|ed|ing)? (?!to\b|carefully\b|and\b|again\b|for\b|closely\b)(music|the|my|a|songs?|him|her|them)\b/i, 'listen music → listen to music'],
  [/\b(in|at) (monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/i, m => `${m[1]} ${m[2]} → on ${m[2]}`],
  [/\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|january|february|april|june|july|august|september|october|november|december|english|russian)\b/, m => `${m[1]} → ${m[1][0].toUpperCase() + m[1].slice(1)}: дни, месяцы и языки пишутся с большой буквы`],
  [/\bmore (better|bigger|smaller|faster|older|younger|easier|cheaper|taller|warmer|colder)\b/i, m => `more ${m[1]} → ${m[1]} (more здесь лишнее)`],
  [/\bdid(n't| not)? (\w+ )?(went|saw|had|was|got|made|came|took|bought|played|liked|wanted|visited)\b/i, 'После did / didn’t глагол стоит в начальной форме: didn’t go, did you see'],
  [/\bif (i|you|he|she|it|we|they) will\b/i, 'if … will → после if (о будущем) нужен Present Simple: If it rains, …'],
  [/\b(want|wants|wanted) that\b/i, 'I want that he … → I want him to …'],
  [/\ba (apple|egg|orange|umbrella|animal|hour|idea|example|elephant|interesting|important|old|easy|exciting|Indian|uncle|aunt|artist)\b/i, m => `a ${m[1]} → an ${m[1]} (впереди гласный звук)`],
  [/\ban (university|uniform|useful|European|house|hotel|dog|cat|book|big|good|friend)\b/i, m => `an ${m[1]} → a ${m[1]}`],
  [/\b(don't|doesn't|didn't|isn't|can't|won't|never) (\w+ ){0,2}(nothing|nobody|nowhere|no)\b/i, 'В английском предложении только одно отрицание: I don’t know anything']
];
function ruHints(text) { const t = text.replace(/[’‘]/g, "'"); const out = []; HINTS.forEach(([re, msg, skip]) => { const m = t.match(re); if (!m) return; if (skip && skip.test(t.slice(0, m.index))) return; const s = typeof msg === 'function' ? msg(m) : msg; if (s) out.push(s); }); return out.slice(0, 5); }
function runWrite(x) {
  const p = P(); const t = week(p).writing[x.i];
  const prev = p.writing.find(w => w.id === x.id);
  render(hdr('Письмо') + `<div class="card"><h2>✍️ Задание</h2><p style="font-size:18px">${esc(t.prompt_ru)}</p>${ruSay(t.prompt_ru)}${t.prompt_en ? `<div class="card en" style="background:#f4f7ff;white-space:pre-wrap">${esc(t.prompt_en)}</div>` : ''}
    <p><b>📏 ${t.min_words}–${t.max_words} слов</b></p><div class="kbhint">⌨️ Пиши по-английски: переключи клавиатуру на EN. Автоисправление лучше выключить — так ты увидишь свои ошибки.</div>
    <textarea id="tx" class="en" autocomplete="off" autocorrect="off" autocapitalize="sentences" spellcheck="false" placeholder="Write here…">${esc(prev ? prev.text : '')}</textarea><p id="wcount" class="muted"></p>
    <button class="btn g" id="sv">Готово — проверить</button></div><div id="res"></div>`, false);
  const tx = document.getElementById('tx'), wcEl = document.getElementById('wcount');
  const up = () => { const n = wc(tx.value); wcEl.innerHTML = `📏 ${plural(n, 'слово', 'слова', 'слов')}${n < t.min_words ? ` — ещё ${t.min_words - n}` : n > t.max_words ? ' — многовато' : ' ✅'}${CYR.test(tx.value) ? ' · ⚠️ есть русские буквы — переключи клавиатуру' : ''}`; };
  tx.oninput = up; up();
  document.getElementById('sv').onclick = () => {
    const text = tx.value.trim(); if (wc(text) < 1) return toast('Сначала напиши текст');
    if (wc(text) < t.min_words && !confirm(`Пока слов: ${wc(text)}, а нужно минимум ${t.min_words}. Всё равно проверить?`)) return;
    document.getElementById('sv').disabled=true; tx.oninput=()=>{up();document.getElementById('sv').disabled=false;document.getElementById('res').textContent='';}; const ch = autoChecks(text, t); const hints = ruHints(text); const rec = { id: x.id, lv: p.pos.lv, prompt: t.prompt_ru, text, words: wc(text), at: Date.now(), checks: ch.filter(c => !c[0]).map(c => c[1]) };
    p.writing = p.writing.filter(w => w.id !== x.id); p.writing.push(rec); logRes('write', ch.filter(c => c[0]).length, ch.length); finishTask(x); save();
    document.getElementById('res').innerHTML = `<div class="card"><h3>🔎 Простая автоматическая проверка</h3><p class="muted">Приложение проверяет только форму (длина, большие буквы, точки) и несколько частых ошибок. Полностью оценить грамматику и смысл оно не может: даже если всё ✅, ошибки могут остаться. Сравни свой текст с образцом ниже или покажи взрослому.</p>
      ${ch.map(c => `<div>${c[0] ? '✅' : '⚠️'} ${esc(c[1])}</div>`).join('')}${hints.length ? `<h3 style="margin-top:12px">🔍 Возможно, здесь ошибка — проверь</h3>${hints.map(m => `<div>• ${esc(m)}</div>`).join('')}` : ''}</div>
      <div class="card"><h3>☑️ Проверь себя сам</h3>${t.checklist_ru.map((c, i) => `<label style="display:block;margin:6px 0"><input type="checkbox"> ${esc(c)}</label>`).join('')}</div>
      <div class="card"><h3>⭐ Образец ответа</h3><p class="en" style="font-size:18px;white-space:pre-line">${esc(t.model_en)}</p><button class="btn sm light" data-say="${esc(t.model_en)}">🔊 Послушать</button><p class="muted" style="white-space:pre-line">${esc(t.model_ru)}</p><p class="muted">Это только один из возможных ответов. Твой может быть другим и тоже правильным.</p></div>
      <div class="card"><h3>⚠️ Частые ошибки</h3>${t.mistakes_ru.map(m => `<p>• ${esc(m)}</p>`).join('')}</div>
      <p class="muted">Можешь исправить текст и нажать «Готово» ещё раз.</p><button class="btn g" onclick="EP.home()">К плану на сегодня</button>`;
    document.getElementById('res').scrollIntoView({ behavior: 'smooth' });
  };
}

// ---------- говорение ----------
let mediaRec = null, activePlayback=null, recordingPending=false;
function stopRecording(){if(mediaRec && mediaRec.state==='recording')mediaRec.stop(); if(activePlayback){activePlayback.pause();URL.revokeObjectURL(activePlayback.src);activePlayback=null;}}
window.addEventListener('pagehide',stopRecording);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopRecording();});
async function recToggle(btn, key) {
  if (mediaRec && mediaRec.state === 'recording') { mediaRec.stop(); return; }
  if(!window.isSecureContext)return toast('Для записи нужен HTTPS. Пока можно повторять вслух без записи.');
  if (!navigator.mediaDevices || !window.MediaRecorder) return toast('Запись не поддерживается в этом браузере');
  if(recordingPending)return;recordingPending=true;let stream;
  try {
    stream=await navigator.mediaDevices.getUserMedia({audio:true});
    if(!btn.isConnected || document.hidden){stream.getTracks().forEach(t=>t.stop());return;}
    stopRecording(); stopSay(); const recorder=new MediaRecorder(stream), chunks=[];mediaRec=recorder;
    recorder.ondataavailable=e=>chunks.push(e.data);
    recorder.onstop=async()=>{stream.getTracks().forEach(t=>t.stop());if(mediaRec===recorder)mediaRec=null;
      btn.classList.remove('rec');btn.textContent='🎙️ Записать ещё раз';
      try{const blob=new Blob(chunks,{type:recorder.mimeType||'audio/webm'});if(!blob.size)throw Error();await REC.put(key,blob);if(btn.isConnected)btn.parentNode.querySelector('.playrec').style.display='';}
      catch(e){toast('Не удалось сохранить запись. Проверь свободное место.');}};
    recorder.start();btn.classList.add('rec');btn.textContent='⏹️ Стоп';
  } catch(e){if(stream)stream.getTracks().forEach(t=>t.stop());toast('Нет доступа к микрофону. Разреши микрофон в настройках браузера.');}finally{recordingPending=false;}
}
async function recPlay(key){try{const b=await REC.get(key);if(!b)return toast('Записи пока нет');stopRecording();stopSay();const a=activePlayback=new Audio(URL.createObjectURL(b));a.onended=()=>{URL.revokeObjectURL(a.src);if(activePlayback===a)activePlayback=null;};await a.play();}catch(e){toast('Не удалось воспроизвести запись.');}}
function recBlock(key) { return `<div style="margin:8px 0"><button class="btn sm r" onclick="EP.rec(this,'${key}')">🎙️ Записать себя</button><button class="btn sm light playrec" style="display:none" onclick="EP.playRec('${key}')">▶️ Послушать себя</button></div>`; }
const SR0 = null; const srOn = () => false; // выключено, пока взрослый не разрешит
function srCheck(target, el) {
  const SR = SR0; if (!srOn()) return;
  stopSay(); const r = new SR(); let got = false; r.lang = 'en-US'; r.maxAlternatives = 1; el.textContent = '🎧 Слушаю… говори'; try { r.start(); } catch (e) { return; }
  r.onend = () => { if (!got && /Слушаю/.test(el.textContent)) el.textContent = 'Ничего не слышно. Попробуй ещё раз.'; };
  r.onresult = e => { got = true; const heard = e.results[0][0].transcript; const tw = norm(target).replace(/[,.!?]/g, '').split(' '), hw = new Set(norm(heard).replace(/[,.!?]/g, '').split(' ')); const hit = tw.filter(w => hw.has(w)).length; el.innerHTML = `Компьютер услышал: <b class="en">${esc(heard)}</b><br>Совпало слов: ${hit} из ${tw.length} (примерно)`; };
  r.onerror = () => { el.textContent = 'Не удалось распознать. Попробуй ещё раз ближе к микрофону.'; };
}
function runSpeak(x) {
  const SR = srOn(); const p = P(); const t = week(p).speaking[x.i]; const source=week(p).source; const audioId=p.legacyAudio && +source ? x.id.replace(/^([1-5])-\d+-/, p.pos.lv+'-'+source+'-') : 'v2-'+x.id; const base = `rec:${p.id}:${audioId}`;
  const note = `<p class="muted">🔒 Записи хранятся только на этом устройстве. ${SR ? 'Кнопка «Проверить» показывает, какие слова узнал компьютер; это не оценка произношения. Для неё браузер может отправить голос на сервер Google или Apple.' : ''}</p>`;
  let h = hdr('Говорение');
  if (t.type === 'answer') {
    h += `<div class="card"><h2>🗣️ Ответь на вопросы</h2>${t.tip_ru ? `<div class="kbhint">💡 ${esc(t.tip_ru)}</div>` : ''}</div>` + t.questions.map((q, i) => `<div class="card"><p><span class="en" style="font-size:20px">${esc(q.q)}</span> <button class="spk" data-say="${esc(q.q)}">🔊</button><br><span class="muted">${esc(q.ru)}</span></p>
      ${recBlock(base + ':' + i)}<details><summary>Пример ответа</summary><p class="en">${esc(q.sample)} ${spk(q.sample, { sm: 1 })}</p></details></div>`).join('');
  } else {
    const sents = SPLIT(t.text).map(q => q.trim()).filter(Boolean);
    h += `<div class="card"><h2>🗣️ ${t.type === 'shadow' ? 'Повторяй за диктором' : 'Читаем вслух'}</h2>${t.tip_ru ? `<div class="kbhint">💡 ${esc(t.tip_ru)}</div>` : ''}
      <div class="en" style="font-size:20px;line-height:1.8">${sents.map(s => `<div style="margin:6px 0">${esc(s)} ${spk(s, { sm: 1 })}</div>`).join('')}</div>
      <p class="muted">${esc(t.ru || '')}</p><button class="btn sm light" data-say="${esc(t.text)}">🔊 Послушать весь текст</button>
      <p><b>1.</b> Послушай каждое предложение. <b>2.</b> Повтори вслух. <b>3.</b> Запиши себя и послушай.</p>${recBlock(base + ':0')}
      ${SR ? `<button class="btn sm light" id="srb">🎯 Проверить (примерно)</button><div id="srr" class="muted"></div>` : ''}</div>`;
  }
  h += note + `<button class="btn g" id="dn">Готово ✅</button>`;
  render(h, false);
  if (SR && t.type !== 'answer') document.getElementById('srb').onclick = () => srCheck(t.text, document.getElementById('srr'));
  Promise.all((t.type === 'answer' ? t.questions.map((q, i) => base + ':' + i) : [base + ':0']).map(k => REC.get(k).then(b => [k, b]))).then(L => L.forEach(([k, b]) => { if (b) { const el = [...document.querySelectorAll('.playrec')].find(e => e.getAttribute('onclick').includes(k)); if (el) el.style.display = ''; } })).catch(() => {});
  document.getElementById('dn').onclick = () => { if (mediaRec && mediaRec.state === 'recording') mediaRec.stop(); logRes('speak', 1, 1); p.speak = (p.speak || 0) + 1; finishTask(x); home(); toast('🎤 Отлично! Говорение засчитано'); };
}

// ---------- тест недели / проверка уровня ----------
function runTest(x) {
  const p = P(); const L = lvData(p.pos.lv); const big = p.pos.w === nWeeks(p.pos.lv); const Ws = big ? L.weeks : [week(p)];
  const pool = levelWords(p.pos.lv); const perWeek=Ws.map(W=>shuf(W.words));const words = big ? shuf(perWeek.map(a=>a[0]).concat(shuf(perWeek.flatMap(a=>a.slice(1))).slice(0,10-Ws.length))) : perWeek[0].slice(0,8); const Q = []; const lv = p.pos.lv;
  words.forEach((w, i) => Q.push(Object.assign(wordQ(w, i % 2 ? 'en' : 'ru', pool, lv), { tag: 'слова', sec: 'words' })));
  // В конце уровня: по одному новому вопросу с выбором и одному переводу за каждую из пяти недель.
  const reserved = W => {
    const g=W.exam.grammar, write=g.filter(q=>q.type==='write')[W.week%2];
    return [g.filter(q=>q.type==='choice' && q.g!==write.g).slice(-1)[0],write];
  };
  const G = big ? shuf(shuf(Ws.slice(0,-1)).slice(0,4).concat(week(p)).flatMap(reserved)) : shuf(week(p).exam.grammar.filter(q=> !reserved(week(p)).includes(q)));
  G.forEach(q => { const g = Ws.flatMap(W => W.grammar).find(v => v.id === q.g); const W=Ws.find(w=>w.exam.grammar.includes(q)); Q.push(Object.assign(gramQ(g, q, `item:${lv}:${W.week}:g:x:${W.exam.grammar.indexOf(q)}`), { gt: g, tag: 'грамматика', sec: 'grammar' })); });
  const LQ = big ? shuf(shuf(Ws.slice(0,-1)).slice(0,4).concat(week(p)).map(W=>W.exam.listening[3])) : week(p).exam.listening.slice(0, 3);
  LQ.forEach(it => {const W=Ws.find(w=>w.exam.listening.includes(it));Q.push(Object.assign(listenQ(it), { k:`item:${lv}:${W.week}:l:x:${W.exam.listening.indexOf(it)}`,tag: 'аудирование', sec: 'listen' }));});
  const r = big ? L.final : week(p).exam.reading;
  Q.push(...(big ? r.qs : shuf(r.qs).slice(0,3)).map((q,i)=>Object.assign(readQuestion(r,q),{k:`item:${lv}:${p.pos.w}:r:${big?'f':'x'}:${r.qs.indexOf(q)}`,tag:'чтение',sec:'read'})));
  const sec = {};
  render(hdr(big ? 'Проверка уровня' : 'Тест недели') + `<div class="card"><h2>🏆 ${big ? 'Проверка уровня' : 'Тест недели ' + p.pos.w}</h2><p>${plural(Q.length, 'вопрос', 'вопроса', 'вопросов')}: слова, грамматика, аудирование, чтение. Вопросы по изученным темам. Просто покажи, что помнишь.</p></div><button class="btn g" id="go">Начать</button>`, false);
  document.getElementById('go').onclick = () => {
    render(hdr('Тест') + '<div id="qa"></div>', false);
    quiz(document.getElementById('qa'), Q, (ok, n) => {
      const pct = Math.round(ok / n * 100); p.tests[`${p.pos.lv}-${p.pos.w}`] = { ok, n, pct, sec, at: Date.now(), big };
      Object.entries(sec).forEach(([s, v]) => logRes(s, v[0], v[1]));
      let advice = '';
      const at = { lv, w: p.pos.w }; delete p.adapt;
      if (big && pct < 85) { p.adapt = Object.assign({ kind: 'level', msg: `📋 Проверка уровня: ${pct}%. ${pct < 60 ? 'Лучше пройти этот уровень ещё раз: на следующем будет труднее.' : 'Можно идти дальше или пройти уровень ещё раз для уверенности.'}` }, at); advice = '<p>На главном экране можно выбрать: пройти уровень ещё раз или идти дальше.</p>'; }
      else if (big) { advice = lv < 5 ? `<p>🎓 Отличный результат! Дальше откроется уровень «${esc(META.levels[lv + 1].name)}».</p>` : '<p>🎓 Поздравляем: все уровни пройдены!</p>'; p.badges.lvup = p.badges.lvup || ymd(); }
      else if (pct < 60) { p.adapt = Object.assign({ kind: 'week', msg: `💡 В тесте ${pct}%. Предлагаю повторить эту неделю: так будет легче запомнить слова и правила.` }, at); advice = '<p>Совет: повторить неделю ещё раз — на главном экране есть кнопка.</p>'; }
      finishTask(x, pct); save();
      render(hdr('Тест') + resultCard(big ? 'Проверка уровня' : 'Тест недели', ok, n, `<table>${Object.entries(sec).map(([s, v]) => `<tr><td>${{ words: 'Слова', grammar: 'Грамматика', listen: 'Аудирование', read: 'Чтение' }[s]}</td><td><b>${v[0]}/${v[1]}</b></td></tr>`).join('')}</table>${advice}`), false);
    }, { repeat: false, onAns: (q, right) => { const v = sec[q.sec] = sec[q.sec] || [0, 0]; v[1]++; if (right) v[0]++; if (q.k && q.k.startsWith('w:')) srsHit(q.k,right); else if(q.k)trackItem(q,right);  } });
  };
}

// ---------- прогресс ----------
const SK = { words: 'Слова', review: 'Повторение', spell: 'Правописание', grammar: 'Грамматика', listen: 'Аудирование', read: 'Чтение', write: 'Письмо', speak: 'Говорение' };
function skillStats(p, days = 3650) { const from = addDays(ymd(), 1-days); const t = {}; Object.entries(p.log).forEach(([d, e]) => { if (d < from) return; Object.entries(e.by || {}).forEach(([s, v]) => { const x = t[s] = t[s] || [0, 0]; x[0] += v[0]; x[1] += v[1]; }); }); return t; }
function calendar(p) {
  let h = '<div class="cal">' + ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'].map(d => `<b class="muted center" style="font-size:12px">${d}</b>`).join('');
  const today = new Date(); const start = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 34); const wd = (start.getDay() + 6) % 7; start.setDate(start.getDate() - wd);
  for (let i = 0; i < 42; i++) { const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i); const k = ymd(d.getTime()); if (d > today && i % 7 === 0) break; h += `<span class="${p.days[k] || (p.log[k] && p.log[k].n) ? 'on' : ''} ${k === ymd() ? 'today' : ''}">${d.getDate()}</span>`; }
  return h + '</div>';
}
function progress() {
  const p = P(); TAB = 'progress'; const st = skillStats(p); const mins7 = [...Array(7)].reduce((a, _, i) => a + ((p.log[addDays(ymd(), -i)] || {}).mins || 0), 0);
  render(`<h1>📈 Мой прогресс</h1><div class="card"><div class="grid2"><div class="kpi">🔥<b>${streak(p)}</b>${plural(streak(p), 'день', 'дня', 'дней').replace(/^\d+ /, '')} подряд</div><div class="kpi">📚<b>${wordsKnown(p)}</b>слов в изучении</div><div class="kpi">⏱️<b>${Math.round(mins7)}</b>минут за 7 дней</div><div class="kpi">🎓<b>${esc(META.levels[p.pos.lv].name)}</b>неделя ${p.pos.w}/${nWeeks(p.pos.lv)}</div></div></div>
  <div class="card"><h3>📅 Календарь занятий</h3>${calendar(p)}</div>
  <div class="card"><h3>🎯 Навыки</h3>${Object.keys(SK).filter(s => st[s] && s !== 'write' && s !== 'speak').map(s => { const [a, b] = st[s]; const pc = Math.round(a / b * 100); return `<div>${SK[s]} <span class="muted">${a}/${b}</span><div class="prog"><i style="width:${pc}%;background:${pc >= 80 ? 'var(--g)' : pc >= 60 ? 'var(--y)' : 'var(--r)'}"></i></div></div>`; }).join('') || '<p class="muted">Пока нет данных — начни с плана на сегодня!</p>'}<p class="muted">✍️ Текстов написано: ${p.writing.length} · 🎤 Записей голоса: ${p.speak || 0}</p></div>
  <div class="card"><h3>🏅 Значки</h3>${BADGES.map(b => `<span class="badge ${p.badges[b[0]] ? '' : 'off'}"><b>${b[1]}</b>${b[2]}</span>`).join('')}</div>
  <div class="card"><h3>🏆 Тесты</h3>${Object.entries(p.tests).map(([k, t]) => { const [lv, w] = k.split('-'); return `<div>${esc(META.levels[lv].name)}, ${t.big ? 'проверка уровня' : 'неделя ' + w}: <b>${t.pct}%</b> <span class="muted">${new Date(t.at).toLocaleDateString('ru-RU')}</span></div>`; }).join('') || '<p class="muted">Тест недели будет на 7-й день.</p>'}</div>`);
}
function reviewTab() { const p = P(); TAB = 'review'; const due = dueItems(p); const weak = Object.entries(p.srs).filter(([, e]) => e.miss > 0).sort((a, b) => b[1].miss - a[1].miss).slice(0, 15);
  render(`<h1>🔁 Повторение</h1><div class="card center"><div class="big">${due.length}</div><p>${plural(due.length, 'карточка ждёт', 'карточки ждут', 'карточек ждут').replace(/^\d+ /, '')} повторения сегодня</p><button class="btn g" onclick="EP.reviewNow()" ${due.length ? '' : 'disabled'}>Повторить сейчас</button></div>
  <div class="card"><h3>😬 Трудные слова и вопросы</h3>${weak.map(([k, e]) => { const it = getItem(k); if (!it) return ''; return it.w ? `<div><b class="en">${esc(it.w.en)}</b> — ${esc(it.w.ru)} <span class="muted">ошибок: ${e.miss}</span></div>` : `<div>${esc(it.g.title_ru)} <span class="muted">ошибок: ${e.miss}</span></div>`; }).join('') || '<p class="muted">Пока нет — так держать!</p>'}</div>
  <p class="muted">Как это работает: после верных ответов слово возвращается всё реже — через 1, 2, 4, 7, 15 и 30 дней. После ошибки — уже завтра.</p>`); }

// ---------- ещё / родители ----------
function more() {
  parentOK=false; TAB = 'more';
  render(`<h1>⚙️ Ещё</h1><button class="task" onclick="EP.parent()"><span class="ic">👨‍👩‍👧</span><span>Для родителей<small>Время, ответы, сильные и слабые стороны, настройки</small></span></button>
  <button class="task" onclick="EP.pickScreen()"><span class="ic">👥</span><span>Сменить ученика<small>${plural(S.profiles.length, 'профиль', 'профиля', 'профилей')}</small></span></button>
  <button class="task" onclick="EP.abcList()"><span class="ic">🔡</span><span>Буквы и звуки<small>Алфавит и трудные английские звуки</small></span></button>
  <button class="task" onclick="EP.about()"><span class="ic">ℹ️</span><span>О приложении<small>Где хранятся данные, уровни, официальные материалы Eiken</small></span></button>`);
}
function about() {
  render(hdr('О приложении', 'EP.tab(\'more\')') + `<div class="card"><h3>🔒 Данные</h3><p>Прогресс хранится <b>в этом браузере на этом устройстве</b>. Приложение не просит фамилии, почту или телефоны. Записи голоса никогда не отправляются.</p><p>${SYNC.on() ? '<b>Отправка прогресса взрослому включена.</b> ' : 'Отправка прогресса сейчас <b>выключена</b>. '}Если взрослый вводит код в разделе «Для родителей», приложение отправляет имя, возраст, уровень, время занятий, результаты, ошибки и письменные работы на домашний компьютер того взрослого, который дал код. Отключить отправку и удалить отправленное можно там же.</p><p> При размещении на GitHub Pages действует обычное правило: хостинг видит обычные технические данные посещения (например, IP-адрес).</p><p>Резервная копия содержит тексты и профили, но не PIN и не аудиозаписи. Храните её в безопасном месте. Если очистить данные браузера или сменить устройство, прогресс пропадёт. На iPhone и iPad Safari может стереть его и сам, если сайт не открывали 7 дней, — добавьте приложение на экран «Домой». И раз в неделю сохраняйте <b>резервную копию</b> (Для родителей → Резервная копия).</p></div>
  <div class="card"><h3>🎓 Уровни</h3><p>Соответствие уровням Eiken и CEFR — <b>только ориентир</b>. Приложение не связано с организаторами экзаменов и не гарантирует сдачу экзаменов или официальный уровень.</p>${[1, 2, 3, 4, 5].map(l => `<div><b>${esc(META.levels[l].name)}</b> — ${esc(META.levels[l].guide)}</div>`).join('')}</div>
  <div class="card"><h3>📦 Что есть в приложении</h3><table><tr><th>Уровень</th><th>Недель</th><th>Слов</th><th>Грамматика</th><th>Тексты</th><th>Аудио</th><th>Письмо / речь</th></tr>${[1, 2, 3, 4, 5].filter(l => LV[l]).map(l => { const W = LV[l].weeks; const c = f => W.reduce((a, w) => a + f(w), 0); return `<tr><td>${esc(META.levels[l].name)}</td><td>${W.length}</td><td>${c(w => w.words.length)}</td><td>${c(w => w.grammar.length)} тем · ${c(w => w.grammar.reduce((a, g) => a + g.qs.length, 0))} упр.</td><td>${c(w => w.reading.length)}</td><td>${c(w => w.listening.reduce((a, s) => a + s.items.length, 0))}</td><td>${c(w => w.writing.length)} / ${c(w => w.speaking.length)}</td></tr>`; }).join('')}</table><p class="muted">Каждая неделя: 6 учебных дней + тест недели с новыми заданиями. В конце последней недели — проверка уровня. Все тексты и задания написаны специально для этого приложения.</p></div>
  <div class="card"><h3>📝 Официальные задания Eiken</h3><p>Если ребёнок готовится к экзамену Eiken, на официальном сайте есть бесплатные задания прошлых лет с аудио (сайт на японском, задания на английском). Мы не копируем их в приложение из-за авторских прав.</p><a class="btn light" href="${META.eikenLink}" target="_blank" rel="noopener">Открыть сайт Eiken</a></div>
  <div class="card"><h3>🔊 Озвучка и микрофон</h3><p>Английские слова озвучивает голос вашего устройства (бесплатно, без интернета на многих устройствах). Если звука нет: проверьте громкость и беззвучный режим, затем — есть ли английский голос. iPhone/iPad: Настройки → Универсальный доступ → Устный контент → Голоса → Английский. Android: Настройки → Специальные возможности → Синтез речи → Google → Английский. Запись можно прослушать и сравнить с образцом. Приложение не оценивает произношение.</p></div>
  <p class="muted center">English Path · все тексты и задания оригинальные · бесплатно</p>`);
}
let parentOK = false;
function parent() {
  if (!S.pin) return render(hdr('Для родителей', 'EP.tab(\'more\')') + `<div class="card"><p>Придумайте PIN-код из 4 цифр, чтобы ребёнок случайно не изменил настройки.</p><input class="txt" id="pin" type="password" inputmode="numeric" maxlength="4" placeholder="••••"><button class="btn" id="ok">Сохранить</button><p class="muted">PIN защищает от случайных изменений, а не от доступа к данным устройства.</p></div>`, false) || (document.getElementById('ok').onclick = () => { const v = document.getElementById('pin').value; if (!/^\d{4}$/.test(v)) return toast('Нужно 4 цифры'); S.pin = v; save(); parentOK = true; parentHome(); });
  if (parentOK) return parentHome();
  render(hdr('Для родителей', 'EP.tab(\'more\')') + `<div class="card"><p>Введите PIN</p><input class="txt" id="pin" inputmode="numeric" maxlength="4" type="password"><button class="btn" id="ok">Войти</button><button class="btn sm gray" onclick="EP.forgotPin()">Не помню PIN</button></div>`, false);
  const go = () => { if (document.getElementById('pin').value === S.pin) { parentOK = true; parentHome(); } else toast('Неверный PIN'); };
  document.getElementById('ok').onclick = go; document.getElementById('pin').onkeydown = e => { if (e.key === 'Enter') go(); };
}
function parentHome() {
  const body = S.profiles.map(p => {
    const st = skillStats(p, 30); const arr = Object.entries(st).filter(([s, v]) => v[1] >= 8 && SK[s] && s !== 'speak' && s !== 'write').map(([s, v]) => [s, v[0] / v[1]]).sort((a, b) => b[1] - a[1]);
    const days7 = [...Array(7)].map((_, i) => addDays(ymd(), -6 + i)); const mins = days7.map(d => (p.log[d] || {}).mins || 0); const mx = Math.max(10, ...mins);
    const acc = Object.keys(st).filter(s=>s!=='write' && s!=='speak').map(s=>st[s]).reduce((a, v) => [a[0] + v[0], a[1] + v[1]], [0, 0]);
    return `<div class="card"><h2>${p.ava} ${esc(p.name)} <span class="muted">${p.age} лет</span></h2>
    <div class="grid2"><div class="kpi">Уровень<b>${esc(META.levels[p.pos.lv].name)}</b>неделя ${p.pos.w}, день ${p.pos.d}</div><div class="kpi">Дней подряд<b>${streak(p)}</b>&nbsp;</div><div class="kpi">Правильно (30 дн.)<b>${acc[1] ? Math.round(acc[0] / acc[1] * 100) + '%' : '—'}</b>${acc[1]} ответов</div><div class="kpi">Слов в изучении<b>${wordsKnown(p)}</b>&nbsp;</div></div>
    <h3>⏱️ Минуты за 7 дней</h3><div style="display:flex;gap:4px;align-items:flex-end;height:90px">${mins.map((m, i) => `<div style="flex:1;text-align:center"><div style="background:var(--b);border-radius:6px 6px 0 0;height:${m / mx * 70}px"></div><small class="muted">${days7[i].slice(8)}<br>${Math.round(m)}</small></div>`).join('')}</div>
    <h3>🎯 Навыки (30 дней)</h3><table>${Object.keys(SK).filter(s => st[s]).map(s => `<tr><td>${SK[s]}</td><td>${s === 'speak' ? plural(st[s][1], 'раз', 'раза', 'раз') : s === 'write' ? plural(p.writing.filter(w=>ymd(w.at)>=addDays(ymd(),-29)).length, 'текст', 'текста', 'текстов') : st[s][0] + '/' + st[s][1]}</td><td><b>${s === 'speak' ? '—' : s === 'write' ? 'проверка формы' : Math.round(st[s][0] / st[s][1] * 100) + '%'}</b></td></tr>`).join('') || '<tr><td class="muted">Пока нет данных</td></tr>'}</table>
    ${arr.length >= 2 ? `<p>💪 Сильная сторона: <b>${SK[arr[0][0]]}</b> · 🧩 Нужно подтянуть: <b>${SK[arr[arr.length - 1][0]]}</b></p>` : '<p class="muted">Сильные и слабые стороны появятся, когда будет больше ответов.</p>'}
    ${(() => { const c = {}; Object.entries(p.srs).forEach(([k, e]) => { if (!(k[0] === 'g' || k.includes(':g:x:')) || !e.miss) return; const it = getItem(k); if (it) c[it.g.title_ru] = (c[it.g.title_ru] || 0) + e.miss; }); const L = Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 3); return L.length ? `<p>📐 Трудные темы: ${L.map(([t, n]) => `${esc(t)} <span class="muted">(ошибок: ${n})</span>`).join('; ')}</p>` : ''; })()}
    <h3>🏆 Тесты</h3>${Object.entries(p.tests).map(([k, t]) => { const [lv, w] = k.split('-'); return `<div>${esc(META.levels[lv].name)} ${t.big ? '(проверка уровня)' : 'нед. ' + w}: <b>${t.pct}%</b> ${Object.entries(t.sec || {}).map(([s, v]) => `<span class="pill">${({ words: 'слова', grammar: 'грамм.', listen: 'аудир.', read: 'чтение' })[s]} ${v[0]}/${v[1]}</span>`).join('')}</div>`; }).join('') || '<p class="muted">Ещё не было</p>'}
    <details><summary>✍️ Тексты ребёнка (${p.writing.length})</summary>${p.writing.slice().reverse().map(w => `<div class="card" style="background:#f7f9ff"><p class="muted">${new Date(w.at).toLocaleDateString('ru-RU')} · ${esc(w.prompt)}</p><p class="en">${esc(w.text)}</p>${w.checks.length ? `<p class="muted">⚠️ ${w.checks.map(esc).join(' · ')}</p>` : ''}</div>`).join('') || '<p class="muted">Пока нет</p>'}</details>
    <details><summary>⚙️ Настройки ученика</summary>
      <p>Минут в день: <span class="seg">${[10, 20, 30, 45].map(m => `<button class="${p.mins === m ? 'on' : ''}" onclick="EP.setMins('${p.id}',${m})">${m}</button>`).join('')}</span></p>
      <p>Уровень: <span class="seg">${[1, 2, 3, 4, 5].map(l => `<button class="${p.pos.lv === l ? 'on' : ''}" onclick="EP.setLv('${p.id}',${l})">${esc(META.levels[l].name)}</button>`).join('')}</span></p>
      <p>Неделя: <span class="seg">${[...Array(nWeeks(p.pos.lv))].map((_, i) => `<button class="${p.pos.w === i + 1 ? 'on' : ''}" onclick="EP.setWk('${p.id}',${i + 1})">${i + 1}</button>`).join('')}</span></p>
      <button class="btn sm light" onclick="EP.rename('${p.id}')">Переименовать</button><button class="btn sm r" onclick="EP.delP('${p.id}')">Удалить профиль</button></details></div>`;
  }).join('');
  render(hdr('Для родителей', 'EP.tab(\'more\')') + body + SYNC.card() + `<div class="card"><h2>💾 Резервная копия</h2><p>Восстановить прогресс можно только из резервной копии: отправка взрослому её не заменяет. Сохраняйте копию раз в неделю — её можно перенести на другое устройство. Записи голоса в копию не входят.</p>
    <button class="btn" onclick="EP.backup()">⬇️ Скачать файл копии</button><button class="btn light" onclick="EP.copyBackup()">📋 Скопировать как текст</button>
    <label class="btn light" style="cursor:pointer">⬆️ Восстановить из файла<input type="file" accept=".json,application/json" id="restoreF" style="display:none"></label>
    <details><summary>Восстановить из текста</summary><textarea id="restoreT" placeholder="Вставьте текст копии"></textarea><button class="btn sm" onclick="EP.restoreText()">Восстановить</button></details></div>
    ${SR0 ? `<div class="card"><h3>🎯 Проверка речи</h3><p>Показывает, какие слова узнал браузер. Для этого браузер может отправлять голос ребёнка на серверы Google или Apple. По умолчанию выключено.</p><button class="btn sm light" onclick="EP.toggleSR()">${S.sr ? 'Выключить' : 'Разрешить'}</button></div>` : ''}
    <div class="card"><h3>🔒 PIN</h3><button class="btn sm light" onclick="EP.changePin()">Изменить PIN</button></div>`, false);
  document.getElementById('restoreF').onchange = e => { const f = e.target.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => restore(r.result); r.readAsText(f); };
}
function backupText() { return JSON.stringify({ app: 'english-path', v: 2, at: new Date().toISOString(), data: Object.assign({},S,{pin:null,sr:false}) }); }
function restore(txt) {
  try { const o = JSON.parse(txt); if (o.app !== 'english-path' || !o.data || !Array.isArray(o.data.profiles)) throw 0; if (!confirm(`Восстановить копию от ${new Date(o.at).toLocaleString('ru-RU')}? Текущие данные на этом устройстве будут заменены.`)) return; const dict=v=>v&&typeof v==='object'&&!Array.isArray(v);
    const pair=v=>Array.isArray(v)&&v.length===2&&v.every(n=>Number.isFinite(n)&&n>=0);
    const valid=p=>dict(p)&&typeof p.name==='string'&&dict(p.pos)&&Number.isInteger(p.pos.lv)&&Number.isInteger(p.pos.w)&&Number.isInteger(p.pos.d)&&[p.done,p.log,p.srs,p.days,p.badges,p.tests].every(dict)&&Object.values(p.done).every(x=>x===true||Number.isFinite(x))&&Object.values(p.log).every(x=>dict(x)&&Number.isFinite(x.mins)&&dict(x.by)&&Object.values(x.by).every(pair))&&Object.values(p.srs).every(x=>dict(x)&&Number.isFinite(x.miss)&&Number.isFinite(x.box)&&typeof x.due==='string')&&Array.isArray(p.writing)&&p.writing.every(x=>dict(x)&&typeof x.text==='string'&&typeof x.id==='string'&&Array.isArray(x.checks))&&Object.entries(p.tests).every(([k,x])=>/^[1-5]-[1-7]$/.test(k)&&dict(x)&&Number.isFinite(x.pct)&&Object.values(x.sec||{}).every(pair))&&(!p.adapt||dict(p.adapt)&&Number.isInteger(p.adapt.lv)&&Number.isInteger(p.adapt.w));
    if(!o.data.profiles.length||!o.data.profiles.every(valid)||new Set(o.data.profiles.map(p=>p.id)).size!==o.data.profiles.length)throw 0;
    const ok = o.data.profiles.every(p => p && typeof p.id === 'string' && /^[\w-]+$/.test(p.id) && p.pos && lvData(p.pos.lv) && p.srs && p.log && p.done && p.days && p.tests && Array.isArray(p.writing) && p.badges); if (!ok) throw 0; o.data.profiles.forEach(p => { p.pos.w = Math.min(Math.max(1, +p.pos.w || 1), nWeeks(p.pos.lv)); p.pos.d = Math.min(7, Math.max(1, +p.pos.d || 1)); p.age = +p.age || 9; p.mins = +p.mins || 20; if (!AV.includes(p.ava)) p.ava = '🐱'; }); migrate(o.data); o.data.pin=S.pin; o.data.sr = false; localStorage.setItem(KEY,JSON.stringify(o.data)); S = o.data; S.pin = /^\d{4}$/.test(S.pin) ? S.pin : null; save(); toast('✅ Восстановлено'); parentHome(); }
  catch (e) { toast('Это не файл копии English Path'); }
}

function goTo(p, lv, w) { const n = nWeeks(lv); Object.keys(p.done).forEach(k => { const [a, b] = k.split('-').map(Number); if (a === lv && b >= w && b <= n) delete p.done[k]; }); p.pos = { lv, w, d: 1 }; delete p.fin; delete p.doneOn; delete p.adapt; save(); }

// ---------- буквы и звуки ----------
function abcList() { render(hdr('Буквы и звуки', "EP.tab('more')") + EP_ABC.map((L, i) => `<button class="task" onclick="EP.abcRun(${i})"><span class="ic">${L.kind === 'snd' ? '👂' : '🔡'}</span><span>${esc(L.t)}<small>${L.items.map(q => esc(q.l || q.a)).join(', ')}</small></span></button>`).join(''), false); }
function runAbc(x) {
  const L = EP_ABC[x.i]; const back = x.free ? 'EP.abcList()' : 'EP.home()'; let i = 0; const letters = EP_ABC.filter(q => q.kind === 'abc').flatMap(q => q.items.map(t => t.l)).filter((v, j, a) => a.indexOf(v) === j);
  const card = () => {
    if (i >= L.items.length) return test(); const q = L.items[i]; const last = i + 1 >= L.items.length;
    const body = L.kind === 'snd' ? `<p>${esc(L.tip)}</p><div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><div class="card" style="background:#f4f7ff"><div class="big en">${esc(q.a)}</div>${spk(q.a)}<p class="muted">${esc(q.ar)}</p></div><div class="card" style="background:#fff6d6"><div class="big en">${esc(q.b)}</div>${spk(q.b)}<p class="muted">${esc(q.br)}</p></div></div><p class="muted">Послушай оба слова и повтори вслух.</p>`
      : `<div class="big en" style="font-size:64px">${L.kind === 'abc' ? esc(q.l + ' ' + q.l.toLowerCase()) : esc(q.l)}</div>${L.kind === 'abc' ? spk(q.l) : ''}<div style="font-size:46px">${q.e}</div><p style="font-size:24px"><b class="en">${esc(q.w)}</b> ${spk(q.w, { sm: 1 })} — ${esc(q.ru)}</p><div class="kbhint">💡 ${esc(q.tip)}</div>`;
    render(hdr(L.t, back) + `<div class="prog"><i style="width:${i / L.items.length * 100}%"></i></div><div class="card center">${body}</div><button class="btn" id="nx">${last ? 'Проверим себя ›' : 'Дальше ›'}</button>`, false);
    speak(L.kind === 'snd' ? q.a : L.kind === 'abc' ? q.l + '. ' + q.w : q.w); document.getElementById('nx').onclick = () => { i++; card(); };
  };
  const test = () => {
    const Q = L.kind === 'snd' ? shuf(L.items.concat(L.items.slice(0, 3))).map(q => { const a = Math.random() < .5; const w = a ? q.a : q.b; return { html: spk(w, { big: 1 }), hint: 'Какое слово ты слышишь?', opts: [q.a, q.b], a: a ? 0 : 1, why: `${q.a} — ${q.ar}; ${q.b} — ${q.br}`, auto: () => speak(w) }; })
      : L.kind === 'cmb' ? shuf(L.items).map(q => { const o = shuf(L.items.filter(t => t !== q)).slice(0, 3).concat(q).map(t => t.l); return { html: `${q.e} <span class="en">${esc(q.w.replace(q.l, '__'))}</span> ${spk(q.w)}`, hint: 'Каких букв не хватает?', opts: o, a: 3, why: `${q.w} — ${q.ru}. ${q.tip}`, auto: () => speak(q.w) }; })
        : shuf(L.items).map((q, j) => { const o = shuf(letters.filter(t => t !== q.l)).slice(0, 3).concat(q.l); return j % 2 ? { html: `<span class="en" style="font-size:44px">${q.l}</span>`, hint: 'Найди такую же маленькую букву', opts: o.map(t => t.toLowerCase()), a: 3, why: q.tip, say: q.l } : { html: spk(q.l, { big: 1 }), hint: 'Какую букву ты слышишь?', opts: o, a: 3, why: q.tip, auto: () => speak(q.l) }; })
          .concat(shuf(L.items).slice(0, 3).map(q => { const o = shuf(letters.filter(t => t !== q.l && !(q.l === 'C' && t === 'K') && !(q.l === 'K' && t === 'C') && !(q.l === 'G' && t === 'J') && !(q.l === 'J' && t === 'G'))).slice(0, 3).concat(q.l); return { html: `${q.e} ${spk(q.w)}`, hint: q.l === 'X' ? 'Какая буква в конце слова?' : 'С какой буквы начинается слово?', opts: o, a: 3, why: `${q.w} — ${q.ru}`, auto: () => speak(q.w) }; }));
    render(hdr(L.t, back) + '<div id="qa"></div>', false);
    quiz(document.getElementById('qa'), Q, (ok, n) => { logRes('listen', ok, n); if (x.free) logTime(Date.now() - T0); else finishTask(x, Math.round(ok / n * 100)); render(hdr('Буквы и звуки', back) + resultCard(L.t, ok, n).replace('Ошибки вернутся в повторении.', 'Урок можно повторить: «Ещё» → «Буквы и звуки».').replace('ошибки вернутся в повторении, и ты их запомнишь.', 'урок можно повторить: «Ещё» → «Буквы и звуки».').replace('EP.home()', back), false); });
  };
  card();
}

// ---------- отправка прогресса взрослому (выключена, пока взрослый не введёт код) ----------
const SYNC = {
  K: 'ep-sync-v1', t: 0, busy: false, wait: 0,
  url: () => location.protocol === 'http:' ? `http://${location.hostname}:8771/ep/v1` : META.syncUrl,
  get() { try { return JSON.parse(localStorage.getItem(this.K)) || {}; } catch (e) { return {}; } },
  set(o) { try { localStorage.setItem(this.K, JSON.stringify(o)); } catch (e) {} },
  on() { return !!this.get().code; },
  data() {
    const from = addDays(ymd(), -119);
    return S.profiles.slice(0, 10).map(p => ({
      id: p.id, name: p.name, ava: p.ava, age: +p.age || 0, created: p.created || '', pos: { lv: p.pos.lv, w: p.pos.w, d: p.pos.d }, fin: !!p.fin, mins: p.mins || 20, known: wordsKnown(p),
      log: Object.keys(p.log).filter(d => d >= from).reduce((o, d) => { const e = p.log[d]; o[d] = { mins: e.mins || 0, ok: e.ok || 0, n: e.n || 0, by: e.by || {} }; return o; }, {}),
      days: Object.keys(p.days).sort().slice(-400), tests: Object.keys(p.tests).reduce((o, k) => { const t = p.tests[k]; o[k] = { ok: t.ok || 0, n: t.n || 0, pct: t.pct || 0, at: t.at || 0, big: !!t.big, sec: t.sec || {} }; return o; }, {}),
      weak: Object.entries(p.srs).filter(([, e]) => e.miss > 0).sort((a, b) => b[1].miss - a[1].miss).slice(0, 30).map(([k, e]) => { const it = getItem(k); return it && (it.w ? { t: it.w.en, ru: it.w.ru, miss: e.miss } : { t: it.g.title_ru, ru: '', miss: e.miss }); }).filter(Boolean),
      writing: p.writing.slice(-200).map(w => ({ id: String(w.id || ''), at: w.at || 0, prompt: w.prompt || '', text: w.text.slice(0, 6000), words: w.words || 0, checks: w.checks || [] }))
    }));
  },
  post(path, o) { const c = window.AbortController ? new AbortController() : null; const t = c && setTimeout(() => c.abort(), 20000); return fetch(this.url() + path, { method: 'POST', body: JSON.stringify(o), signal: c ? c.signal : undefined, credentials: 'omit', referrerPolicy: 'no-referrer' }).then(r => { clearTimeout(t); return r.status; }, () => { clearTimeout(t); return 0; }); },
  soon(ms) { if (!this.on()) return; clearTimeout(this.t); this.t = setTimeout(() => this.send(), ms || 8000); },
  // Отправляем снимок целиком: если интернета не было, следующий снимок всё догонит
  async send(force) {
    let c = this.get(); if (!c.code) return 0; if (this.busy) { this.soon(); return 0; } if (!force && c.err === 403 && Date.now() - c.tried < DAY) return 403;
    const profiles = this.data(); const body = JSON.stringify(profiles); if (!force && body === this.last) return 200;
    this.busy = true; const st = await this.post('/progress', { code: c.code, device: c.dev, profiles }); this.busy = false;
    c = this.get(); if (!c.code) return 0; c.tried = Date.now(); if (st === 200) { this.last = body; c.sent = Date.now(); delete c.err; this.wait = 0; } else c.err = st || -1; this.set(c);
    if (st !== 200 && st !== 403 && st !== 400) { this.wait = Math.min(1800e3, (this.wait || 15e3) * 2); this.soon(this.wait); }
    return st;
  },
  card() {
    const c = this.get(); const err = { '403': 'Код больше не действует. Попросите новый.', '409': 'Слишком много устройств с этим кодом.', '400': 'Не удалось передать данные. Сообщите взрослому, который дал код.' }[c.err] || 'Нет связи. Приложение попробует ещё раз само.';
    const what = '<p class="muted">Отправляются: имя, возраст, уровень, время занятий, результаты, ошибки и письменные работы. Записи голоса и PIN не отправляются. Данные приходят на домашний компьютер взрослого, который дал код.</p>';
    return `<div class="card"><h2>👀 Показывать прогресс взрослому</h2>${c.code ? `<p>✅ <b>Отправка включена</b> для всех учеников на этом устройстве.</p><p id="syst">${c.err ? '⚠️ ' + err : ''} ${c.sent ? 'Последняя отправка: ' + new Date(c.sent).toLocaleString('ru-RU') : 'Ещё не отправлялось.'}</p>${what}<button class="btn sm" onclick="EP.syncNow()">Отправить сейчас</button><button class="btn sm light" onclick="EP.syncOff()">Отключить и удалить отправленное</button>`
      : `<p>Если родственник дал вам код, он сможет видеть, как идут занятия. Без кода ничего не отправляется.</p>${what}<input class="txt en" id="syc" maxlength="20" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="XXXX-XXXX-XXXX"><button class="btn" onclick="EP.syncOn()">Разрешаю, включить отправку</button>`}</div>`;
  }
};
window.addEventListener('online', () => SYNC.soon(1000));
document.addEventListener('visibilitychange', () => { if (document.hidden) SYNC.send(); });

// ---------- API для кнопок ----------
window.EP = {
  home, tab: t => { TAB = t; ({ today: home, progress, review: reviewTab, more })[t](); }, pick: id => { S.cur = id; save(); home(); }, pickScreen: pick, onboard: () => { OB = null; onboard(0); },
  ob: (k, v, step) => { if (k === 'ava' || step === 0) { const nm = document.getElementById('nm'); if (nm) OB.name = nm.value.trim(); } OB[k] = (k === 'age' || k === 'mins') ? +v : v; OB._keep = true; onboard(step); },
  obNext: s => { const nm = document.getElementById('nm'); if (nm) { OB.name = nm.value.trim(); if (!OB.name) return toast('Напиши, как тебя называть'); } OB._keep = true; onboard(s); },
  placement, finishOb, setObLv: l => { OB.lv = l; document.querySelectorAll('.seg button').forEach((b, i) => b.classList.toggle('on', i + 1 === l)); document.querySelector('.btn.g').setAttribute('onclick', `EP.finishOb(${l})`); },
  run: id => { const x = findTask(id); if (!x) return home(); T0 = Date.now(); ({ words: runWords, review: runReview, abc: runAbc, spell: runSpell, grammar: runGrammar, gmix: runGmix, listen: runListen, read: runRead, write: runWrite, speak: runSpeak, test: runTest })[x.k](x); },
  nextDay: () => { const p = P(); if (!dayComplete(p)) return; delete p.adapt; advance(p); home(); toast('🚀 Новый день открыт!'); },
  hush: stopSay, abcList, abcRun: i => { T0 = Date.now(); runAbc({ k: 'abc', i, free: 1 }); },
  reviewNow: () => { T0 = Date.now(); runReview(null); }, rec: recToggle, playRec: recPlay,
  repeatWeek: () => { const p = P(); const a = p.adapt || p.pos; goTo(p, a.lv, a.w); home(); },
  repeatLevel: () => { const p = P(); const a = p.adapt || p.pos; goTo(p, a.lv, 1); home(); },
  dismissAdapt: () => { const p=P(); delete p.adapt; if (p.doneOn || dayComplete(p)) advance(p);save();home(); }, parent, about,
  setMins: (id, m) => { S.profiles.find(p => p.id === id).mins = m; save(); parentHome(); },
  setLv: (id, l) => { const p = S.profiles.find(p => p.id === id); if (!confirm(`Перевести на уровень «${META.levels[l].name}» с первой недели?`)) return; goTo(p, l, 1); parentHome(); },
  setWk: (id, w) => { const p = S.profiles.find(p => p.id === id); if (!confirm(`Начать неделю ${w} с первого дня?`)) return; goTo(p, p.pos.lv, w); parentHome(); },
  toggleSR: () => { S.sr = !S.sr; save(); parentHome(); },
  forgotPin: () => { const a = 12 + Math.floor(Math.random() * 7), b = 6 + Math.floor(Math.random() * 4); const v = prompt(`Вопрос для взрослых: ${a} × ${b} = ?`); if (v == null) return; if (+v === a * b) { S.pin = null; save(); parent(); } else toast('Неверно'); },
  rename: id => { const p = S.profiles.find(p => p.id === id); const v = prompt('Новое имя', p.name); if (v && v.trim()) { p.name = v.trim().slice(0, 16); save(); parentHome(); } },
  delP: id => { const p = S.profiles.find(p => p.id === id); if (!confirm(`Удалить профиль «${p.name}» и весь его прогресс? Это нельзя отменить (если нет резервной копии).`)) return; S.profiles = S.profiles.filter(x => x.id !== id); if (S.cur === id) S.cur = S.profiles[0] ? S.profiles[0].id : null; REC.clear(`rec:${id}:`).catch(() => {}); save(); S.profiles.length ? parentHome() : start(); },
  backup: () => { S.backupAt = Date.now(); save(); const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backupText()], { type: 'application/json' })); a.download = `english-path-backup-${ymd()}.json`; document.body.appendChild(a); a.click(); a.remove(); },
  copyBackup: () => { S.backupAt = Date.now(); save(); const t = backupText(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => toast('📋 Скопировано — сохраните текст в заметках или отправьте себе')).catch(() => { prompt('Скопируйте текст:', t); }); },
  syncOn: async () => { const code = document.getElementById('syc').value.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code.length !== 12) return toast('В коде 12 букв и цифр'); toast('Проверяем код…');
    const st = await SYNC.post('/check', { code }); if (st !== 200) return toast(st === 403 ? 'Код не подошёл. Проверьте буквы и цифры' : st === 429 ? 'Слишком много попыток. Подождите 15 минут' : 'Нет связи. Попробуйте позже');
    const r = new Uint8Array(12); crypto.getRandomValues(r); SYNC.last = null; SYNC.set({ code, dev: Array.from(r, b => b.toString(16).padStart(2, '0')).join('') }); const ok = await SYNC.send(true); if (parentOK && document.getElementById('syc')) parentHome(); toast(ok === 200 ? '✅ Отправка включена' : 'Отправка включена, но пока нет связи'); },
  syncNow: async () => { const st = await SYNC.send(true); if (parentOK && document.getElementById('syst')) parentHome(); toast(st === 200 ? '✅ Отправлено' : 'Не получилось. Попробуем ещё раз позже'); },
  syncOff: async () => { if (SYNC.busy) return toast('Идёт отправка. Попробуйте через несколько секунд'); if (!confirm('Отключить отправку и удалить уже отправленные с этого устройства данные? Прогресс на устройстве останется.')) return; clearTimeout(SYNC.t); SYNC.busy = true; const c = SYNC.get(); const st = await SYNC.post('/forget', { code: c.code, device: c.dev }); SYNC.busy = false; if (st !== 200 && st !== 403) return toast('Нет связи. Отключить с удалением можно, когда появится интернет'); clearTimeout(SYNC.t); localStorage.removeItem(SYNC.K); parentHome(); toast('Отправка отключена'); },
  restoreText: () => restore(document.getElementById('restoreT').value),
  changePin: () => { const v = prompt('Новый PIN (4 цифры)'); if (v && /^\d{4}$/.test(v)) { S.pin = v; save(); toast('PIN изменён'); } }
};

if (!LV[5] || !LV[5].final || !window.EP_ABC) { app.textContent='Загрузились не все уроки. Проверь интернет и обнови страницу.'; return; }
const legacy=S.curriculum!==2 && S.profiles.length>0; migrate(S); if(legacy)save(); start(); SYNC.soon(3000);
})();
