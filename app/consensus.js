// What official guides agree on: the counts behind a pick, read from data/consensus.json (written by
// scripts/import-consensus.mjs from the Consensus Kit) and data/consensus-map.json (which site actions and
// products are which canonical item, checked by hand). Used by the site, the whole-plan download and the
// check scripts, so all three say the same number.

// The two views of the kit's government guides. National is the default everywhere.
export const VIEWS = ['national', 'government'];
export const VIEW_NAME = { national: 'National governments', government: 'All governments' };

// Builds the lookups once the two files are loaded. `map` has `products` and `actions`, each a list of
// { id, item } where `id` is the site's ID and `item` the kit's canonical ID.
export function prepare(D, ck, map) {
  D.consensus = ck && Array.isArray(ck.items) ? ck : null;
  D.agreeItem = {}; D.agreePick = { product: {}, action: {} }; D.agreeContra = {}; D.agreePicksOf = {};
  if (!D.consensus) return;
  for (const it of ck.items) D.agreeItem[it.id] = it;
  for (const c of ck.contradictions || []) for (const id of c.items || []) (D.agreeContra[id] = D.agreeContra[id] || []).push(c);
  for (const [kind, list] of [['product', (map || {}).products], ['action', (map || {}).actions]]) for (const m of list || []) {
    if (!m || !m.id || !D.agreeItem[m.item]) continue;
    D.agreePick[kind][m.id] = m.item;
    (D.agreePicksOf[m.item] = D.agreePicksOf[m.item] || []).push({ kind, id: m.id });
  }
}

// The canonical item behind a site pick, or null.
export function itemFor(D, kind, id) {
  const c = D.consensus && D.agreePick[kind] && D.agreePick[kind][id];
  return c ? D.agreeItem[c] : null;
}
// The count to print for an item: national governments, unless none of them lists it, then all governments.
// Returns { view, n, of, words } or null when no government guide lists it.
export function countFor(D, it) {
  if (!it || !D.consensus) return null;
  const v = it.national.n > 0 ? 'national' : it.government.n > 0 ? 'government' : null;
  if (!v) return null;
  const s = it[v], of = s.of;
  return { view: v, n: s.n, of, words: v === 'national' ? `${s.n} of ${of} national governments` : `${s.n} of ${of} governments, counting states and cities` };
}
export const recommendedBy = c => `Recommended by ${c.words}.`;
export const contradictionsFor = (D, it) => (it && D.agreeContra[it.id]) || [];

// One line for the whole-plan download: both views, and the disagreements by name.
export function exportLine(D, kind, id) {
  const it = itemFor(D, kind, id), c = countFor(D, it);
  if (!c) return '';
  const g = it.government, both = c.view === 'national' ? ` (${g.n} of ${g.of} governments, counting states and cities)` : '';
  const dis = contradictionsFor(D, it).map(x => x.title);
  return `Governments: recommended by ${c.words}${both}, in the Consensus Kit's comparison of official guides (item "${it.label}").${dis.length ? ` Guides disagree: ${dis.join('; ')}.` : ''}`;
}
