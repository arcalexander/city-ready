// The local pages (data/places/<id>.json) and the page on cyberattacks (data/cyber.json).
// Both open on the same board: what usually keeps running, what slows down and what can stop when the
// computers behind a service are attacked. Every word a reader sees is in the data files, apart from the
// headings below. Each page carries its own sources, numbered and listed at its foot.
import { D } from './data.js';

// The three things that happen to a service, best first. The mark is a shape, so it never rests on color.
export const VERDICT = { runs: 'Usually keeps running', slows: 'Slower, by hand', stops: 'Can stop for days' };
const SHAPE = {
  runs: '<circle cx="10" cy="10" r="8.2" class="vf"/>',
  slows: '<circle cx="10" cy="10" r="8.2"/><path d="M10 1.8a8.2 8.2 0 0 0 0 16.4z" class="vf"/>',
  stops: '<circle cx="10" cy="10" r="8.2"/><path d="M4.2 15.8 15.8 4.2"/>'
};
const mark = k => `<svg class="vmark" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${SHAPE[k]}</svg>`;

// Every source id named anywhere on a page.
function citesOf(o, acc = new Set()) {
  if (Array.isArray(o)) o.forEach(x => citesOf(x, acc));
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) { if (k === 'cites') v.forEach(c => acc.add(c)); else if (k !== 'sources') citesOf(v, acc); }
  return acc;
}
// The page's own sources, newest first, then the ones it shares with the rest of the site.
export function sourceList(page) {
  const own = page.sources || [], mine = new Set(own.map(s => s.id));
  return [...own, ...[...citesOf(page)].filter(id => !mine.has(id) && D.sources[id]).map(id => ({ ...D.sources[id], date: '' }))];
}
export const newestSource = page => (page.sources || []).map(s => s.date || '').filter(d => d.length === 10).sort().pop() || '';

