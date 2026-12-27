'use strict';
{
// ---- 保存（この端末の中だけ） ----
const KEY = 'yumehiroi-proto-v1';
const $ = id => document.getElementById(id);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const at = (date, time) => { const [y, m, d] = date.split('-').map(Number), [h, i] = time.split(':').map(Number); return new Date(y, m - 1, d, h, i); };

// 見本の開催日: 第2日曜日
function secondSunday(after) {
  for (let k = 0; ; k++) {
    const d = new Date(after.getFullYear(), after.getMonth() + k, 1);
    d.setDate(8 + (7 - d.getDay()) % 7);
    if (d > after) return iso(d);
  }
}
const sample = () => ({
  // 会は何回分でも持てる。返事(rsvp)と人数(guests)は会ごとに残す
  evs: [{ id: 'e1', auto: true, date: secondSunday(new Date()), start: '09:30', end: '10:30', place: '駅前ひろば、時計の下', bring: '飲みもの、軍手。トングと袋は貸します', after: '近くでお茶（来られる人だけ）', rsvp: null,
    guests: [{ id: 'g1', name: 'さくらさん親子', n: 3 }, { id: 'g2', name: '商店街のけんさん', n: 1 }, { id: 'g3', name: '電話でお返事の方', n: 2 }] }],
  dreams: [
    { id: 'd1', text: '小さなカフェを開いて、朝の散歩の人に寄ってもらいたい', help: '試し焼きのお菓子の感想がほしい', name: 'みなと', c: 4 },
    { id: 'd2', text: '子どもも大人もいっしょに習える、書道の教室をやってみたい', help: '', name: 'すみれ', c: 2 },
    { id: 'd3', text: '知り合いを10人ふやして、このまちをもっと好きになりたい', help: 'おすすめの場所を教えてほしい', name: '', c: 5 }],
  photos: [{ id: 'p1', art: 'bags', text: '集めたゴミ袋が3つ。その横で、トングを持った3人が並んでいる絵' }, { id: 'p2', art: 'tea', text: '丸いテーブルに、湯気の立つお茶が4つとおせんべいがある絵' }],
  cheers: {}, big: false, draft: {}, janChecked: true
});
let S = sample(), restored = false;
try {
  const j = JSON.parse(localStorage.getItem(KEY));
  // 会を1つしか持てなかった最初の版の内容を、そのまま引きつぐ
  if (j && j.ev && !j.evs) { j.evs = [{ id: 'e1', ...j.ev, rsvp: j.rsvp || null, guests: j.guests || [] }]; delete j.ev; delete j.rsvp; delete j.guests; }
  // 最初の版で「次の回」を作り、見本の1月10日の会が上書きされた端末にだけ、1回かぎり戻す
  if (j && j.evs?.length && !j.janChecked) {
    j.janChecked = true;
    const jan = { ...sample().evs[0], id: 'jan10', date: '2027-01-10' }; delete jan.auto;
    const kept = j.evs.some(e => e.auto || e.date.startsWith('2027-01') || e.guests.some(g => /^g[123]$/.test(g.id)));
    if (!kept && at(jan.date, jan.end) > new Date()) { j.evs.push(jan); restored = true; }
  }
  if (j && j.evs?.length) S = Object.assign(sample(), j);
} catch {}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); return true; } catch { return false; } }
const over = e => at(e.date, e.end) < new Date();
if (S.evs.length === 1 && S.evs[0].auto && over(S.evs[0])) { S.evs[0].date = secondSunday(new Date()); S.evs[0].rsvp = null; }
const sorted = () => S.evs.sort((a, b) => (a.date + a.start).localeCompare(b.date + b.start));
const nearest = () => sorted().find(e => !over(e)) || S.evs[S.evs.length - 1];
let cur = nearest().id;                       // いま表示している会
const E = () => S.evs.find(e => e.id === cur) || nearest();

