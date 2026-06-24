/* ═══════════════════════════════════════════
   SkillSwap+ — AI Match badge + "Why this score?" explainer
   The visible front-end for services/matchEngine.js
   ═══════════════════════════════════════════ */

const TIER_BG = {
  high: 'bg-deep-forest text-paper-base',
  good: 'bg-tertiary-fixed text-ink-black',
  mid:  'bg-surface-variant text-ink-black',
  low:  'bg-paper-base text-ink-black'
};

const TIER_BAR = {
  high: 'bg-deep-forest',
  good: 'bg-rust-accent',
  mid:  'bg-ink-black/60',
  low:  'bg-ink-black/30'
};

/**
 * Corner badge markup. Place inside a `position:relative` card.
 * @param {object} result — from computeMatch()
 * @param {string} matchId — key used to look the result up on click
 */
export function matchBadgeHTML(result, matchId) {
  const bg = TIER_BG[result.tier] || TIER_BG.mid;
  return `
    <button type="button" data-match-id="${matchId}"
      class="ai-match-badge absolute -top-3 -right-3 z-20 border-2 border-ink-black ${bg} pl-1.5 pr-2 py-1 shadow-hard flex items-center gap-1 hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
      title="AI match — tap to see why">
      <span class="material-symbols-outlined text-[15px]" style="font-variation-settings:'FILL' 1;">auto_awesome</span>
      <span class="font-black text-sm leading-none" style="font-family:'Oswald',sans-serif;">${result.score}%</span>
    </button>`;
}

/**
 * Wire every badge inside `container` to open the explainer.
 * @param {HTMLElement} container
 * @param {Map<string,{result,title}>} lookup
 */
export function bindMatchBadges(container, lookup) {
  container.querySelectorAll('.ai-match-badge').forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const entry = lookup.get(btn.getAttribute('data-match-id'));
      if (entry) openMatchExplainer(entry.result, entry.title);
    });
  });
}

let overlayEl = null;

function ensureOverlay() {
  if (overlayEl) return overlayEl;
  overlayEl = document.createElement('div');
  overlayEl.id = 'ai-match-overlay';
  overlayEl.className = 'fixed inset-0 z-[300] hidden items-center justify-center p-4';
  overlayEl.innerHTML = `
    <div class="absolute inset-0 bg-ink-black/70" data-close="1" style="backdrop-filter:blur(3px);"></div>
    <div id="ai-match-panel" class="relative w-full max-w-md bg-paper-base border-2 border-ink-black shadow-hard"></div>`;
  document.body.appendChild(overlayEl);
  overlayEl.addEventListener('click', (e) => {
    if (e.target?.getAttribute('data-close') === '1') hideOverlay();
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hideOverlay(); });
  return overlayEl;
}

function hideOverlay() {
  if (overlayEl) { overlayEl.classList.add('hidden'); overlayEl.classList.remove('flex'); }
}

/** Open the breakdown modal for one scored item. */
export function openMatchExplainer(result, title) {
  ensureOverlay();
  const panel = overlayEl.querySelector('#ai-match-panel');
  const headBg = TIER_BG[result.tier] || TIER_BG.mid;

  panel.innerHTML = `
    <!-- header -->
    <div class="${headBg} border-b-2 border-ink-black px-5 py-4 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <span class="material-symbols-outlined text-[20px]" style="font-variation-settings:'FILL' 1;">auto_awesome</span>
        <span class="font-mono uppercase text-[11px] tracking-[.25em]">SkillSwap AI · Match</span>
      </div>
      <button type="button" data-close="1" class="material-symbols-outlined text-[20px] hover:opacity-60">close</button>
    </div>

    <!-- score hero -->
    <div class="px-5 py-5 border-b-2 border-ink-black flex items-end justify-between">
      <div>
        <p class="font-black leading-none" style="font-family:'Oswald',sans-serif;font-size:52px;">${result.score}<span class="text-[24px]">%</span></p>
        <p class="font-mono uppercase text-[11px] tracking-[.2em] text-rust-accent mt-1">${result.label}</p>
      </div>
      <p class="text-right text-[11px] text-on-surface-variant max-w-[46%] leading-tight uppercase tracking-wide">${title || ''}</p>
    </div>

    <!-- factor bars -->
    <div class="px-5 py-4 flex flex-col gap-3.5">
      <p class="font-mono uppercase text-[10px] tracking-[.25em] text-on-surface-variant">Why this score</p>
      ${result.factors.map(f => `
        <div>
          <div class="flex items-center justify-between mb-1">
            <span class="font-label-md text-label-md uppercase font-bold">${f.label}</span>
            <span class="font-mono text-[11px] text-ink-black/60">${f.pct}%</span>
          </div>
          <div class="h-2 border-2 border-ink-black bg-paper-base overflow-hidden">
            <div class="h-full ${TIER_BAR[result.tier] || 'bg-ink-black/60'}" style="width:${f.pct}%;"></div>
          </div>
          <p class="text-[11px] text-on-surface-variant mt-1">${f.detail}</p>
        </div>`).join('')}
    </div>

    <!-- footnote -->
    <div class="px-5 py-3 border-t-2 border-ink-black bg-surface-bright">
      <p class="text-[10px] text-on-surface-variant leading-snug">
        Computed live in your browser by a content-based recommender — a weighted blend of your learning goals,
        skill-keyword overlap, mentor rating, and demand. No two members see the same score.
      </p>
    </div>`;

  overlayEl.classList.remove('hidden');
  overlayEl.classList.add('flex');
}
