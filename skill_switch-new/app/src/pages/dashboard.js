/* ═══════════════════════════════════════════
   SkillSwap+ — Dashboard Page
   Source: Stitch "Dashboard | Annotated Layout Updates"
   ═══════════════════════════════════════════ */

import { store } from '../state.js';
import { getFooterHTML } from '../components/footer.js';
import { fetchDashboardAnalytics, fetchMySessions } from '../services/data.layer.js';
import { getAuditionBannerHTML } from '../components/audition-banner.js';
import { openFeedbackModal } from '../components/feedback-modal.js';
import { getPendingFeedback } from '../services/mentorFeedback.service.js';
import { getProfile } from '../services/user.service.js';
import { showToast } from '../components/toast.js';

export function renderDashboard(container) {
  const user = store.getUserSafe();
  const initialCredits = store.get('credits') || 0;
  const userName = user?.name?.split(' ')[0] || 'User';
  const role = user?.role || 'user';

  // ─── Personalised greeting by time of day + role ────
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const roleTagline = {
    user:              'Pick a course, attend a session, post in the community — credits are how you grow.',
    mentor_candidate:  'You\'re one audition away from the mentor badge. Prep well — learners are watching.',
    mentor:            'Your students are showing up. Keep the standard high and the credits will follow.',
    admin:             'Every signup, escrow movement, and audition flows through here. Keep the network healthy.'
  }[role] || 'Ready to level up today?';

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md">
      <main class="max-w-[1440px] mx-auto p-margin-desktop space-y-12">

        <!-- Candidate audition slot (rendered async if role=mentor_candidate) -->
        <div id="audition-banner-slot"></div>

        <!-- Pending feedback prompt (rendered async if learner has un-rated auditions) -->
        <div id="pending-feedback-slot"></div>

        <!-- "Try this" path for first-time learners (rendered async) -->
        <div id="learner-tryit-slot"></div>

        <!-- Header & XP Section -->
        <section class="grid grid-cols-1 lg:grid-cols-12 gap-gutter items-end stagger-children">
          <div class="lg:col-span-7">
            <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent mb-2" id="welcome-greeting">${greeting}, ${userName.toLowerCase()}</p>
            <h1 class="font-headline-lg text-headline-lg text-ink-black mb-2" id="welcome-title">${userName}.</h1>
            <p class="text-body-lg text-on-surface-variant max-w-xl" id="welcome-subtitle">${roleTagline}</p>
          </div>
          <div class="lg:col-span-5">
            <div class="border-2 border-ink-black p-4 bg-tertiary-fixed shadow-hard card-brutalist-hover cursor-pointer">
              <div class="flex justify-between items-center mb-2">
                <span class="font-label-lg text-label-lg uppercase text-ink-black" id="xp-label">Level 1</span>
                <span class="font-label-md text-label-md text-rust-accent font-bold" id="xp-val">0 / 100 XP</span>
              </div>
              <div class="w-full h-4 bg-paper-base border-2 border-ink-black overflow-hidden">
                <div class="h-full bg-rust-accent transition-all duration-500" id="xp-bar" style="width: 0%"></div>
              </div>
            </div>
          </div>
        </section>

        <!-- Stats Row -->
        <section class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter stagger-children">
          <div class="border-2 border-ink-black p-6 bg-paper-base shadow-hard card-brutalist-hover cursor-pointer">
            <p class="font-label-md text-label-md uppercase text-on-surface-variant mb-4">Profile Completion</p>
            <p class="font-headline-md text-headline-md text-ink-black" id="stat-profile">0%</p>
            <div class="mt-4 flex items-center text-deep-forest">
              <span class="material-symbols-outlined text-sm mr-1">check_circle</span>
              <span class="text-label-md">Verified status</span>
            </div>
          </div>
          <div class="border-2 border-ink-black p-6 bg-paper-base shadow-hard card-brutalist-hover cursor-pointer">
            <p class="font-label-md text-label-md uppercase text-on-surface-variant mb-4">Sessions Hosted</p>
            <p class="font-headline-md text-headline-md text-ink-black" id="stat-sessions-hosted">00</p>
            <p class="mt-4 text-label-md text-on-surface-variant">As Host</p>
          </div>
          <div class="border-2 border-ink-black p-6 bg-paper-base shadow-hard card-brutalist-hover cursor-pointer">
            <p class="font-label-md text-label-md uppercase text-on-surface-variant mb-4">Sessions Attended</p>
            <p class="font-headline-md text-headline-md text-ink-black" id="stat-sessions-attended">00</p>
            <p class="mt-4 text-label-md text-on-surface-variant">As Learner</p>
          </div>
          <div class="border-2 border-ink-black p-6 bg-paper-base shadow-hard card-brutalist-hover cursor-pointer">
            <p class="font-label-md text-label-md uppercase text-on-surface-variant mb-4">Credit Delta</p>
            <p class="font-headline-md text-headline-md text-ink-black" id="stat-credit-flow">+0 / -0</p>
            <p class="mt-4 text-label-md text-on-surface-variant">Earned vs Spent</p>
          </div>
        </section>

        <!-- Main Body Grid -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter">
          <!-- Left Side -->
          <div class="lg:col-span-8 space-y-gutter">
            <!-- Recommended -->
            <section>
              <div class="flex justify-between items-center mb-6 border-b-2 border-ink-black pb-4">
                <h2 class="font-headline-sm text-headline-sm uppercase text-ink-black">Recommended For You</h2>
                <a class="text-rust-accent font-label-lg text-label-lg uppercase font-bold hover:underline" href="#/marketplace">See All</a>
              </div>
              <div id="recommendations-container" class="grid grid-cols-1 md:grid-cols-2 gap-gutter">
                <div class="col-span-2 border-2 border-ink-black border-dashed p-8 bg-surface-container-low text-center text-on-surface-variant">Loading recommendations...</div>
              </div>
            </section>

            <!-- Upcoming Sessions -->
            <section>
              <div class="flex justify-between items-center mb-6 border-b-2 border-ink-black pb-4">
                <h2 class="font-headline-sm text-headline-sm uppercase text-ink-black">Upcoming Sessions</h2>
              </div>
              <div class="grid grid-cols-1 md:grid-cols-2 gap-gutter" id="upcoming-sessions-container">
                <div class="border-2 border-ink-black p-12 bg-paper-base flex flex-col items-center justify-center text-center col-span-2">
                  <span class="material-symbols-outlined text-5xl text-on-surface-variant mb-4">event_busy</span>
                  <p class="text-body-lg font-medium text-ink-black mb-6">Loading schedule...</p>
                </div>
              </div>
            </section>
          </div>

          <!-- Right Side -->
          <div class="lg:col-span-4 space-y-gutter">
            ${role === 'admin' ? `
            <!-- Admin: Platform Steward card (admins don't transact) -->
            <div class="border-2 border-ink-black bg-ink-black p-6 shadow-hard text-paper-base relative overflow-hidden">
              <div class="absolute top-0 right-0 w-24 h-24 border-2 border-rust-accent rotate-12 translate-x-6 -translate-y-6 opacity-40"></div>
              <p class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent mb-2">You are the steward</p>
              <p class="text-3xl font-black leading-tight mb-3" style="font-family:'Oswald',sans-serif;">Platform health<br>over personal balance.</p>
              <p class="text-sm opacity-80 mb-5">Admins don't spend credits. You keep the mentor network honest and the credit economy flowing.</p>
              <a href="#/admin" class="bg-rust-accent text-paper-base border-2 border-rust-accent px-4 py-2 inline-block font-label-md uppercase hover:opacity-90 transition-opacity" style="font-family:'Oswald',sans-serif;text-decoration:none;">Open Insights →</a>
            </div>
            ` : `
            <!-- Credit Balance Card -->
            <div class="border-2 border-ink-black bg-rust-accent p-6 shadow-hard text-paper-base relative overflow-hidden card-brutalist-hover cursor-pointer">
              <div class="absolute top-0 right-0 w-24 h-24 bg-paper-base opacity-10 rotate-45 translate-x-10 -translate-y-10"></div>
              <p class="font-label-md text-label-md uppercase mb-2">Credit Balance</p>
              <div class="flex items-baseline gap-2 mb-6">
                <span class="font-display-lg text-display-lg" id="credits-balance">${initialCredits.toLocaleString()}</span>
                <span class="font-headline-sm text-headline-sm uppercase">TKN</span>
              </div>
              <p class="font-label-md text-label-md mb-8 opacity-90">Available for immediate bookings</p>
              <div class="grid grid-cols-2 gap-4">
                <a href="#/marketplace" class="bg-paper-base text-ink-black py-2 border-2 border-ink-black font-label-lg text-label-lg uppercase hover:bg-surface-container-highest transition-colors text-center" style="text-decoration:none;">Spend</a>
                <a href="#/create-session" class="border-2 border-paper-base text-paper-base py-2 font-label-lg text-label-lg uppercase hover:bg-paper-base hover:text-ink-black transition-colors text-center" style="text-decoration:none;">Earn More</a>
              </div>
            </div>
            `}

            <!-- Activity Feed -->
            <div class="border-2 border-ink-black bg-paper-base shadow-hard flex flex-col">
              <div class="p-4 border-b-2 border-ink-black bg-tertiary-fixed flex justify-between items-center">
                <h3 class="font-headline-sm text-headline-sm uppercase text-ink-black">Activity</h3>
                <span class="bg-rust-accent text-paper-base text-label-md px-2 py-0.5 border-2 border-ink-black font-bold" id="activity-badge">0 NEW</span>
              </div>
              <div class="divide-y-2 divide-ink-black/10" id="activity-feed-container">
                <div class="p-8 text-center text-on-surface-variant font-label-md">Loading activities...</div>
              </div>
            </div>
          </div>
        </div>
      </main>

      ${getFooterHTML()}
    </div>
  `;

  // Dynamic async updating
  (async () => {
    try {
      const { data: analytics } = await fetchDashboardAnalytics();
      if (analytics) {
        // Update stats
        const summary = analytics.summary || {};
        document.getElementById('stat-profile').textContent = `${summary.profileCompletion || 0}%`;
        document.getElementById('stat-sessions-hosted').textContent = String(summary.sessionsTaught || 0).padStart(2, '0');
        document.getElementById('stat-sessions-attended').textContent = String(summary.sessionsAttended || 0).padStart(2, '0');
        document.getElementById('stat-credit-flow').textContent = `+${summary.creditsEarned || 0} / -${summary.creditsSpent || 0}`;

        // Update Level and XP based on profile completion
        const completionPct = summary.profileCompletion || 0;
        const level = Math.floor(completionPct / 10) + 1;
        const currentXp = (completionPct % 10) * 100;
        const nextXp = 1000;

        document.getElementById('xp-label').textContent = `Level ${level}`;
        document.getElementById('xp-val').textContent = `${currentXp} / ${nextXp} XP`;
        document.getElementById('xp-bar').style.width = `${(currentXp / nextXp) * 100}%`;

        // Update welcome subtitle based on completion
        if (completionPct < 100) {
          document.getElementById('welcome-subtitle').innerHTML = `Your profile is <span class="text-rust-accent font-bold">${completionPct}%</span> complete. Fill in details to unlock full access.`;
        } else {
          document.getElementById('welcome-subtitle').textContent = `Your profile is fully complete and verified! You are ready to host/attend sessions.`;
        }

        // Update activity feed
        const activities = analytics.recentActivity || [];
        const activityContainer = document.getElementById('activity-feed-container');
        document.getElementById('activity-badge').textContent = `${activities.length} LOGS`;

        if (activities.length > 0) {
          activityContainer.innerHTML = activities.map(act => `
            <div class="p-4 hover:bg-surface-container-low transition-colors flex gap-4">
              <div class="bg-secondary-container border-2 border-ink-black w-10 h-10 flex-shrink-0 flex items-center justify-center">
                <span class="material-symbols-outlined text-secondary">${act.icon || 'info'}</span>
              </div>
              <div class="flex-grow">
                <p class="text-body-md font-medium text-ink-black">${act.title}</p>
                <p class="text-label-md text-on-surface-variant">${act.message}</p>
                <p class="text-label-md text-rust-accent mt-1 font-bold">${new Date(act.createdAt).toLocaleDateString()}</p>
              </div>
            </div>
          `).join('');
        } else {
          activityContainer.innerHTML = `
            <div class="p-4 hover:bg-surface-container-low transition-colors flex gap-4">
              <div class="bg-secondary-container border-2 border-ink-black w-10 h-10 flex-shrink-0 flex items-center justify-center">
                <span class="material-symbols-outlined text-secondary">celebration</span>
              </div>
              <div>
                <p class="text-body-md font-medium text-ink-black">Welcome to SkillSwapPlus!</p>
                <p class="text-label-md text-on-surface-variant">You start with 10 credits. Start learning or teaching today!</p>
                <p class="text-label-md text-rust-accent mt-1 font-bold">${new Date().toLocaleDateString()}</p>
              </div>
            </div>
          `;
        }
      }
    } catch (e) {
      console.warn('[Dashboard] Analytics load failed:', e);
    }
  })();

  (async () => {
    try {
      const { data: schedule } = await fetchMySessions();
      const upcomingContainer = document.getElementById('upcoming-sessions-container');

      const hosting = schedule?.hosting || [];
      const attending = schedule?.attending || [];
      const allSessions = [...hosting, ...attending]
        .filter(s => s.status === 'open' || s.status === 'full' || s.status === 'in-progress')
        .sort((a, b) => new Date(a.date) - new Date(b.date));

      if (allSessions.length > 0) {
        upcomingContainer.innerHTML = allSessions.map(session => {
          const isHost = hosting.some(h => h._id === session._id);
          return `
            <div class="border-2 border-ink-black p-6 bg-paper-base shadow-hard flex flex-col gap-4">
              <div class="flex justify-between items-start border-b border-ink-black/10 pb-2">
                <span class="bg-primary-fixed border border-ink-black px-2 py-0.5 text-label-md font-label-md uppercase font-bold">${session.skillCategory}</span>
                <span class="text-rust-accent font-bold font-label-md">${session.creditsRequired} CREDITS</span>
              </div>
              <h3 class="font-headline-sm uppercase leading-tight font-bold" style="font-family:'Oswald',sans-serif;">${session.title}</h3>
              <div class="flex items-center gap-2 text-label-md font-label-md opacity-70">
                <span class="material-symbols-outlined text-sm">schedule</span>
                <span>${new Date(session.date).toLocaleDateString()} @ ${session.startTime} - ${session.endTime}</span>
              </div>
              <p class="text-body-md line-clamp-2 text-on-surface-variant">${session.description}</p>
              <div class="flex items-center justify-between pt-2 border-t border-ink-black/10 mt-auto">
                <span class="text-label-md uppercase font-bold text-deep-forest">${isHost ? 'Hosting (Teacher)' : 'Attending (Learner)'}</span>
                <a href="#/session" class="bg-ink-black text-paper-base px-4 py-2 border-2 border-ink-black text-label-md uppercase hover:bg-rust-accent hover:text-paper-base transition-colors" style="text-decoration:none;">Manage</a>
              </div>
            </div>
          `;
        }).join('');
      } else {
        upcomingContainer.innerHTML = `
          <div class="border-2 border-ink-black p-12 bg-paper-base flex flex-col items-center justify-center text-center col-span-2">
            <span class="material-symbols-outlined text-5xl text-on-surface-variant mb-4">event_busy</span>
            <p class="text-body-lg font-medium text-ink-black mb-6">Your schedule is completely clear.</p>
            <div class="flex justify-center">
              <a href="#/create-session" class="bg-ink-black text-paper-base px-6 py-2 border-2 border-ink-black font-label-lg text-label-lg uppercase hover:bg-rust-accent transition-colors inline-block" style="text-decoration:none;">
                Schedule a Session
              </a>
            </div>
          </div>
        `;
      }
    } catch (e) {
      console.warn('[Dashboard] Sessions load failed:', e);
      document.getElementById('upcoming-sessions-container').innerHTML = `
        <div class="border-2 border-ink-black p-12 bg-paper-base flex flex-col items-center justify-center text-center col-span-2">
          <span class="material-symbols-outlined text-5xl text-on-surface-variant mb-4">error</span>
          <p class="text-body-lg font-medium text-ink-black mb-6">Failed to load schedule.</p>
        </div>
      `;
    }
  })();

  // ─── Mentor candidate: load audition banner ────
  if (role === 'mentor_candidate') {
    (async () => {
      // Re-fetch the latest profile first — if the candidate just crossed the
      // promotion threshold, hide the banner and celebrate instead of showing it.
      const fresh = await getProfile();
      if (fresh && fresh.role && fresh.role !== 'mentor_candidate') {
        store.setUserFromAPI(fresh);
        const slot = document.getElementById('audition-banner-slot');
        if (slot) slot.innerHTML = '';
        if (fresh.role === 'mentor') {
          showToast('🎉 Congratulations! You are now a verified Mentor.', 'success');
          setTimeout(() => { window.location.hash = '/teaching'; }, 1500);
        }
        return;
      }
      const html = await getAuditionBannerHTML(user?._id);
      const slot = document.getElementById('audition-banner-slot');
      if (slot && html) slot.innerHTML = html;
    })();
  }

  // ─── Learner: pending feedback prompt ──────────
  (async () => {
    try {
      const pending = await getPendingFeedback();
      const slot = document.getElementById('pending-feedback-slot');
      if (!slot || !pending.length) return;

      // Compact ribbon — single line, takes minimal vertical space.
      const first = pending[0];
      const candidate = first.auditionFor || {};
      const initial = candidate.name?.[0]?.toUpperCase() || '?';

      slot.innerHTML = `
        <div class="border-2 border-ink-black bg-paper-base flex items-center gap-4 px-5 py-3 shadow-hard">
          <div class="w-9 h-9 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-sm shrink-0" style="font-family:'Oswald',sans-serif;">
            ${candidate.profilePicture
              ? `<img src="${candidate.profilePicture}" class="w-full h-full object-cover" />`
              : initial}
          </div>
          <div class="flex-grow min-w-0">
            <p class="font-mono uppercase text-[10px] tracking-widest text-rust-accent">Audition feedback pending</p>
            <p class="text-sm truncate">
              <span class="font-bold">${candidate.name || 'Candidate'}</span>
              <span class="text-on-surface-variant"> · ${first.title}</span>
            </p>
          </div>
          ${pending.length > 1 ? `<p class="text-[11px] uppercase tracking-wider text-on-surface-variant font-bold hidden sm:block">+${pending.length - 1} more</p>` : ''}
          <button class="rate-now-btn bg-rust-accent text-paper-base border-2 border-ink-black px-4 py-2 font-label-md uppercase text-xs shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all shrink-0"
            data-session-id="${first._id}"
            data-session-title="${(first.title || '').replace(/"/g, '&quot;')}"
            data-candidate-name="${(candidate.name || '').replace(/"/g, '&quot;')}"
            data-candidate-pic="${candidate.profilePicture || ''}"
            style="font-family:'Oswald',sans-serif;">
            Rate →
          </button>
        </div>
      `;

      slot.querySelectorAll('.rate-now-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          openFeedbackModal({
            sessionId: btn.dataset.sessionId,
            sessionTitle: btn.dataset.sessionTitle,
            candidate: {
              name: btn.dataset.candidateName,
              profilePicture: btn.dataset.candidatePic
            },
            onSubmit: () => {
              // Reload dashboard so the rated session disappears.
              const slot = document.getElementById('pending-feedback-slot');
              if (slot) slot.innerHTML = '';
              // Re-fetch to update remaining pending list.
              setTimeout(() => location.reload(), 800);
            }
          });
        });
      });
    } catch (e) {
      console.warn('[Dashboard] pending feedback load failed:', e);
    }
  })();

  // ─── Recommendations: skill-matched courses, fallback to top open courses ───
  (async () => {
    const slot = document.getElementById('recommendations-container');
    if (!slot) return;
    try {
      const { getCourses } = await import('../services/course.service.js');
      const { courses = [] } = await getCourses({ limit: 12 });

      const wantedSet = new Set((user?.skillsWanted || []).map((s) => s.toLowerCase()));
      const openCourses = courses.filter((c) => c.status === 'open' && !c.isEnrolled);

      // Try to match learner's wanted skills against course titles + category.
      let recs = openCourses.filter((c) => {
        const title = (c.title || '').toLowerCase();
        const cat = (c.skillCategory || '').toLowerCase();
        for (const w of wantedSet) {
          if (title.includes(w) || cat.includes(w)) return true;
        }
        return false;
      });

      // Fallback: top open courses by enrollment (filling up = popular).
      if (recs.length < 2) {
        recs = openCourses.sort((a, b) => (b.enrolledCount || 0) - (a.enrolledCount || 0)).slice(0, 4);
      } else {
        recs = recs.slice(0, 4);
      }

      if (!recs.length) {
        slot.innerHTML = `
          <div class="col-span-2 border-2 border-ink-black border-dashed p-10 bg-surface-container-low text-center">
            <span class="material-symbols-outlined text-4xl text-rust-accent mb-3 block">school</span>
            <p class="font-headline-sm uppercase mb-1" style="font-family:'Oswald',sans-serif;">Marketplace is warming up</p>
            <p class="text-on-surface-variant text-sm mb-4">No open courses yet. Check back soon, or browse the full marketplace.</p>
            <a href="#/marketplace" class="bg-ink-black text-paper-base px-6 py-2 border-2 border-ink-black font-label-md uppercase inline-block hover:bg-rust-accent transition-colors" style="text-decoration:none;font-family:'Oswald',sans-serif;">Browse marketplace</a>
          </div>`;
        return;
      }

      const isPersonalised = wantedSet.size > 0 && recs.some((c) => {
        const t = `${c.title} ${c.skillCategory}`.toLowerCase();
        for (const w of wantedSet) if (t.includes(w)) return true;
        return false;
      });

      slot.innerHTML = `
        ${isPersonalised ? '' : `<div class="col-span-2 -mb-2 flex items-center gap-2 text-[10px] uppercase font-mono tracking-widest text-on-surface-variant"><span class="material-symbols-outlined text-[14px]">trending_up</span>Popular this week — personalised picks unlock when you add skills</div>`}
        ${recs.map((c) => `
          <a href="#/marketplace" class="block border-2 border-ink-black bg-paper-base p-5 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;color:inherit;">
            <div class="flex items-start justify-between gap-2 mb-2">
              <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${c.skillCategory}</span>
              <span class="bg-rust-accent text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${c.priceCredits} cr</span>
            </div>
            <p class="font-bold leading-tight mb-1 line-clamp-2" style="font-family:'Oswald',sans-serif;">${c.title}</p>
            <p class="text-xs text-on-surface-variant line-clamp-2 mb-3">${c.description}</p>
            <div class="flex items-center gap-3 text-[10px] uppercase tracking-wider text-on-surface-variant border-t border-ink-black/10 pt-2">
              <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[12px]">menu_book</span>${c.classCount || 0} classes</span>
              <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[12px]">group</span>${c.enrolledCount || 0}/${c.maxStudents}</span>
            </div>
          </a>
        `).join('')}
      `;
    } catch (e) {
      slot.innerHTML = `<div class="col-span-2 border-2 border-ink-black p-6 text-center text-rust-accent text-sm">Couldn't load recommendations.</div>`;
    }
  })();

  // ─── Learner "Try this" guided path ──────────────
  if (role === 'user') {
    (async () => {
      try {
        const { getMyCourses } = await import('../services/course.service.js');
        const { learning } = await getMyCourses();
        const slot = document.getElementById('learner-tryit-slot');
        if (!slot) return;

        // Only show if the learner hasn't enrolled yet — keeps it as an onboarding nudge.
        if (learning && learning.length > 0) return;

        slot.innerHTML = `
          <section class="border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
            <div class="bg-ink-black text-paper-base px-6 py-2 flex items-center justify-between">
              <p class="font-mono uppercase text-[11px] tracking-[.3em] flex items-center gap-2">
                <span class="material-symbols-outlined text-[14px]">explore</span>
                Try this · Your first 3 minutes
              </p>
            </div>
            <div class="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
              ${[
                { num: '01', icon: 'storefront',    title: 'Browse the Marketplace', desc: 'See real courses + free auditions you can join.', href: '#/marketplace', color: 'bg-tertiary-fixed' },
                { num: '02', icon: 'how_to_vote',   title: 'Attend an audition',     desc: 'Sit in on a mentor candidate. Rate them after.',  href: '#/marketplace', color: 'bg-rust-accent text-paper-base' },
                { num: '03', icon: 'groups',        title: 'Post in Community',      desc: 'Share what you\'re learning. Upvotes earn reputation.', href: '#/community', color: 'bg-paper-base' }
              ].map((step) => `
                <a href="${step.href}" class="block group border-2 border-ink-black p-4 hover:translate-x-0.5 hover:translate-y-0.5 transition-all bg-paper-base" style="text-decoration:none;color:inherit;">
                  <div class="flex items-start justify-between mb-3">
                    <span class="font-mono text-xs font-black px-2 py-1 border-2 border-ink-black ${step.color}" style="font-family:'Oswald',sans-serif;">${step.num}</span>
                    <span class="material-symbols-outlined text-rust-accent group-hover:translate-x-1 transition-transform">${step.icon}</span>
                  </div>
                  <p class="font-bold uppercase text-base mb-1" style="font-family:'Oswald',sans-serif;">${step.title}</p>
                  <p class="text-xs text-on-surface-variant leading-snug">${step.desc}</p>
                </a>
              `).join('')}
            </div>
          </section>
        `;
      } catch (e) { /* non-blocking */ }
    })();
  }

  // Shadow-hard press effect
  const cards = container.querySelectorAll('.shadow-hard:not(.card-brutalist-hover)');
  cards.forEach(card => {
    card.addEventListener('mousedown', () => {
      card.style.transform = 'translate(2px, 2px)';
      card.style.boxShadow = '2px 2px 0px 0px rgba(26,17,8,1)';
    });
    card.addEventListener('mouseup', () => { card.style.transform = ''; card.style.boxShadow = ''; });
    card.addEventListener('mouseleave', () => { card.style.transform = ''; card.style.boxShadow = ''; });
  });
}
