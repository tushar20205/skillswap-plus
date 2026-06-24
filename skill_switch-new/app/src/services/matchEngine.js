/* ═══════════════════════════════════════════════════════════════
   SkillSwap+ — AI Match Engine
   ───────────────────────────────────────────────────────────────
   A lightweight, fully client-side CONTENT-BASED RECOMMENDER.

   For a given learner it scores any catalogue item (course, mentor,
   or session) 0–100 — "how well this matches YOU" — the same idea
   behind a Netflix "% match". The score is a weighted blend of four
   interpretable signals, so every number can be explained back to
   the user (see `computeMatch().factors`):

     1. GOAL ALIGNMENT   — does the item's category sit inside the
                            learner's stated learning goals?
     2. SKILL OVERLAP     — Jaccard-style token overlap between the
                            learner's goals and the item's text/tags.
     3. MENTOR QUALITY    — the mentor's normalised rating.
     4. DEMAND            — how full / popular the item is.

   No server round-trip, no external API — it runs in the browser
   on data already in the store, so it is instant and demo-safe.
   ═══════════════════════════════════════════════════════════════ */

// Common words that carry no signal — stripped before token matching.
const STOPWORDS = new Set([
  'the', 'and', 'for', 'with', 'your', 'you', 'from', 'this', 'that',
  'into', 'how', 'why', 'what', 'all', 'any', 'are', 'will', 'can',
  'course', 'class', 'session', 'learn', 'learning', 'intro', 'basics',
  'beginner', 'advanced', 'masterclass', 'fundamentals', 'guide', 'live'
]);

/** Lower-case, split on non-word chars, drop stopwords + short tokens. */
function tokenize(str) {
  return (String(str || '').toLowerCase().match(/[a-z0-9+#]+/g) || [])
    .filter(t => t.length > 2 && !STOPWORDS.has(t));
}

/** Build a reusable profile from the logged-in user. */
export function getLearnerProfile(user) {
  const wanted = (user?.skillsWanted || []).map(s => String(s).trim()).filter(Boolean);
  // user.skills (store shape) = [{name,...}]; user.skillsOffered (raw) = [{name}]
  const offered = (user?.skills || user?.skillsOffered || [])
    .map(s => (s && s.name) ? s.name : s).filter(Boolean);

  const wantedTokens = new Set(wanted.flatMap(tokenize));
  return { wanted, offered, wantedTokens, hasGoals: wanted.length > 0 };
}

const clamp01 = (n) => Math.max(0, Math.min(1, n));

/**
 * Score one catalogue item for one learner.
 *
 * @param {object} profile  — output of getLearnerProfile()
 * @param {object} item     — { title, description, category, tags[], rating, fillRatio }
 * @returns {{ score, label, tier, mode, factors[] }}
 */
export function computeMatch(profile, item) {
  const itemTokens = new Set([
    ...tokenize(item.title),
    ...tokenize(item.description),
    ...(item.tags || []).flatMap(tokenize),
    ...tokenize(item.category)
  ]);
  const catTokens = tokenize(item.category);

  // ── Signal 1: goal alignment ──────────────────────────────
  const shared = [...profile.wantedTokens].filter(t => itemTokens.has(t));
  const categoryIsGoal = catTokens.some(c => profile.wantedTokens.has(c));
  // A "direct hit": a full wanted skill (e.g. "Figma") appears in the
  // item's title/tags — the strongest possible alignment signal.
  const skillHit = profile.wanted.find(w => {
    const wt = tokenize(w);
    return wt.length && wt.every(t => itemTokens.has(t));
  });
  let goal;
  if (categoryIsGoal || skillHit) goal = 1;
  else if (shared.length > 0) goal = 0.55;
  else goal = 0.15;

  // ── Signal 2: skill overlap (normalised intersection) ─────
  const overlap = profile.wantedTokens.size
    ? clamp01(shared.length / Math.min(4, profile.wantedTokens.size))
    : 0;

  // ── Signal 3: mentor quality (rating /5, neutral if unrated)
  const rating = item.rating > 0 ? clamp01(item.rating / 5) : 0.74;

  // ── Signal 4: demand (enrolment fill, gentle floor) ───────
  const demand = item.fillRatio > 0 ? clamp01(item.fillRatio) : 0.3;

  // When the learner has set no goals we can't personalise the top
  // two signals — fall back to a quality/popularity "popular pick".
  const personalised = profile.hasGoals;
  const W = personalised
    ? { goal: 0.42, overlap: 0.30, rating: 0.16, demand: 0.12 }
    : { goal: 0.00, overlap: 0.00, rating: 0.55, demand: 0.45 };

  const raw = goal * W.goal + overlap * W.overlap + rating * W.rating + demand * W.demand;
  // Map 0..1 → 40..100 so the scale reads like a real "% match".
  const score = Math.round(40 + raw * 60);

  let tier, label;
  if (score >= 85) { tier = 'high';   label = personalised ? 'Excellent match' : 'Top pick'; }
  else if (score >= 70) { tier = 'good';   label = personalised ? 'Strong match' : 'Popular'; }
  else if (score >= 55) { tier = 'mid';    label = personalised ? 'Good match' : 'Worth a look'; }
  else { tier = 'low';    label = 'Worth exploring'; }

  // Human-readable factor breakdown for the "Why this score?" panel.
  const factors = personalised ? [
    {
      label: 'Goal alignment',
      pct: Math.round(goal * 100),
      detail: skillHit
        ? `Teaches "${skillHit}" — one of your learning goals`
        : categoryIsGoal
          ? `${item.category} is one of your learning goals`
          : shared.length
            ? `Related to your goals`
            : `Outside your stated goals`
    },
    {
      label: 'Skill overlap',
      pct: Math.round(overlap * 100),
      detail: shared.length
        ? `${shared.length} shared topic${shared.length > 1 ? 's' : ''}: ${shared.slice(0, 3).join(', ')}`
        : `No shared keywords yet`
    },
    {
      label: 'Mentor quality',
      pct: Math.round(rating * 100),
      detail: item.rating > 0 ? `Rated ${item.rating.toFixed(1)} / 5` : `New mentor — neutral baseline`
    },
    {
      label: 'Demand',
      pct: Math.round(demand * 100),
      detail: item.fillRatio > 0 ? `${Math.round(item.fillRatio * 100)}% full — in demand` : `Plenty of seats open`
    }
  ] : [
    { label: 'Mentor quality', pct: Math.round(rating * 100), detail: item.rating > 0 ? `Rated ${item.rating.toFixed(1)} / 5` : `New mentor` },
    { label: 'Demand', pct: Math.round(demand * 100), detail: item.fillRatio > 0 ? `${Math.round(item.fillRatio * 100)}% full` : `Seats open` },
    { label: 'Personalisation', pct: 0, detail: `Add learning goals in your profile to personalise this` }
  ];

  return { score, label, tier, mode: personalised ? 'personalised' : 'popular', factors };
}
