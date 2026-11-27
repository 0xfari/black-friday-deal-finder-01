// DealHound wiring: hash routes, search, filters and sorting. The list is a live
// filter over the deals in data.js — nothing is fetched, so the site works offline.
//
//   #/                                   the deal list
//   #/?q=airpods&cat=Audio&store=Amazon&min=40&verdict=new-low&sort=pct
//                                         the list, filtered (shareable)
//   #/deal/<id>                          one deal, with its verdict and evidence
//
// window.__shotReady is false while a page renders and true once it is on screen,
// so a screenshot script knows when to capture.

import { deals } from './data.js';
import { deal, listPage, missing, statsBar } from './views.js';

const app = document.getElementById('app');
const stats = document.getElementById('stats');
const search = document.getElementById('q');
const category = document.getElementById('cat');
const store = document.getElementById('store');
const minOff = document.getElementById('minoff');
const verdict = document.getElementById('verdict');
const sort = document.getElementById('sort');

const VERDICT_RANK = { 'new-low': 0, strong: 1, routine: 2 };
const percentOff = (d) => 1 - d.price / d.was;

function fillSelect(el, values) {
  for (const v of values) {
    const o = document.createElement('option');
    o.value = v;
    o.textContent = v;
    el.appendChild(o);
  }
}
fillSelect(category, [...new Set(deals.map((d) => d.category))].sort());
fillSelect(store, [...new Set(deals.map((d) => d.store))].sort());

function readState() {
  const hash = location.hash || '#/';
  const [, query = ''] = hash.split('?');
  const p = new URLSearchParams(query);
  return {
    route: hash.startsWith('#/deal/') ? 'deal' : 'list',
    id: hash.startsWith('#/deal/') ? decodeURIComponent(hash.slice(7).split('?')[0]) : '',
    q: p.get('q') ?? '',
    cat: p.get('cat') ?? '',
    store: p.get('store') ?? '',
    min: Number(p.get('min') ?? 0),
    verdict: p.get('verdict') ?? '',
    sort: p.get('sort') ?? 'verdict',
  };
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter(
    (d) =>
      (q === '' || `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) &&
      (state.cat === '' || d.category === state.cat) &&
      (state.store === '' || d.store === state.store) &&
      percentOff(d) * 100 >= state.min &&
      (state.verdict === '' ||
        (state.verdict === 'strong+' ? d.verdict !== 'routine' : d.verdict === state.verdict)),
  );
  const by = {
    verdict: (a, b) => VERDICT_RANK[a.verdict] - VERDICT_RANK[b.verdict] || percentOff(b) - percentOff(a),
    pct: (a, b) => percentOff(b) - percentOff(a),
    save: (a, b) => b.was - b.price - (a.was - a.price),
    price: (a, b) => a.price - b.price,
  }[state.sort] || ((a, b) => 0);
  return [...shown].sort(by);
}

function syncControls(state) {
  search.value = state.q;
  category.value = state.cat;
  store.value = state.store;
  minOff.value = String(state.min);
  verdict.value = state.verdict;
  sort.value = state.sort;
}

function writeHash(state) {
  const p = new URLSearchParams();
  if (state.q) p.set('q', state.q);
  if (state.cat) p.set('cat', state.cat);
  if (state.store) p.set('store', state.store);
  if (state.min) p.set('min', String(state.min));
  if (state.verdict) p.set('verdict', state.verdict);
  if (state.sort !== 'verdict') p.set('sort', state.sort);
  const qs = p.toString();
  history.replaceState(null, '', '#/' + (qs ? `?${qs}` : ''));
}

function render() {
  window.__shotReady = false;
  const state = readState();
  if (state.route === 'deal') {
    const found = deals.find((d) => d.id === state.id);
    document.title = `${found ? found.title : 'Not found'} | DealHound`;
    app.innerHTML = found ? deal(found) : missing();
    stats.innerHTML = '';
  } else {
    document.title = 'DealHound — Black Friday deal finder';
    syncControls(state);
    stats.innerHTML = statsBar(deals);
    app.innerHTML = listPage(applyFilters(state), deals.length);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

function onFilter() {
  writeHash({
    q: search.value,
    cat: category.value,
    store: store.value,
    min: Number(minOff.value),
    verdict: verdict.value,
    sort: sort.value,
  });
  render();
}

for (const el of [search, category, store, minOff, verdict, sort]) {
  el.addEventListener('input', onFilter);
  el.addEventListener('change', onFilter);
}

window.addEventListener('hashchange', render);
render();
