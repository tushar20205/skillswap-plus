/* ═══════════════════════════════════════════
   SkillSwap+ — Audition Banner
   Shown on dashboard to users with role=mentor_candidate.
   Displays their scheduled audition session with countdown + prep tips.
   ═══════════════════════════════════════════ */

import api from '../services/api.js';

function formatCountdown(date) {
  const target = new Date(date).getTime();
  const now = Date.now();
  const diff = target - now;
  if (diff <= 0) return { live: true, label: 'LIVE NOW' };
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  if (days >= 1) return { live: false, label: `${days}d ${hours}h` };
  if (hours >= 1) return { live: false, label: `${hours}h ${minutes}m` };
  return { live: false, label: `${minutes}m` };
}

function formatDate(d) {
  const dt = new Date(d);
  return dt.toLocaleDateString(undefined, {
    weekday: 'long', month: 'short', day: 'numeric',
    hour: '2-digit', minute: '2-digit'
  });
}

/**
 * Returns banner HTML for a mentor_candidate, or '' if user has no audition.
 */
export async function getAuditionBannerHTML(userId) {
  // Find the candidate's audition session via the sessions/mine endpoint.
  try {
    const res = await api.get('/sessions/mine');
    if (res.error) return '';
    const hosting = res.data?.data?.hosting || [];
    const audition = hosting.find(s => s.auditionFor && s.status === 'open');
    if (!audition) return '';

    const cd = formatCountdown(audition.scheduledAt || audition.date);
    const dateLabel = formatDate(audition.scheduledAt || audition.date);

    // Warm yellow accent for candidates — signals "in-transition" status.
    const YELLOW = '#FFB627';

    return `
      <section class="audition-banner border-2 border-ink-black shadow-hard overflow-hidden relative" style="background: linear-gradient(135deg, ${YELLOW} 0%, #FFCB47 100%);">
        <!-- Diagonal warning stripes top edge -->
        <div class="absolute top-0 left-0 right-0 h-1.5" style="background: repeating-linear-gradient(45deg, #1a1108 0 8px, ${YELLOW} 8px 16px);"></div>

        <!-- Top label strip -->
        <div class="bg-ink-black text-paper-base px-6 py-2 flex items-center justify-between border-b-2 border-ink-black mt-1.5">
          <p class="font-mono uppercase text-[11px] tracking-[.3em] flex items-center gap-2">
            <span class="w-2 h-2 ${cd.live ? 'bg-red-500 animate-pulse' : 'rounded-full'}" style="background: ${cd.live ? '' : YELLOW};"></span>
            Mentor Candidate · ${cd.live ? 'AUDITION LIVE NOW' : 'Awaiting Audition'}
          </p>
          <p class="font-mono text-[11px] uppercase tracking-widest opacity-70">Phase 03 / 05 → MENTOR</p>
        </div>

        <!-- Main body -->
        <div class="p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start relative">
          <!-- Big decorative numeral -->
          <div class="absolute -top-4 -right-4 text-[14rem] font-black opacity-[0.08] leading-none pointer-events-none select-none" style="font-family:'Oswald',sans-serif;">03</div>

          <!-- Left: title + cta -->
          <div class="lg:col-span-7 relative z-10">
            <p class="font-mono uppercase text-[10px] tracking-[.25em] text-ink-black mb-2 flex items-center gap-2">
              <span class="material-symbols-outlined text-[14px]">workspace_premium</span>
              Your moment to earn the badge
            </p>
            <h2 class="text-[clamp(1.6rem,3vw,2.6rem)] font-black uppercase leading-[0.95] tracking-tight mb-3 text-ink-black" style="font-family:'Oswald',sans-serif;">
              Audition<br>scheduled.
            </h2>
            <p class="text-ink-black/80 font-body-md max-w-md mb-5 leading-snug">
              Teach a free 30-minute session. Learners rate you (1–5★). Hit an average of <strong>4.0+ across 3+ reviews</strong> and you're an auto-promoted Mentor.
            </p>

            <div class="flex flex-wrap gap-3 mb-5">
              <a href="#/session" class="bg-ink-black text-paper-base border-2 border-ink-black px-6 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">
                View session →
              </a>
              ${audition.meetingUrl ? `<a href="#/meeting?session=${audition._id}" class="bg-paper-base text-ink-black border-2 border-ink-black px-6 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;text-decoration:none;">
                ${cd.live ? '⚡ Join now' : 'Open room'}
              </a>` : ''}
            </div>

            <!-- Prep checklist -->
            <details class="border-2 border-ink-black bg-paper-base/40">
              <summary class="cursor-pointer px-4 py-3 hover:bg-paper-base/60 font-label-md uppercase text-sm flex justify-between items-center">
                <span class="flex items-center gap-2"><span class="material-symbols-outlined text-[16px]">checklist</span> Audition prep checklist</span>
                <span class="material-symbols-outlined text-[18px]">expand_more</span>
              </summary>
              <ul class="px-4 py-3 space-y-2 text-sm border-t border-ink-black/20">
                ${[
                  'Pick ONE concept you can teach in 30 minutes',
                  'Prepare 2 specific examples — abstract is forgettable',
                  'Test your camera + mic 10 minutes before',
                  'End with a takeaway learners can act on this week',
                  'Be warm — and honest about what you don\'t know'
                ].map((t, i) => `
                  <li class="flex gap-3 items-start">
                    <span class="font-mono text-[10px] mt-1 px-1.5 py-0.5 bg-ink-black text-paper-base font-bold">${String(i + 1).padStart(2, '0')}</span>
                    <span class="text-ink-black/85">${t}</span>
                  </li>
                `).join('')}
              </ul>
            </details>
          </div>

          <!-- Right: countdown card -->
          <div class="lg:col-span-5 relative z-10">
            <div class="border-2 border-ink-black bg-ink-black text-paper-base p-6 shadow-hard relative overflow-hidden">
              <div class="absolute -top-6 -right-6 w-24 h-24 border-2 rotate-12" style="border-color: ${YELLOW};"></div>
              <p class="font-mono uppercase text-[10px] tracking-[.25em] mb-2" style="color: ${YELLOW};">Time until audition</p>
              <p class="text-[clamp(2.8rem,6vw,4.5rem)] font-black leading-none mb-3" style="font-family:'Oswald',sans-serif;">${cd.label}</p>
              <p class="text-sm opacity-80 mb-4">${dateLabel}</p>
              <div class="border-t border-paper-base/20 pt-4 grid grid-cols-2 gap-3 text-[11px] uppercase">
                <div>
                  <p class="text-paper-base/50">Format</p>
                  <p class="font-bold mt-1">Free · 30 min</p>
                </div>
                <div>
                  <p class="text-paper-base/50">Max attendees</p>
                  <p class="font-bold mt-1">${audition.maxParticipants || 10}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    `;
  } catch {
    return '';
  }
}