// ---- 道具 ----
function el(tag, props = {}, ...kids) { const e = document.createElement(tag); for (const k in props) k.includes('-') ? e.setAttribute(k, props[k]) : e[k] = props[k]; e.append(...kids); return e; }
let tt; function say(m) { clearTimeout(tt); $('toast').textContent = m; tt = setTimeout(() => $('toast').textContent = '', 5000); }
let yes; function ask(m, f) { $('ask-t').textContent = m; yes = f; $('ask').showModal(); }
$('ask-no').onclick = () => $('ask').close();
$('ask-yes').onclick = () => { $('ask').close(); yes(); };
const clock = t => { const [h, m] = t.split(':').map(Number); return m ? `${h}時${m}分` : `${h}時`; };
const day = d => { const x = at(d, '12:00'); return `${x.getMonth() + 1}月${x.getDate()}日 ${'日月火水木金土'[x.getDay()]}曜日`; };
const hours = e => `${clock(e.start)}から${clock(e.end)}`;

// ---- 描画 ----
function tally() {
  const { rsvp: r, guests } = E(), n = r ? r.n : 0;
  return { go: guests.reduce((s, g) => s + g.n, 0) + (r?.a === 'go' ? n : 0), maybe: r?.a === 'maybe' ? n : 0, tea: r && r.a !== 'no' && r.tea ? n : 0 };
}
function lineText() {
  const e = E();
  return ['【夢拾い】つぎのご案内', `日時：${day(e.date)} ${hours(e)}`, `集合：${e.place}`, e.bring && `持ち物：${e.bring}`, e.after && `終わったら：${e.after}`, '', '申し込みなしでも大丈夫です。', '途中から来ても、途中で帰ってもかまいません。'].filter((x, i) => x || i === 5).join('\n');
}
const ANS = { go: '行くよ', maybe: 'たぶん', no: '休む' };
function chips(id, list) {
  $(id).hidden = !list.length;
  $(id).replaceChildren(...list.map(e => {
    const b = el('button', { type: 'button', 'aria-pressed': e.id === E().id }, day(e.date), el('small', {}, over(e) ? '終わりました' : e.rsvp ? ANS[e.rsvp.a] : `${clock(e.start)}から`));
    b.dataset.e = e.id; b.onclick = () => { show(e.id); document.querySelector(`#${id} [data-e="${e.id}"]`)?.focus(); };
    return b;
  }));
}
function show(id) { cur = id; F.forEach(k => delete S.draft['e-' + k]); fill(); draw(); }
function draw() {
  const e = E(), r = e.rsvp, t = tally(), done = over(e), up = sorted().filter(x => !over(x));
  chips('pick', up.length > 1 ? up : []); chips('hpick', S.evs);
  $('hwhich').textContent = `${day(e.date)}の会${done ? '（終わりました）' : ''}`;
  $('delev').hidden = S.evs.length < 2;
  $('when').replaceChildren(day(e.date), el('span', {}, hours(e)));
  $('h-next').textContent = done ? '前回の夢拾い（終わりました）' : e === up[0] ? 'つぎの夢拾い' : 'そのあとの夢拾い';
  $('facts').replaceChildren(...[['集合', e.place], ['持ち物', e.bring], ['終わったら', e.after]].filter(x => x[1]).map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, b))));
  $('q').textContent = done ? '次の日にちは、決まりしだいここに出ます' : '来られそうですか？';
  document.querySelectorAll('.ans button').forEach(b => { b.hidden = done; b.setAttribute('aria-pressed', r?.a === b.dataset.a); });
  $('more').hidden = done || !r || r.a === 'no';
  $('num').textContent = `${r?.n || 1}人`; $('tea').checked = !!r?.tea; $('tea').closest('label').hidden = !e.after;
  $('count').hidden = done;
  $('count').textContent = `いま${t.go}人が「行くよ」` + (t.maybe ? `、${t.maybe}人が「たぶん」` : '') + 'と言っています';

  $('dreams').replaceChildren(...S.dreams.map(d => {
    const on = !!S.cheers[d.id];
    const b = el('button', { type: 'button', 'aria-pressed': on, 'aria-label': `「${d.text}」を応援する。いま${d.c + on}人` }, `応援する ${d.c + on}`);
    b.dataset.k = d.id;
    b.onclick = () => { on ? delete S.cheers[d.id] : S.cheers[d.id] = true; save(); draw(); document.querySelector(`[data-k="${d.id}"]`)?.focus(); say(on ? '応援を取り消しました' : '応援しました'); };
    const li = el('li', {}, el('p', { className: 't' }, d.text));
    if (d.help) li.append(el('p', {}, `知りたい・手伝ってほしい：${d.help}`));
    const acts = el('div', {}, b);
    if (d.mine) acts.append(del(`「${d.text}」のカード`, () => { S.dreams = S.dreams.filter(x => x !== d); }, 'h-dream'));
    li.append(el('div', { className: 'foot' }, el('span', { className: 'soft' }, d.name || '名前なし'), acts));
    return li;
  }));

  $('photos').replaceChildren(...S.photos.map(p => {
    const li = el('li');
    if (p.src) li.append(el('img', { src: p.src, alt: '' })); else li.innerHTML = ART[p.art] || '';
    const f = el('div', { className: 'foot' }, el('p', {}, p.text));
    if (p.src) f.append(del('この写真', () => { S.photos = S.photos.filter(x => x !== p); }, 'h-album'));
    li.append(f); return li;
  }));

  $('tally').replaceChildren(...[['行くよ', t.go], ['たぶん', t.maybe], ['お茶も', t.tea]].map(([a, b]) => el('div', {}, el('dt', {}, a), el('dd', {}, `${b}人`))));
  $('guests').replaceChildren(...e.guests.map(g => el('li', {}, `${g.name}　${g.n}人`, del(`${g.name}の分`, () => { e.guests = e.guests.filter(x => x !== g); }, 'h-host'))));
  $('line').value = lineText();
  $('share').href = 'https://line.me/R/share?text=' + encodeURIComponent(lineText());
  document.documentElement.classList.toggle('big', S.big); $('big').setAttribute('aria-pressed', S.big);
}
function del(what, f, back) {
  return el('button', { type: 'button', 'aria-label': `${what}を消す`, onclick: () => ask(`${what}を消しますか？`, () => { f(); save(); draw(); $(back).focus(); say('消しました'); }) }, '消す');
}
const P = (x, c, s) => `<circle cx="${x}" cy="82" r="17" fill="#f3c9a5"/><path d="M${x - 18} 80a18 18 0 0 1 36 0q-18-10-36 0z" fill="${s}"/><path d="M${x - 24} 172v-46q0-24 24-24t24 24v46z" fill="${c}"/><path d="M${x + 26} 118l14 56M${x + 31} 118l3 56" stroke="#7e97a3" stroke-width="4"/><path d="M${x - 5} 86q5 5 10 0" stroke="#5c3a20" stroke-width="2.5" fill="none"/>`;
const bag = x => `<path d="M${x} 204q-8-46 16-54l-6-12h22l-6 12q26 8 18 54z" fill="#fff"/><path d="M${x + 32} 204q12-30-6-54 26 8 18 54z" fill="#d5e4e8"/><path d="M${x + 8} 150h28" stroke="#d8432b" stroke-width="4"/>`;
const cup = (x, y, c) => `<path d="M${x} ${y}h44l-6 34h-32z" fill="${c}"/><ellipse cx="${x + 22}" cy="${y}" rx="22" ry="6" fill="#8fae52"/><path d="M${x + 16} ${y - 12}q-7-9 0-17t0-15M${x + 29} ${y - 12}q-7-9 0-17t0-15" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const ART = {
  bags: `<svg viewBox="0 0 360 240" aria-hidden="true"><path fill="#a9ddea" d="M0 0h360v240H0z"/><circle cx="300" cy="50" r="24" fill="#fff6d6"/><path fill="#8cc3a3" d="M0 132q90-40 180-14t180-10v132H0z"/><path fill="#e8dcc6" d="M0 170h360v70H0z"/>${P(50, '#d8432b', '#3c2b22')}${P(124, '#ffc928', '#8a8f92')}${P(198, '#2f7f93', '#5c3a20')}${bag(238)}${bag(276)}${bag(306)}</svg>`,
  tea: `<svg viewBox="0 0 360 240" aria-hidden="true"><path fill="#e98a6e" d="M0 0h360v240H0z"/><ellipse cx="180" cy="168" rx="168" ry="74" fill="#8e5a3a"/><ellipse cx="180" cy="158" rx="168" ry="74" fill="#c98d5e"/>${cup(84, 118, '#fff')}${cup(232, 118, '#a9ddea')}${cup(58, 164, '#ffd65c')}${cup(256, 164, '#fff')}<ellipse cx="180" cy="176" rx="52" ry="20" fill="#fff"/><ellipse cx="164" cy="170" rx="20" ry="9" fill="#d99a4a"/><ellipse cx="196" cy="172" rx="20" ry="9" fill="#e6ad5e"/><ellipse cx="180" cy="164" rx="20" ry="9" fill="#eebc72"/></svg>`
};

// ---- つぎ ----
document.querySelectorAll('.ans button').forEach(b => b.onclick = () => {
  const a = b.dataset.a, same = E().rsvp?.a === a;
  E().rsvp = same ? null : { a, n: E().rsvp?.n || 1, tea: E().rsvp?.tea || false };
  save(); draw();
  say(same ? '返事を取り消しました' : { go: '「行くよ」にしました。会えるのが楽しみです', maybe: '「たぶん」にしました。決まらなくても大丈夫です', no: 'またの機会に、ぜひ' }[a]);
});
const bump = k => { E().rsvp.n = Math.min(20, Math.max(1, E().rsvp.n + k)); save(); draw(); };
$('minus').onclick = () => bump(-1); $('plus').onclick = () => bump(1);
$('tea').onchange = e => { E().rsvp.tea = e.target.checked; save(); draw(); };
$('big').onclick = () => { S.big = !S.big; save(); draw(); };

// ---- 夢カード ----
const SEEDS = ['最近、「ちょっとやってみたいな」と思ったことは？', 'これまでに「また来たい」と思った集まりは、何がよかった？', '子どものころ、何になりたかった？', 'このまちで、好きな場所はどこ？', '1日お休みがふえたら、何をする？', '最近、だれかにしてもらってうれしかったことは？'];
let si = 0; const seed = () => $('seed').textContent = SEEDS[si++ % SEEDS.length];
seed(); $('reseed').onclick = seed;
$('df').onsubmit = e => {
  e.preventDefault(); const text = $('d-text').value.trim(); if (!text) return;
  S.dreams.unshift({ id: uid(), text, help: $('d-help').value.trim(), name: $('d-name').value.trim(), c: 0, mine: true });
  clear('df'); $('dbox').open = false; save(); draw(); $('h-dream').focus(); say('夢カードを貼りました');
};

// ---- アルバム（縮小して保存。撮影場所などの情報は残らない） ----
$('pf').onsubmit = async e => {
  e.preventDefault(); const f = $('p-file').files[0], text = $('p-text').value.trim(); if (!f || !text) return;
  try {
    const url = URL.createObjectURL(f), im = new Image(); im.src = url; await im.decode();
    const k = Math.min(1, 900 / Math.max(im.naturalWidth, im.naturalHeight)), c = el('canvas', { width: Math.round(im.naturalWidth * k), height: Math.round(im.naturalHeight * k) });
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
    S.photos.unshift({ id: uid(), src: c.toDataURL('image/jpeg', .75), text });
  } catch { return say('この写真は読み込めませんでした。別の写真で試してください'); }
  if (!save()) { S.photos.shift(); return say('保存できる量をこえました。前の写真を消してから試してください'); }
  clear('pf'); save(); $('pbox').open = false; draw(); $('h-album').focus(); say('アルバムに入れました');
};

// ---- 世話役 ----
$('gf').onsubmit = e => {
  e.preventDefault(); const name = $('g-name').value.trim(), n = Math.floor(+$('g-n').value); if (!name || !(n > 0)) return;
  E().guests.push({ id: uid(), name, n }); clear('gf'); save(); draw(); $('g-name').focus(); say(`${name}、${n}人を入れました`);
};
$('copy').onclick = async () => {
  try { await navigator.clipboard.writeText(lineText()); say('コピーしました。LINEに貼り付けてください'); }
  catch { $('line').focus(); $('line').select(); say('文面を選びました。長押ししてコピーしてください'); }
};
const F = ['date', 'start', 'end', 'place', 'bring', 'after'];
const fill = () => F.forEach(k => $('e-' + k).value = E()[k]);
$('ef').onsubmit = e => {
  e.preventDefault(); const v = Object.fromEntries(F.map(k => [k, $('e-' + k).value.trim()]));
  if (v.end <= v.start) { $('e-end').focus(); return say('おわりの時間を、はじまりより後にしてください'); }
  Object.assign(E(), v); delete E().auto; F.forEach(k => delete S.draft['e-' + k]); save(); draw(); $('ebox').open = false; $('h-host').focus(); say('案内を直しました');
};
$('newev').onclick = () => {
  const last = sorted()[S.evs.length - 1], { place, bring, after, start, end } = last;
  const e = { id: uid(), date: secondSunday(new Date(Math.max(Date.now(), +at(last.date, last.end)))), start, end, place, bring, after, rsvp: null, guests: [] };
  S.evs.push(e); show(e.id); save();
  $('ebox').open = true; $('e-date').focus(); say(`${day(e.date)}の会を追加しました。前の会も残っています`);
};
$('delev').onclick = () => ask(`${day(E().date)}の会を、返事と人数もいっしょに消しますか？`, () => {
  S.evs = S.evs.filter(x => x.id !== cur); show(nearest().id); save(); $('h-host').focus(); say('会を消しました。ほかの会は残っています');
});
$('reset').onclick = () => ask('書いたことや写真をすべて消して、見本の状態に戻しますか？', () => { const big = S.big; S = sample(); S.big = big; cur = nearest().id; save(); document.querySelectorAll('form').forEach(f => f.reset()); fill(); draw(); $('h-host').focus(); say('見本の状態に戻しました'); });

// ---- 書きかけを残す ----
function clear(id) { $(id).querySelectorAll('[id]').forEach(i => delete S.draft[i.id]); $(id).reset(); }
fill();
if (S.draft.ev !== cur) F.forEach(k => delete S.draft['e-' + k]);
for (const k in S.draft) if ($(k)) $(k).value = S.draft[k];
document.addEventListener('input', e => { if (e.target.closest('form') && !/file|checkbox/.test(e.target.type)) { S.draft[e.target.id] = e.target.value; S.draft.ev = cur; save(); } });

// ---- 画面の切りかえ ----
const VIEWS = ['next', 'dream', 'album', 'host'];
function route(first) {
  const v = VIEWS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'next';
  VIEWS.forEach(x => $('v-' + x).hidden = x !== v);
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (first !== true) { scrollTo(0, 0); $('h-' + v).focus({ preventScroll: true }); }
}
addEventListener('hashchange', route);
draw(); route(true);
if (restored) { save(); say('消えていた1月10日の会を戻しました'); }

// ---- PWA ----
if (window.top === window && 'serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  $('install').hidden = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  let p; addEventListener('beforeinstallprompt', e => { e.preventDefault(); p = e; $('addapp').hidden = false; });
  $('addapp').onclick = async () => { await p?.prompt(); $('addapp').hidden = true; };
  addEventListener('appinstalled', () => $('install').hidden = true);
}
}
