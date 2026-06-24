/* ═══════════════════════════════════════════════════════════════
   SkillSwap+ — Smart Search
   ───────────────────────────────────────────────────────────────
   A typo-tolerant, synonym-aware search ranker that runs fully in
   the browser. Three NLP-ish layers, in order of confidence:

     1. SUBSTRING  — the query appears verbatim in the item text.
     2. SYNONYM    — the query belongs to the same concept group as
                     a word in the item ("coding" ⇒ programming).
     3. FUZZY      — Levenshtein edit distance tolerates typos
                     ("fotografy" ⇒ photography).

   It also returns a human hint ("‘fotografy’ → photography") so the
   correction is visible to the user, not silent.
   ═══════════════════════════════════════════════════════════════ */

// Concept groups: typing ANY term matches the whole group.
const SYNONYM_GROUPS = [
  ['programming', 'coding', 'code', 'development', 'dev', 'software', 'engineering', 'backend'],
  ['javascript', 'js', 'typescript', 'ts', 'node'],
  ['react', 'frontend', 'front-end', 'web'],
  ['python', 'data', 'datascience', 'analytics', 'ml', 'ai'],
  ['design', 'ui', 'ux', 'figma', 'product'],
  ['photography', 'photo', 'camera', 'lightroom'],
  ['music', 'guitar', 'piano', 'singing', 'production'],
  ['language', 'spanish', 'french', 'english', 'mandarin', 'japanese'],
  ['marketing', 'seo', 'growth', 'ads', 'branding'],
  ['business', 'startup', 'fundraising', 'finance', 'strategy'],
  ['speaking', 'presentation', 'communication', 'pitch', 'storytelling'],
  ['cooking', 'baking', 'culinary', 'food', 'knife'],
  ['fitness', 'yoga', 'workout', 'gym', 'strength', 'mobility'],
  ['watercolor', 'painting', 'art', 'illustration', 'drawing']
];

// term -> Set of all terms in its group (incl. itself)
const SYNONYM_MAP = (() => {
  const m = new Map();
  for (const group of SYNONYM_GROUPS) {
    const set = new Set(group);
    for (const t of group) m.set(t, set);
  }
  return m;
})();

// Vocabulary used for typo-correction (all synonym terms).
const VOCAB = [...new Set(SYNONYM_GROUPS.flat())];

const norm = (s) => String(s || '').toLowerCase().trim();
const words = (s) => norm(s).match(/[a-z0-9+#]+/g) || [];

/** Classic Levenshtein edit distance (iterative DP, O(n·m)). */
function levenshtein(a, b) {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
    }
    prev = cur;
  }
  return prev[b.length];
}

/** Edit-distance budget that scales with word length. */
function fuzzyThreshold(len) {
  if (len <= 4) return 1;
  if (len <= 7) return 2;
  return 3;
}

/**
 * Correct a query token to the nearest vocabulary word, if close.
 * @returns {string|null} corrected term or null
 */
function correctTypo(token) {
  if (VOCAB.includes(token)) return null; // already a known word
  let best = null, bestD = Infinity;
  for (const term of VOCAB) {
    const d = levenshtein(token, term);
    if (d < bestD) { bestD = d; best = term; }
  }
  return (best && bestD <= fuzzyThreshold(token.length)) ? best : null;
}

/**
 * Score a single item against a query.
 * @returns {{score:number, reasons:Set<string>}}
 */
function scoreItem(text, queryTokens, expanded) {
  const itemWords = words(text);
  const itemSet = new Set(itemWords);
  let score = 0;
  const reasons = new Set();

  for (const qt of queryTokens) {
    // 1. exact substring (whole query token inside the text)
    if (norm(text).includes(qt)) { score += 10; reasons.add('exact'); continue; }
    // 2. synonym group hit
    const group = expanded.get(qt);
    let synHit = false;
    if (group) {
      for (const g of group) { if (itemSet.has(g)) { synHit = true; break; } }
    }
    if (synHit) { score += 6; reasons.add('synonym'); continue; }
    // 3. fuzzy: any item word within edit budget of the query token
    let fuzzy = false;
    for (const w of itemWords) {
      if (Math.abs(w.length - qt.length) > 3) continue;
      if (levenshtein(w, qt) <= fuzzyThreshold(qt.length)) { fuzzy = true; break; }
    }
    if (fuzzy) { score += 4; reasons.add('typo'); }
  }
  return { score, reasons };
}

/**
 * Run smart search over a list.
 * @param {Array} items
 * @param {string} query
 * @param {(item)=>string} getText — concatenated searchable text
 * @returns {{ results: Array, hint: string|null }}
 */
export function runSmartSearch(items, query, getText) {
  const q = norm(query);
  if (!q) return { results: items, hint: null };

  const rawTokens = words(q);
  const corrections = [];   // {from,to}
  const synonymsUsed = new Set();

  // Expand each token: typo-correct + pull in its synonym group.
  const expanded = new Map();
  const queryTokens = [];
  for (const tok of rawTokens) {
    const fixed = correctTypo(tok);
    const term = fixed || tok;
    if (fixed) corrections.push({ from: tok, to: fixed });
    queryTokens.push(term);
    const group = SYNONYM_MAP.get(term);
    if (group) {
      expanded.set(term, group);
      for (const g of group) if (g !== term) synonymsUsed.add(g);
    }
  }

  const scored = items
    .map(item => ({ item, ...scoreItem(getText(item), queryTokens, expanded) }))
    .filter(s => s.score > 0)
    .sort((a, b) => b.score - a.score);

  // Build a visible hint describing what the search did.
  let hint = null;
  if (corrections.length) {
    hint = corrections.map(c => `“${c.from}” → ${c.to}`).join(' · ');
  } else if (synonymsUsed.size && scored.some(s => s.reasons.has('synonym'))) {
    const sample = [...synonymsUsed].slice(0, 3).join(', ');
    hint = `“${q}” also matched: ${sample}`;
  }

  return { results: scored.map(s => s.item), hint };
}
