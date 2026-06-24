/* ═══════════════════════════════════════════
   SkillSwap+ — Mentor Audition Feedback Modal
   Brutalist Craft star rating + comments form.
   ═══════════════════════════════════════════ */

import { submitFeedback } from '../services/mentorFeedback.service.js';
import { showToast } from './toast.js';

let lastFocused = null;

/**
 * Open the feedback modal for a specific session + candidate.
 * @param {Object} opts
 * @param {string} opts.sessionId
 * @param {string} opts.sessionTitle
 * @param {Object} opts.candidate  { name, profilePicture }
 * @param {Function} [opts.onSubmit] — fired after successful submit
 */
export function openFeedbackModal({ sessionId, sessionTitle, candidate, onSubmit }) {
  // Reuse single root.
  let root = document.getElementById('feedback-modal-root');
  if (!root) {
    root = document.createElement('div');
    root.id = 'feedback-modal-root';
    document.body.appendChild(root);
  }

  lastFocused = document.activeElement;
  document.body.style.overflow = 'hidden';

  const candidateName = candidate?.name || 'this mentor';
  const candidateInitial = candidateName[0]?.toUpperCase() || '?';

  root.innerHTML = `
    <div id="fb-backdrop" class="fixed inset-0 z-[1000] bg-ink-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
      <div id="fb-modal" class="w-full max-w-lg bg-paper-base border-2 border-ink-black shadow-hard relative" style="animation: fb-slide-up .25s ease-out;">

        <!-- Header strip -->
        <div class="bg-ink-black text-paper-base px-6 py-3 flex items-center justify-between">
          <p class="font-mono uppercase text-[11px] tracking-[.3em] flex items-center gap-2">
            <span class="material-symbols-outlined text-[14px]">how_to_vote</span>
            Rate Audition
          </p>
          <button id="fb-close" class="hover:opacity-70" aria-label="Close">
            <span class="material-symbols-outlined">close</span>
          </button>
        </div>

        <!-- Body -->
        <div class="p-7">
          <div class="flex items-center gap-4 mb-6 pb-6 border-b border-ink-black/10">
            <div class="w-14 h-14 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-2xl shrink-0 overflow-hidden" style="font-family:'Oswald',sans-serif;">
              ${candidate?.profilePicture
                ? `<img src="${candidate.profilePicture}" class="w-full h-full object-cover" alt="" />`
                : candidateInitial}
            </div>
            <div class="min-w-0">
              <p class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent">Mentor Candidate</p>
              <p class="font-black text-xl truncate" style="font-family:'Oswald',sans-serif;">${candidateName}</p>
              <p class="text-sm text-on-surface-variant truncate">${sessionTitle || 'Audition session'}</p>
            </div>
          </div>

          <!-- Star rating -->
          <div class="mb-6">
            <label class="font-label-md uppercase text-[11px] tracking-widest block mb-3">How was the session?</label>
            <div id="fb-stars" class="flex gap-1.5">
              ${[1, 2, 3, 4, 5].map(n => `
                <button type="button" data-star="${n}" class="fb-star group p-1 transition-transform hover:scale-110">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" class="text-ink-black/20 transition-colors">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                </button>
              `).join('')}
            </div>
            <p id="fb-rating-label" class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant mt-2 h-4">Click a star to rate</p>
          </div>

          <!-- Comments -->
          <div class="mb-6">
            <label class="font-label-md uppercase text-[11px] tracking-widest block mb-2">Comments <span class="text-on-surface-variant normal-case font-normal">(optional)</span></label>
            <textarea id="fb-comments" rows="3" maxlength="500"
              class="w-full bg-surface border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none transition-colors resize-none"
              placeholder="What worked? What could improve?"></textarea>
            <div class="flex justify-between mt-1">
              <p class="text-[11px] text-on-surface-variant">Honest, specific feedback helps everyone.</p>
              <p class="text-[11px] text-on-surface-variant" id="fb-char">0 / 500</p>
            </div>
          </div>

          <!-- Actions -->
          <div class="flex justify-between items-center gap-3 pt-4 border-t-2 border-ink-black">
            <button id="fb-cancel" type="button" class="font-label-md uppercase text-sm text-on-surface-variant hover:text-ink-black">
              Maybe later
            </button>
            <button id="fb-submit" type="button" disabled
              class="bg-rust-accent text-paper-base border-2 border-ink-black px-8 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-hard"
              style="font-family:'Oswald',sans-serif;">
              Submit rating
            </button>
          </div>
        </div>
      </div>
    </div>

    <style>
      @keyframes fb-slide-up { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
      .fb-star.active svg { color: #B84915; fill: #B84915; }
      .fb-star.hover-active svg { color: #B84915; }
    </style>
  `;

  // State
  let rating = 0;
  const RATING_LABELS = {
    1: '★ — Disappointing',
    2: '★★ — Below expectations',
    3: '★★★ — Decent attempt',
    4: '★★★★ — Solid teaching',
    5: '★★★★★ — Outstanding mentor'
  };

  const stars = root.querySelectorAll('.fb-star');
  const ratingLabel = root.querySelector('#fb-rating-label');
  const submitBtn = root.querySelector('#fb-submit');
  const comments = root.querySelector('#fb-comments');
  const charEl = root.querySelector('#fb-char');

  function paintStars(value, isHover = false) {
    stars.forEach(s => {
      const n = Number(s.dataset.star);
      s.classList.toggle('active', !isHover && n <= rating);
      s.classList.toggle('hover-active', isHover && n <= value);
    });
  }

  stars.forEach(s => {
    s.addEventListener('mouseenter', () => paintStars(Number(s.dataset.star), true));
    s.addEventListener('mouseleave', () => paintStars(rating, false));
    s.addEventListener('click', () => {
      rating = Number(s.dataset.star);
      paintStars(rating);
      ratingLabel.textContent = RATING_LABELS[rating];
      submitBtn.disabled = false;
    });
  });

  comments.addEventListener('input', () => {
    charEl.textContent = `${comments.value.length} / 500`;
  });

  function close() {
    document.body.style.overflow = '';
    root.innerHTML = '';
    if (lastFocused?.focus) lastFocused.focus();
  }

  root.querySelector('#fb-close')?.addEventListener('click', close);
  root.querySelector('#fb-cancel')?.addEventListener('click', close);
  root.querySelector('#fb-backdrop')?.addEventListener('click', (e) => {
    if (e.target.id === 'fb-backdrop') close();
  });
  const keyHandler = (e) => { if (e.key === 'Escape') { close(); document.removeEventListener('keydown', keyHandler); } };
  document.addEventListener('keydown', keyHandler);

  submitBtn.addEventListener('click', async () => {
    if (!rating) return;
    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';
    try {
      const feedback = await submitFeedback({
        sessionId,
        rating,
        comments: comments.value.trim()
      });
      showToast(`Thanks! Your rating has been recorded.`, 'success');
      close();
      onSubmit?.(feedback);
    } catch (err) {
      showToast(err.message || 'Could not submit rating', 'error');
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit rating';
    }
  });
}
