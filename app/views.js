// HTML for DealHound's pages, built from the deal data. Every value is escaped
// before it goes into the page, so a store name or source can never break the markup.

const escape = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) => `$${Number(n).toLocaleString('en-US', { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) =>
  new Date(iso).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

export const VERDICTS = {
  'new-low': { label: 'NEW LOW', note: 'Lowest price ever tracked' },
  strong: { label: 'STRONG DEAL', note: 'A deep cut worth acting on' },
  routine: { label: 'ROUTINE', note: 'A small or inflated-looking cut' },
};

const verdictPill = (d) => {
  const v = VERDICTS[d.verdict];
  return `<span class="pill pill-${d.verdict}" title="${escape(v.note)}">${v.label}</span>`;
};

const checkedLine = (d) =>
  `<p class="checked">Checked ${day(d.checked)} · Read in ${escape(d.source)}</p>`;

export function card(d) {
  return `<article class="card">
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
  <p class="store">${escape(d.store)} · ${escape(d.category)}</p>
  <p class="price"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <p>${verdictPill(d)}</p>
  ${checkedLine(d)}
  <p class="actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">See it at ${escape(d.store)} ↗</a>
  <a class="btn ghost" href="#/deal/${encodeURIComponent(d.id)}">Why this is a deal</a></p>
</article>`;
}

export function statsBar(deals) {
  const lows = deals.filter((d) => d.verdict === 'new-low').length;
  const stores = new Set(deals.map((d) => d.store)).size;
  const total = deals.reduce((s, d) => s + saved(d), 0);
  return `<p class="stats"><strong>${deals.length} deals</strong> · ${stores} stores · <strong>${lows} new lows</strong> · <strong>${usd(total)}</strong> total savings if you bought one of each</p>`;
}

export function listPage(shown, total) {
  if (shown.length === 0) {
    return `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a> to see all ${total} deals.</p>`;
  }
  return `<p class="count">Showing ${shown.length} of ${total} deals</p>
<div class="grid">${shown.map(card).join('')}</div>`;
}

export function deal(d) {
  const also = (d.also || [])
    .map((a) => `<li>${escape(a.store)}: <strong>${usd(a.price)}</strong>${a.price > d.price ? ' — more than here' : a.price < d.price ? ' — cheaper there' : ' — same price'}</li>`)
    .join('');
  return `<p><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <h1>${escape(d.title)}</h1>
  <p class="store">${escape(d.store)} · ${escape(d.category)}</p>
  <p class="price big"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="off">${percentOff(d)}% off</span></p>
  <p class="save">You save ${usd(saved(d))}</p>
  <div class="verdict-box verdict-${d.verdict}">
    <p><strong>${VERDICTS[d.verdict].label}</strong> — ${escape(VERDICTS[d.verdict].note)}</p>
    <p>${escape(d.evidence)}</p>
  </div>
  ${also ? `<h2>Same product elsewhere</h2><ul class="also">${also}</ul>` : ''}
  ${checkedLine(d)}
  <p class="actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">See it at ${escape(d.store)} ↗</a></p>
  <p class="caveat">Prices move all day on Black Friday. Check the price at checkout before you buy — the price above is what the source showed when we checked it.</p>
</article>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