export function makeLocal({ esc, ext, longDate, monthYear }) {
  // A phone number in the text can be tapped. 911 is left alone on purpose: nobody should dial it by accident.
  const say = t => esc(t).replace(/\b(\d{3})-(\d{3})-(\d{4})\b/g, (m, a, b, c) => `<a class="tel" href="tel:+1${a}${b}${c}">${m}</a>`);
  const dated = d => (!d ? '' : d.length === 10 ? longDate(d) : d.length === 7 ? monthYear(d) : esc(d));

  // One page's writer: `ref` prints the numbers of the sources behind a line.
  function writer(page) {
    const list = sourceList(page), no = new Map(list.map((s, i) => [s.id, i + 1]));
    const ref = ids => {
      const l = [...new Set(ids || [])].filter(id => no.has(id)).sort((a, b) => no.get(a) - no.get(b));
      return l.length ? `&#160;<span class="refs${l.length > 6 ? ' many' : ''}">${l.map(id => { const s = list[no.get(id) - 1]; return `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer" title="${esc(s.publisher)}: ${esc(s.title)}" aria-label="Source ${no.get(id)}: ${esc(s.publisher)}">${no.get(id)}</a>`; }).join('<span aria-hidden="true">, </span>')}</span>` : '';
    };
    const how = ids => {
      const l = (ids || []).map(id => D.actionById[id]).filter(Boolean);
      return l.length ? `<span class="how noprint">On this site: ${l.map(a => `<a href="#/action/${esc(a.id)}">${esc(a.title)}</a>`).join('; ')}</span>` : '';
    };
    const words = l => `${l.lead ? `<b>${say(l.lead)}</b>` : ''}${l.lead && l.text ? ' ' : ''}${say(l.text)}${ref(l.cites)}`;
    const lines = (a, cls = 'plain') => `<ul class="${cls}">${(a || []).map(l => `<li>${words(l)}${how(l.actions)}</li>`).join('')}</ul>`;
    const sources = `<section class="srcs" id="sources"><h2>Sources</h2>
      <p class="small">Newest first. Each was opened on ${longDate(page.checked)}, or on the date given beside it.</p>
      <ol class="cites">${list.map(s => `<li>${esc(s.publisher)}: ${ext(s.url, s.title)}${s.date ? `, ${dated(s.date)}` : ''}${s.checked && s.checked !== page.checked ? ` <span class="small">(checked ${longDate(s.checked)})</span>` : ''}</li>`).join('')}</ol></section>`;
    return { ref, how, words, lines, sources };
  }

  const board = (services, title) => `<div class="board"><h2>${esc(title)}</h2>
    ${Object.entries(VERDICT).map(([k, name]) => { const l = services.filter(s => s.expect === k); return l.length ? `<div class="bgroup"><h3>${mark(k)}${name}</h3><ul>${l.map(s => `<li><a href="#svc-${esc(s.id)}" data-jump="svc-${esc(s.id)}">${esc(s.name)}</a><span>${esc(s.line)}</span></li>`).join('')}</ul></div>` : ''; }).join('')}
    <p class="bnote">This is our reading of past attacks, not a promise.<span class="noprint"> Choose a line for what to do.</span></p></div>`;

  // `h` is the heading level, which depends on the page.
  const service = (s, W, h) => `<section class="svc" id="svc-${esc(s.id)}"><div class="svchead"><${h}>${esc(s.name)}</${h}><p class="verdict">${mark(s.expect)}${VERDICT[s.expect]}</p></div>
    <p class="you"><b>What to do.</b> ${say(s.you)}</p>
    <dl>${[['Who runs it', s.runs], ['What an attack does', s.attack], ['The backup', s.backup]].filter(x => x[1]).map(([t, v]) => `<div><dt>${t}</dt><dd>${say(v)}</dd></div>`).join('')}</dl>
    <p class="svcsrc">Sources${W.ref(s.cites)}</p></section>`;

  const steps = (list, W, h) => `<div class="hours">${list.map(p => `<section><${h}>${esc(p.name)}</${h}>${W.lines(p.lines)}</section>`).join('')}</div>`;

  // Links down the page: a line under the opener on a phone, the side rail on a desktop.
  const jumps = l => l.map(([id, t]) => `<a href="#${id}" data-jump="${id}">${esc(t)}</a>`);
  const rail = (list, here) => `<aside class="rail" aria-label="On this page"><div class="sticky">
      <div class="block jump"><h2>On this page</h2><ul>${jumps(list).map(x => `<li>${x}</li>`).join('')}</ul></div>
      <div class="block noprint"><button class="btn sec" data-cmd="print">Print this page</button></div>
      <div class="block"><h2>More like this</h2><ul>${[['cyber', D.cyber && D.cyber.title, '#/cyber'], ...D.places.map(p => [p.id, p.name, `#/place/${p.id}`])].filter(([id, t]) => t && id !== here).map(([, t, h]) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`).join('')}</ul></div>
    </div></aside>`;
  const opener = (page, kicker, title, services, boardTitle) => {
    const n = newestSource(page);
    return `<header class="opener plopen"><div class="in"><div class="text"><p class="kicker">${kicker}</p><h1>${esc(title)}</h1><p class="lead">${esc(page.lead)}</p>
      <p class="small">Checked ${longDate(page.checked)}.${n ? ` The newest source is from ${longDate(n)}.` : ''}${page.private_note ? ` <b>${esc(page.private_note)}</b>` : ''}</p></div>
      ${board(services, boardTitle)}</div></header>`;
  };
  const jumpline = list => `<p class="jumpline noprint">${jumps(list).join('')}</p>`;

  // The card to print, fold and carry.
  const numbers = p => `<section class="numsec" id="numbers"><h2>The numbers, on paper</h2><p>A phone with no charge cannot look these up. Print the card, fill in the blanks by hand and keep it with your cash. What to do in the first hour, day and week prints beside it.</p>
    <div class="numcard"><p class="nchead"><b>${esc(p.name)}</b> <span>Checked ${longDate(p.checked)}</span></p>
      <table><tbody>${p.numbers.map(n => `<tr><th scope="row">${esc(n.label)}${n.note ? `<small>${esc(n.note)}</small>` : ''}</th><td>${say(n.number)}</td></tr>`).join('')}</tbody></table>
      <ul class="blanks">${p.blanks.map(b => `<li>${esc(b)}</li>`).join('')}</ul></div>
    <p class="noprint"><button class="btn signal" data-cmd="print-card">Print the card</button></p></section>`;

  function place(p) {
    const W = writer(p), c = p.cyber;
    const nav = [['first', 'Do these first'], ['cyber', `If a cyberattack hits`], ['services', 'Service by service'], ['steps', 'The first hour, day and week'], ['risks', 'Other risks'], ...p.blocks.map(b => ['b-' + b.id, b.name]), ['numbers', 'The numbers, on paper'], ['sources', 'Sources']];
    return `${opener(p, `<a href="#/places">Local pages</a>`, p.name, c.services, `If a cyberattack hits ${p.name}`)}
    ${jumpline(nav)}
    <div class="layout placepage"><div class="col">
      <section id="first"><h2>Do these first</h2>${W.lines(p.first, 'firsts')}</section>
      <section id="cyber"><h2>If a cyberattack hits</h2>
        <h3>What has already happened here</h3><ol class="events">${c.happened.map(e => `<li><p class="when">${esc(e.when)}</p><p><b>${esc(e.lead)}.</b> ${say(e.text)}${W.ref(e.cites)}</p></li>`).join('')}</ol></section>
      <section id="services"><h3>Service by service</h3>${c.services.map(s => service(s, W, 'h4')).join('')}</section>
      <section id="steps"><h3>The first hour, day and week</h3>${steps(c.steps, W, 'h4')}</section>
      <section id="plans"><h3>Who is in charge, and what their plans say</h3>${W.lines(c.plan)}
        <h3>What we looked for and could not find</h3>${W.lines(c.unknown, 'plain bullets')}</section>
      <section id="risks"><h2>Other risks here</h2>${p.risks.map(r => `<section class="risk" id="risk-${esc(r.id)}"><h3>${esc(r.name)}</h3><p>${say(r.text)}${W.ref(r.cites)}</p>${(r.do || []).map((l, i) => `<p class="you">${i ? '' : '<b>What to do.</b> '}${W.words(l)}</p>`).join('')}${W.how(r.actions)}</section>`).join('')}</section>
      ${p.blocks.map(b => `<section id="b-${esc(b.id)}"><h2>${esc(b.name)}</h2>${W.lines(b.lines)}</section>`).join('')}
      ${numbers(p)}
      ${W.sources}</div>
    ${rail(nav, p.id)}</div>`;
  }

  // `h` is the heading level: h2 where the cards are the page, h3 under a heading of their own.
  const cards = (cls = '', h = 'h3') => `<div class="cards placecards ${cls}">${D.places.map(p => `<a class="card" href="#/place/${esc(p.id)}"><div class="body"><${h}>${esc(p.name)}</${h}><p class="small">${esc(p.region)}</p><p>${esc(p.summary)}</p></div></a>`).join('')}</div>`;

  function cyber() {
    const p = D.cyber, W = writer(p);
    const nav = [['short', 'The short version'], ...(p.wave ? [['wave', p.wave.short]] : []), ...(D.places.length ? [['places', 'Where you live']] : []), ['ready', 'Get ready now'], ['steps', 'The first hour, day and week'], ['services', 'Service by service'], ['dont', 'What not to do'], ['accounts', 'Your own accounts'], ['cases', 'What has really happened'], ['governments', 'What governments do'], ['sources', 'Sources']];
    return `${opener(p, esc(p.kicker), p.title, p.services, p.board_title)}
    ${jumpline(nav)}
    <div class="layout placepage"><div class="col">
      <section id="short"><h2>The short version</h2>${W.lines(p.short_version, 'firsts')}</section>
      ${p.wave ? `<section id="wave"><h2>${esc(p.wave.title)}</h2>${W.lines(p.wave.lines)}</section>` : ''}
      ${D.places.length ? `<section id="places" class="noprint"><h2>How it would go where you live</h2>${cards()}</section>` : ''}
      <section id="ready"><h2>Get ready now</h2>${W.lines(p.ready)}</section>
      <section id="steps"><h2>The first hour, day and week</h2>${steps(p.steps, W, 'h3')}</section>
      <section id="services"><h2>Service by service</h2>${p.services.map(s => service(s, W, 'h3')).join('')}</section>
      <section id="dont"><h2>What not to do</h2>${W.lines(p.dont, 'sky dont')}</section>
      <section id="accounts"><h2>Your own accounts</h2>${W.lines(p.accounts)}</section>
      <section id="cases"><h2>What has really happened</h2><p>These are the cases this page is built on, newest first.</p>
        <ol class="cases">${p.cases.map(c => `<li><p class="when">${esc(c.when)}</p><h3>${esc(c.where)}</h3><dl><div><dt>Stopped</dt><dd>${esc(c.stopped)}</dd></div><div><dt>Kept working</dt><dd>${esc(c.kept)}</dd></div><div><dt>How long</dt><dd>${esc(c.lasted)}${W.ref(c.cites)}</dd></div></dl></li>`).join('')}</ol></section>
      <section id="governments"><h2>What governments do when it hits</h2>${W.lines(p.governments)}
        <h3>What nobody can tell you yet</h3>${W.lines(p.unknown, 'plain bullets')}</section>
      ${W.sources}</div>
    ${rail(nav, 'cyber')}</div>`;
  }

  function index() {
    const x = D.placesIndex || {}, c = D.cyber;
    const W = writer(x);
    return `<header class="opener libopen"><div class="in"><div class="text"><p class="kicker">Local pages</p><h1>${esc(x.title)}</h1><p class="lead">${esc(x.lead)}</p></div></div></header>
    <div class="wrap placesindex">${cards('big', 'h2')}
      ${c ? `<a class="skydoor" href="#/cyber"><span class="kicker">${esc(c.kicker)}</span><b>${esc(c.title)}</b><span>${esc(c.door)}</span></a>` : ''}
      ${x.elsewhere ? `<section class="elsewhere"><h2>${esc(x.elsewhere.title)}</h2><p>${esc(x.elsewhere.text)}</p>${W.lines(x.elsewhere.lines)}</section>${W.sources}` : ''}</div>`;
  }

  return {
    index, cyber, cards,
    place: id => { const p = D.placeById[id]; return p ? place(p) : index(); },
    door: () => (D.cyber ? `<a class="skydoor" href="#/cyber"><span class="kicker">${esc(D.cyber.kicker)}</span><b>${esc(D.cyber.title)}</b><span>${esc(D.cyber.door)}</span></a>` : '')
  };
}
