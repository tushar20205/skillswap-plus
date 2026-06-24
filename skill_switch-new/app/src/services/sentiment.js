/* ═══════════════════════════════════════════════════════════════
   SkillSwap+ — Sentiment Analysis
   ───────────────────────────────────────────────────────────────
   A compact lexicon-based sentiment scorer (AFINN-style) for short
   learner feedback. For each word it looks up a polarity weight,
   then applies two classic NLP modifiers:

     • NEGATION    — "not clear", "wasn't helpful" flips the next
                     sentiment word's sign.
     • INTENSIFIERS— "very", "really", "incredibly" amplify it.

   The per-word scores are summed and squashed to a -1…+1 polarity,
   then bucketed into positive / neutral / negative. Runs entirely
   in the browser — no API, instant, demo-safe.
   ═══════════════════════════════════════════════════════════════ */

// Polarity lexicon (-3…+3). Tuned for teaching/learning feedback.
const LEXICON = {
  // strong positive
  amazing: 3, excellent: 3, incredible: 3, outstanding: 3, fantastic: 3, brilliant: 3, perfect: 3, loved: 3, love: 3,
  // positive
  great: 2, good: 2, clear: 2, helpful: 2, patient: 2, engaging: 2, knowledgeable: 2, friendly: 2, insightful: 2,
  organized: 2, prepared: 2, enjoyed: 2, enjoy: 2, recommend: 2, confident: 2, inspiring: 2, supportive: 2, fun: 2,
  // mild positive
  nice: 1, useful: 1, decent: 1, fine: 1, okay: 1, ok: 1, solid: 1, calm: 1, kind: 1, smooth: 1, ready: 1,
  // mild negative
  unclear: -1, slow: -1, basic: -1, plain: -1, dry: -1, short: -1, rushed: -1, late: -1, quiet: -1,
  // negative
  confusing: -2, boring: -2, unprepared: -2, disorganized: -2, poor: -2, weak: -2, difficult: -2,
  unhelpful: -2, nervous: -2, disappointing: -2, messy: -2, hard: -2,
  // strong negative
  terrible: -3, awful: -3, horrible: -3, useless: -3, waste: -3, worst: -3, rude: -3
};

const NEGATIONS = new Set(['not', 'no', 'never', "n't", 'cant', 'cannot', 'without', 'hardly', 'barely', 'wasnt', 'wasn', 'didnt', 'dont', 'isnt']);
const INTENSIFIERS = { very: 1.5, really: 1.5, so: 1.3, incredibly: 1.8, extremely: 1.8, super: 1.5, quite: 1.2, totally: 1.4, absolutely: 1.6 };

const tokenize = (s) => String(s || '').toLowerCase().replace(/n['’]t/g, ' nt').match(/[a-z]+/g) || [];

/**
 * Analyse one comment.
 * @returns {{score:number, polarity:number, label:string, tone:string, emoji:string, hits:Array}}
 */
export function analyzeSentiment(text) {
  const tokens = tokenize(text);
  let raw = 0;
  let negate = false;
  let mult = 1;
  const hits = [];

  for (const tok of tokens) {
    if (NEGATIONS.has(tok)) { negate = true; continue; }
    if (INTENSIFIERS[tok]) { mult *= INTENSIFIERS[tok]; continue; }
    let w = LEXICON[tok];
    if (w !== undefined) {
      if (negate) w = -w;
      w *= mult;
      raw += w;
      hits.push({ word: tok, weight: Math.round(w * 10) / 10 });
    }
    // modifiers only affect the immediately following sentiment word
    negate = false;
    mult = 1;
  }

  // Squash to -1…+1 (tanh-like) so long comments don't dominate.
  const polarity = raw === 0 ? 0 : Math.max(-1, Math.min(1, raw / 4));

  let tone, label, emoji;
  if (polarity > 0.2) { tone = 'positive'; label = 'Positive'; emoji = '😊'; }
  else if (polarity < -0.2) { tone = 'negative'; label = 'Negative'; emoji = '😞'; }
  else { tone = 'neutral'; label = 'Neutral'; emoji = '😐'; }

  return { score: raw, polarity: Math.round(polarity * 100) / 100, label, tone, emoji, hits };
}

/**
 * Aggregate sentiment across many comments → an overall "mood".
 * @param {string[]} texts
 * @returns {{count:number, avg:number, label:string, tone:string, emoji:string, pct:number}}
 */
export function aggregateSentiment(texts) {
  const scored = (texts || []).filter(t => String(t || '').trim().length);
  if (!scored.length) return { count: 0, avg: 0, label: 'No data', tone: 'neutral', emoji: '😐', pct: 0 };

  const results = scored.map(analyzeSentiment);
  const avg = results.reduce((s, r) => s + r.polarity, 0) / results.length;
  let tone, label, emoji;
  if (avg > 0.2) { tone = 'positive'; label = 'Positive'; emoji = '😊'; }
  else if (avg < -0.2) { tone = 'negative'; label = 'Negative'; emoji = '😞'; }
  else { tone = 'mixed'; label = 'Mixed'; emoji = '😐'; }

  return {
    count: results.length,
    avg: Math.round(avg * 100) / 100,
    label, tone, emoji,
    pct: Math.round(((avg + 1) / 2) * 100) // -1..1 → 0..100
  };
}

/** Small brutalist sentiment chip markup. */
export function sentimentChipHTML(result) {
  const cls = {
    positive: 'bg-deep-forest text-paper-base',
    negative: 'bg-rust-accent text-paper-base',
    neutral: 'bg-surface-variant text-ink-black',
    mixed: 'bg-tertiary-fixed text-ink-black'
  }[result.tone] || 'bg-surface-variant text-ink-black';
  return `<span class="inline-flex items-center gap-1 border border-ink-black px-1.5 py-0.5 font-mono uppercase text-[9px] tracking-wider ${cls}" title="AI sentiment: ${result.label}">${result.emoji} ${result.label}</span>`;
}
