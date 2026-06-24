/* ═══════════════════════════════════════════
   SkillSwap+ — Marketplace Page
   Source: Stitch "Marketplace | Join Session & Refined Footer"
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { getSessions, joinSession } from '../services/session.service.js';
import { getCourses, enrollCourse } from '../services/course.service.js';
import { getMyBookings } from '../services/booking.service.js';
import { getAuditions } from '../services/mentorFeedback.service.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import { getSessionTimeWindow } from '../utils/datetime.js';
import { getLearnerProfile, computeMatch } from '../services/matchEngine.js';
import { matchBadgeHTML, bindMatchBadges } from '../components/match-explainer.js';
import { runSmartSearch } from '../services/smartSearch.js';

const searchText = (o) => `${o.title || ''} ${o.description || ''} ${o.skillCategory || ''} ${(o.tags || []).join(' ')}`;
const esc = (v = '') => String(v).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const initialsOf = (name = '') => name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M';

function renderSearchHint(hint) {
  const el = document.getElementById('smart-search-hint');
  if (!el) return;
  el.innerHTML = hint
    ? `<span class="material-symbols-outlined text-[15px]">auto_fix_high</span><span><b class="uppercase">Smart search</b> · ${hint}</span>`
    : '';
  el.classList.toggle('hidden', !hint);
}

let currentCategory = '';
let currentSearch = '';
let sortByMatch = true; // AI-ranked by default so the feature is front-and-centre

function sessionIdFromBooking(booking) {
  return String(booking?.session?._id || booking?.session || '');
}

export function renderMarketplace(container) {
  const user = store.getUserSafe();
  const learner = getLearnerProfile(user);
  // Maps item-id -> { result, title } so a badge click can open the explainer.
  const courseMatches = new Map();
  const sessionMatches = new Map();

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md">
      <main class="flex-grow w-full max-w-[1280px] mx-auto px-margin-mobile md:px-margin-desktop py-12 flex flex-col gap-16">
        <!-- Hero -->
        <section class="flex flex-col gap-6">
          <div class="flex items-center gap-2 font-label-md text-label-md uppercase text-rust-accent">
            <span>Marketplace</span>
            <span class="material-symbols-outlined text-[16px]">chevron_right</span>
            <span>Real Bookings</span>
          </div>
          <h1 class="font-display-lg text-display-lg uppercase border-b-2 border-ink-black pb-4" style="font-family:'Oswald',sans-serif;">Join real skill sessions.</h1>
          <p class="font-body-lg text-body-lg max-w-3xl">Join instantly — no waiting for approval. Credits are held in escrow the moment you join a paid session and released to the mentor only after completion. Demo and free sessions cost nothing.</p>
        </section>

        <!-- Booking Lifecycle -->
        <section class="bg-tertiary-fixed border-2 border-ink-black p-6">
          <div class="flex flex-col md:flex-row items-start md:items-center gap-4">
            <div class="flex items-center gap-3">
              <span class="material-symbols-outlined text-deep-forest text-3xl" style="font-variation-settings:'FILL' 1;">verified_user</span>
              <h3 class="font-headline-sm text-headline-sm text-deep-forest uppercase">Backend-driven booking lifecycle</h3>
            </div>
            <div class="hidden md:block flex-grow border-t-2 border-dashed border-deep-forest/50 mx-4"></div>
            <div class="font-label-md text-label-md uppercase text-ink-black flex flex-wrap items-center gap-2">
              <span>Join instantly</span> <span class="material-symbols-outlined text-[16px]">arrow_right_alt</span>
              <span>Escrow reserved</span> <span class="material-symbols-outlined text-[16px]">arrow_right_alt</span>
              <span>Jitsi link generated</span> <span class="material-symbols-outlined text-[16px]">arrow_right_alt</span>
              <span class="text-deep-forest font-bold">Completion releases credits</span>
            </div>
          </div>
        </section>

        <!-- AI personalisation banner -->
        <section class="bg-ink-black text-paper-base border-2 border-ink-black p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <span class="material-symbols-outlined text-tertiary-fixed text-3xl" style="font-variation-settings:'FILL' 1;">auto_awesome</span>
            <div>
              <h3 class="font-headline-sm text-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">Personalised by SkillSwap AI</h3>
              <p class="text-sm text-paper-base/70">${learner.hasGoals
                ? `Every course & session is scored for <span class="text-tertiary-fixed font-bold">you</span> — tap any <span class="font-bold">% match</span> badge to see why.`
                : `Add learning goals in your profile to unlock personalised match scores. Showing top picks for now.`}</p>
            </div>
          </div>
          <button id="ai-sort-toggle" class="shrink-0 self-start md:self-auto border-2 border-paper-base font-label-md text-label-md uppercase px-4 py-2 flex items-center gap-2 transition-all ${sortByMatch ? 'bg-rust-accent text-paper-base border-rust-accent' : 'bg-transparent text-paper-base hover:bg-paper-base hover:text-ink-black'}" style="font-family:'Oswald',sans-serif;">
            <span class="material-symbols-outlined text-[18px]">sort</span>
            <span>${sortByMatch ? 'Sorted by AI match' : 'Sort by AI match'}</span>
          </button>
        </section>

        <!-- Courses (paid, multi-class) -->
        <section class="flex flex-col gap-8">
          <div class="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-ink-black pb-2 gap-4">
            <div>
              <h2 class="font-headline-md text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Courses</h2>
              <p class="text-on-surface-variant">Enrol once — credits held in escrow until the mentor completes the course. All classes inside are free.</p>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter" id="courses-grid-container">
            <div class="col-span-3 text-center py-10 text-on-surface-variant font-label-lg">Loading courses...</div>
          </div>
        </section>

        <!-- Mentor Highlights (real mentors, derived from live courses) -->
        <section class="flex flex-col gap-8" id="mentor-highlights-section">
          <div class="flex justify-between items-end border-b-2 border-ink-black pb-2">
            <h2 class="font-headline-md text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Mentor Highlights</h2>
            <span class="font-label-md text-label-md uppercase text-surface-variant bg-ink-black px-2 py-1">Top-rated mentors teaching now</span>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter" id="mentor-highlights-grid">
            <div class="col-span-3 text-center py-8 text-on-surface-variant font-label-md">Loading mentors...</div>
          </div>
        </section>

        <!-- Mentor Auditions -->
        <section class="flex flex-col gap-6">
          <div class="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-ink-black pb-2 gap-4">
            <div>
              <div class="flex items-center gap-3 mb-1">
                <span class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent px-2 py-1 border-2 border-rust-accent">Audition Live</span>
                <span class="text-xs text-on-surface-variant uppercase tracking-wider">Help shape the mentor network</span>
              </div>
              <h2 class="font-headline-md text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Mentor Auditions</h2>
              <p class="text-on-surface-variant mt-1 max-w-2xl">Attend a candidate mentor's free 30-min session. After it ends, rate them — your reviews decide who joins the verified mentor network.</p>
            </div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter" id="auditions-grid-container">
            <div class="col-span-3 text-center py-8 text-on-surface-variant font-label-md">Loading audition sessions...</div>
          </div>
        </section>

        <!-- Available Sessions -->
        <section class="flex flex-col gap-8 mb-12">
          <div class="flex flex-col md:flex-row justify-between items-start md:items-end border-b-2 border-ink-black pb-2 gap-4">
            <h2 class="font-headline-md text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Single Sessions</h2>
            <div class="flex items-center gap-4 w-full md:w-auto">
              <div class="relative flex-grow md:w-64">
                <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-ink-black/50">search</span>
                <input class="w-full bg-paper-base border-2 border-ink-black pl-10 pr-4 py-2 font-label-md text-label-md uppercase focus:outline-none focus:ring-0 focus:border-rust-accent" placeholder="SEARCH — TRY A TYPO" type="text" id="marketplace-search" value="${currentSearch}" />
              </div>
            </div>
          </div>
          <div id="smart-search-hint" class="hidden items-center gap-2 -mt-4 text-rust-accent font-label-md text-label-md uppercase tracking-wide flex"></div>
          <div class="flex gap-2 overflow-x-auto pb-4 no-scrollbar" id="category-filters-container">
            ${['All', 'Design', 'Programming', 'Marketing', 'Business', 'Other'].map(t => {
              const matches = (t === 'All' && !currentCategory) || (currentCategory === t);
              return `<button class="filter-tab-btn font-label-md text-label-md uppercase border-2 border-ink-black px-2 py-1 ${matches ? 'bg-ink-black text-paper-base' : 'bg-paper-base hover:bg-surface-variant'} whitespace-nowrap" data-category="${t === 'All' ? '' : t}">${t}</button>`;
            }).join('')}
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-gutter" id="sessions-grid-container">
            <div class="col-span-3 text-center py-12 text-on-surface-variant font-label-lg">Loading available sessions...</div>
          </div>
        </section>
      </main>
      ${getFooterHTML()}
    </div>
  `;

  // Render the Courses grid (paid, multi-class bundles)
  async function loadCourses() {
    const grid = document.getElementById('courses-grid-container');
    if (!grid) return;

    try {
      // Fetch by category; smart-search (typo/synonym tolerant) runs client-side.
      const { courses: allCourses } = await getCourses({ category: currentCategory });
      const { results: courses, hint } = runSmartSearch(allCourses || [], currentSearch, searchText);
      renderSearchHint(hint);

      // Score every course for this learner, then (optionally) rank by it.
      courseMatches.clear();
      courses.forEach(course => {
        const result = computeMatch(learner, {
          title: course.title,
          description: course.description,
          category: course.skillCategory,
          tags: course.tags || [],
          rating: course.mentor?.rating || 0,
          fillRatio: course.maxStudents ? (course.enrolledCount || 0) / course.maxStudents : 0
        });
        course.__match = result;
        courseMatches.set(String(course._id), { result, title: course.title });
      });
      // Honour search relevance while searching; otherwise rank by AI match.
      if (sortByMatch && !currentSearch) courses.sort((a, b) => (b.__match?.score || 0) - (a.__match?.score || 0));

      if (!courses.length) {
        grid.innerHTML = `
          <div class="col-span-3 bg-surface-bright border-dashed border-2 border-ink-black p-10 text-center">
            <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3 block">school</span>
            <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">No courses yet</p>
            <p class="text-on-surface-variant mt-1">Mentors can publish a course from their Teaching dashboard.</p>
          </div>`;
        return;
      }

      grid.innerHTML = courses.map(course => {
        const isMentor = user && String(course.mentor?._id) === String(user._id);
        const enrolled = course.isEnrolled;
        const full = (course.enrolledCount || 0) >= course.maxStudents;
        const hostInitials = course.mentor?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M';

        let btn;
        if (isMentor) {
          btn = `<a href="#/manage-course?id=${course._id}" class="block text-center bg-ink-black text-paper-base border-2 border-ink-black font-headline-sm uppercase px-6 py-3 w-full shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;font-family:'Oswald',sans-serif;">Manage</a>`;
        } else if (enrolled) {
          btn = `<button class="bg-deep-forest text-paper-base border-2 border-ink-black font-headline-sm uppercase px-6 py-3 w-full opacity-75 cursor-not-allowed" disabled style="font-family:'Oswald',sans-serif;">Enrolled</button>`;
        } else if (full) {
          btn = `<button class="bg-surface-variant text-ink-black border-2 border-ink-black font-headline-sm uppercase px-6 py-3 w-full opacity-60 cursor-not-allowed" disabled style="font-family:'Oswald',sans-serif;">Full</button>`;
        } else {
          btn = `<button class="enroll-course-btn bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm uppercase px-6 py-3 w-full shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" data-id="${course._id}" style="font-family:'Oswald',sans-serif;">Enrol · ${course.priceCredits} cr</button>`;
        }

        return `
          <div class="relative bg-paper-base border-2 border-ink-black flex flex-col p-6 gap-5 shadow-hard hover:-translate-y-0.5 transition-transform">
            ${course.__match ? matchBadgeHTML(course.__match, String(course._id)) : ''}
            <div class="flex justify-between items-start border-b border-ink-black/10 pb-2">
              <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-label-md font-label-md uppercase font-bold">${course.skillCategory}</span>
              <span class="text-rust-accent font-bold font-label-md">${course.priceCredits} CREDITS</span>
            </div>
            <div class="flex-grow">
              <h3 class="font-headline-sm text-headline-sm uppercase font-bold leading-tight mb-2 line-clamp-2" style="font-family:'Oswald',sans-serif;">${course.title}</h3>
              <p class="font-body-md text-body-md line-clamp-3 text-on-surface-variant">${course.description}</p>
            </div>
            <div class="flex items-center gap-4 text-label-md font-label-md uppercase text-on-surface-variant">
              <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">menu_book</span>${course.classCount || 0} classes</span>
              <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">group</span>${course.enrolledCount || 0}/${course.maxStudents}</span>
            </div>
            <div class="flex items-center gap-3 border-t border-ink-black/10 pt-4">
              <div class="w-9 h-9 rounded-full border-2 border-ink-black bg-primary-fixed flex items-center justify-center text-label-md font-bold" style="font-family:'Oswald',sans-serif;">${hostInitials}</div>
              <div>
                <h4 class="font-label-md text-label-md uppercase leading-none font-bold">${course.mentor?.name || 'Mentor'}</h4>
                <p class="text-[10px] text-on-surface-variant mt-0.5">Course mentor</p>
              </div>
            </div>
            ${btn}
          </div>`;
      }).join('');

      bindMatchBadges(grid, courseMatches);

      grid.querySelectorAll('.enroll-course-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true; btn.textContent = 'ENROLLING...';
          try {
            await enrollCourse(id);
            showToast('Enrolled! Credits are held in escrow until the course is completed.', 'success');
            loadCourses();
          } catch (err) {
            showToast(err.message || 'Failed to enrol', 'error');
            btn.disabled = false; btn.textContent = 'Enrol';
          }
        });
      });
    } catch (e) {
      grid.innerHTML = `<div class="col-span-3 text-center py-10 text-rust-accent font-label-lg">Failed to load courses: ${e.message}</div>`;
    }
  }

  // Mentor Highlights — real, top-rated mentors derived from live courses.
  async function loadMentorHighlights() {
    const grid = document.getElementById('mentor-highlights-grid');
    const section = document.getElementById('mentor-highlights-section');
    if (!grid) return;
    try {
      const { courses } = await getCourses({});
      // Group courses by mentor → collect rating + the categories they teach.
      const byMentor = new Map();
      (courses || []).forEach(c => {
        const m = c.mentor;
        if (!m || !m._id) return;
        const key = String(m._id);
        if (!byMentor.has(key)) byMentor.set(key, { mentor: m, cats: new Set(), count: 0 });
        const e = byMentor.get(key);
        if (c.skillCategory) e.cats.add(c.skillCategory);
        e.count += 1;
      });

      const mentors = [...byMentor.values()]
        .sort((a, b) => (b.mentor.rating || 0) - (a.mentor.rating || 0))
        .slice(0, 3);

      if (!mentors.length) {
        // No real mentors yet — hide the section rather than show fakes.
        if (section) section.classList.add('hidden');
        return;
      }
      if (section) section.classList.remove('hidden');

      grid.innerHTML = mentors.map(({ mentor: m, cats, count }) => {
        const bg = (m.rating >= 4.5) ? 'bg-tertiary-fixed' : 'bg-primary-fixed';
        const chips = [...cats].slice(0, 3);
        return `
          <div class="bg-paper-base border-2 border-ink-black flex flex-col p-6 gap-6 shadow-hard">
            <div class="flex items-center gap-4 border-b-2 border-ink-black pb-4">
              <div class="w-16 h-16 rounded-full border-2 border-ink-black overflow-hidden ${bg} flex items-center justify-center font-headline-md text-headline-md" style="font-family:'Oswald',sans-serif;">
                ${m.profilePicture ? `<img src="${esc(m.profilePicture)}" class="w-full h-full object-cover" alt="" />` : initialsOf(m.name)}
              </div>
              <div class="min-w-0">
                <h3 class="font-headline-sm text-headline-sm uppercase truncate" style="font-family:'Oswald',sans-serif;">${esc(m.name || 'Mentor')}</h3>
                <p class="font-body-md text-body-md flex items-center gap-2">
                  ${m.rating > 0 ? `<span class="text-rust-accent font-bold">★ ${m.rating.toFixed(1)}</span> ·` : ''}
                  ${count} course${count > 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <div class="flex flex-wrap gap-2">
              ${chips.length ? chips.map((s, i) => `<span class="font-label-md text-label-md uppercase border-2 border-ink-black px-2 py-1 ${i === 0 ? 'bg-secondary-fixed' : 'bg-surface-variant'}">${esc(s)}</span>`).join('') : '<span class="text-on-surface-variant text-sm italic">New mentor</span>'}
            </div>
            <button class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm text-headline-sm uppercase px-6 py-2 w-full mt-auto shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all highlight-mentor-btn" style="font-family:'Oswald',sans-serif;">View Courses</button>
          </div>`;
      }).join('');

      // "View Courses" scrolls up to the courses grid.
      grid.querySelectorAll('.highlight-mentor-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          document.getElementById('courses-grid-container')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
      });
    } catch (e) {
      if (section) section.classList.add('hidden');
    }
  }

  // Render sessions grid based on current filters
  async function loadSessions() {
    const grid = document.getElementById('sessions-grid-container');
    if (!grid) return;

    try {
      const [result, bookingResult] = await Promise.all([
        getSessions({
          category: currentCategory,
          status: 'open',
          limit: 50 // client-side smart-search + AI ranking need a fuller set (50 = validator max)
        }),
        getMyBookings()
      ]);

      // Exclude course "class" sessions — those are reached through their course.
      const baseSessions = (result?.sessions || []).filter(s => !s.course);
      // Smart search (typo/synonym tolerant) runs client-side.
      const { results: sessions, hint: sHint } = runSmartSearch(baseSessions, currentSearch, searchText);
      if (currentSearch) renderSearchHint(sHint);
      const userBookings = [
        ...(bookingResult?.learning || []),
        ...(bookingResult?.mentoring || [])
      ];

      // AI match score per session (same engine as courses).
      sessionMatches.clear();
      sessions.forEach(session => {
        const max = session.maxParticipants || 0;
        const result2 = computeMatch(learner, {
          title: session.title,
          description: session.description,
          category: session.skillCategory,
          tags: session.tags || [],
          rating: session.host?.rating || 0,
          fillRatio: max ? (session.participants?.length || 0) / max : 0
        });
        session.__match = result2;
        sessionMatches.set(String(session._id), { result: result2, title: session.title });
      });
      // Honour search relevance while searching; otherwise rank by AI match.
      if (sortByMatch && !currentSearch) sessions.sort((a, b) => (b.__match?.score || 0) - (a.__match?.score || 0));

      if (sessions.length > 0) {
        grid.innerHTML = sessions.map(session => {
          const isHost = user && session.host && String(session.host._id) === String(user._id);
          const booking = userBookings.find(item => sessionIdFromBooking(item) === String(session._id) && !['cancelled', 'rejected'].includes(item.status));
          const bookingStatus = booking?.status;
          const isAccepted = bookingStatus === 'accepted';
          const isParticipant = user && Array.isArray(session.participants)
            && session.participants.some(p => String(p?._id || p) === String(user._id));
          const isFreeJoin = session.isDemo || session.isFree;

          // Default: instant-join CTA, labelled by cost.
          let buttonText = isFreeJoin
            ? (session.isDemo ? 'Join Demo (Free)' : 'Join Free')
            : `Join · ${session.creditsRequired} cr`;
          let buttonClass = 'bg-rust-accent text-paper-base shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none';
          let isDisabled = false;

          if (isHost) {
            buttonText = 'Hosting';
            buttonClass = 'bg-surface-variant text-ink-black opacity-50 cursor-not-allowed';
            isDisabled = true;
          } else if (isAccepted) {
            // Paid join created an accepted booking — surface the meeting link when live.
            const isLive = getSessionTimeWindow(session).isLive;
            if (booking?.meetingUrl && isLive) {
              buttonText = 'Join Meeting';
              buttonClass = 'bg-deep-forest text-paper-base shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none';
              isDisabled = false;
            } else {
              buttonText = booking?.meetingUrl ? 'Joined — Upcoming' : 'Joined';
              buttonClass = 'bg-deep-forest text-paper-base opacity-75 cursor-not-allowed';
              isDisabled = true;
            }
          } else if (bookingStatus === 'completed') {
            buttonText = 'Completed';
            buttonClass = 'bg-surface-variant text-ink-black opacity-50 cursor-not-allowed';
            isDisabled = true;
          } else if (isParticipant) {
            // Free/demo join — no booking, but already in the session.
            buttonText = 'Joined';
            buttonClass = 'bg-deep-forest text-paper-base opacity-75 cursor-not-allowed';
            isDisabled = true;
          }

          const hostInitials = session.host?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'M';
          const isLive = isAccepted && getSessionTimeWindow(session).isLive;
          const action = isAccepted && booking?.meetingUrl && isLive
            ? `<a href="#/meeting?booking=${booking._id}" class="border-2 border-ink-black font-headline-sm text-headline-sm uppercase px-6 py-3 w-full transition-all inline-flex items-center justify-center gap-2 ${buttonClass}" style="text-decoration:none;font-family:'Oswald',sans-serif;">
                <span class="material-symbols-outlined text-xl">videocam</span>${buttonText}
              </a>`
            : `<button class="border-2 border-ink-black font-headline-sm text-headline-sm uppercase px-6 py-3 w-full transition-all book-session-btn ${buttonClass}" data-id="${session._id}" ${isDisabled ? 'disabled' : ''} style="font-family:'Oswald',sans-serif;">
                ${buttonText}
              </button>`;

          return `
            <div class="relative bg-paper-base border-2 border-ink-black flex flex-col p-6 gap-6 shadow-hard hover:-translate-y-0.5 transition-transform">
              ${session.__match ? matchBadgeHTML(session.__match, String(session._id)) : ''}
              <div class="flex justify-between items-start border-b border-ink-black/10 pb-2">
                <span class="bg-primary-fixed border border-ink-black px-2 py-0.5 text-label-md font-label-md uppercase font-bold">${session.skillCategory}</span>
                <span class="text-rust-accent font-bold font-label-md">${session.isDemo ? 'DEMO · FREE' : session.isFree ? 'FREE' : session.creditsRequired + ' CREDITS'}</span>
              </div>
              <div>
                <h3 class="font-headline-sm text-headline-sm uppercase font-bold line-clamp-1 mb-2" style="font-family:'Oswald',sans-serif;">${session.title}</h3>
                <p class="font-body-md text-body-md line-clamp-3 text-on-surface-variant">${session.description}</p>
              </div>
              <div class="flex flex-wrap gap-1">
                ${(session.tags || []).slice(0, 3).map(tag => `<span class="bg-surface-variant/40 text-label-md font-label-md border border-ink-black/20 px-2 py-0.5 uppercase">${tag}</span>`).join('')}
              </div>
              <div class="flex items-center gap-4 mt-auto border-t border-ink-black/10 pt-4">
                <div class="w-10 h-10 rounded-full border-2 border-ink-black overflow-hidden bg-primary-fixed flex items-center justify-center font-label-lg font-bold" style="font-family:'Oswald',sans-serif;">${hostInitials}</div>
                <div>
                  <h4 class="font-label-lg text-label-lg uppercase leading-none font-bold">${session.host?.name || 'Vetted Mentor'}</h4>
                  <p class="font-body-sm text-body-sm text-on-surface-variant">${new Date(session.date).toLocaleDateString()} @ ${session.startTime}</p>
                </div>
              </div>
              ${action}
            </div>
          `;
        }).join('');

        bindMatchBadges(grid, sessionMatches);

        // Attach click listeners to join buttons (instant join — no approval)
        grid.querySelectorAll('.book-session-btn').forEach(btn => {
          btn.addEventListener('click', async () => {
            const id = btn.getAttribute('data-id');
            const original = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'JOINING...';
            try {
              const session = await joinSession(id);
              showToast(
                (session?.isDemo || session?.isFree)
                  ? 'You joined the session. See it under Sessions.'
                  : 'You joined! Credits are held in escrow until completion.',
                'success'
              );
              loadSessions();
            } catch (err) {
              showToast(err.message || 'Failed to join session', 'error');
              btn.disabled = false;
              btn.textContent = original;
            }
          });
        });
      } else {
        grid.innerHTML = `
          <div class="col-span-3 bg-surface-bright border-dashed border-2 border-ink-black p-16 flex flex-col items-center justify-center text-center relative overflow-hidden">
            <div class="relative z-10">
              <span class="material-symbols-outlined text-6xl text-ink-black/20 mb-6 block">event_busy</span>
              <h3 class="font-headline-md text-headline-md uppercase mb-2" style="font-family:'Oswald',sans-serif;">No matching sessions right now</h3>
              <p class="font-body-lg text-body-lg text-ink-black/70 max-w-lg mb-8 mx-auto">Try clearing search filters or check back later.</p>
              <a href="#/create-session" class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm text-headline-sm uppercase px-6 py-2 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-2" style="text-decoration:none;font-family:'Oswald',sans-serif;"><span class="material-symbols-outlined text-xl">add</span> CREATE A SESSION</a>
            </div>
          </div>
        `;
      }
    } catch (e) {
      grid.innerHTML = `
        <div class="col-span-3 text-center py-12 text-rust-accent font-label-lg">Failed to retrieve sessions: ${e.message}</div>
      `;
    }
  }

  // Bind filter button clicks
  container.querySelectorAll('.filter-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.filter-tab-btn').forEach(b => {
        b.classList.remove('bg-ink-black', 'text-paper-base');
        b.classList.add('bg-paper-base', 'hover:bg-surface-variant');
      });
      btn.classList.add('bg-ink-black', 'text-paper-base');
      btn.classList.remove('bg-paper-base', 'hover:bg-surface-variant');

      currentCategory = btn.getAttribute('data-category');
      loadCourses();
      loadSessions();
    });
  });

  // Bind highlights button click to scroll down to Available Sessions
  container.querySelectorAll('.highlight-mentor-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('marketplace-search')?.scrollIntoView({ behavior: 'smooth' });
    });
  });

  // Bind AI-match sort toggle
  const aiSortToggle = document.getElementById('ai-sort-toggle');
  aiSortToggle?.addEventListener('click', () => {
    sortByMatch = !sortByMatch;
    aiSortToggle.querySelector('span:last-child').textContent = sortByMatch ? 'Sorted by AI match' : 'Sort by AI match';
    if (sortByMatch) {
      aiSortToggle.classList.add('bg-rust-accent', 'border-rust-accent');
      aiSortToggle.classList.remove('bg-transparent', 'hover:bg-paper-base', 'hover:text-ink-black');
    } else {
      aiSortToggle.classList.remove('bg-rust-accent', 'border-rust-accent');
      aiSortToggle.classList.add('bg-transparent', 'hover:bg-paper-base', 'hover:text-ink-black');
    }
    loadCourses();
    loadSessions();
  });

  // Bind search input events
  const searchInput = document.getElementById('marketplace-search');
  let searchTimeout;
  searchInput?.addEventListener('input', (e) => {
    currentSearch = e.target.value;
    clearTimeout(searchTimeout);
    searchTimeout = setTimeout(() => { loadCourses(); loadSessions(); }, 300);
  });

  // ─── Mentor Auditions section ──────────────
  async function loadAuditions() {
    const grid = document.getElementById('auditions-grid-container');
    if (!grid) return;

    try {
      const auditions = await getAuditions();
      const upcoming = auditions.filter(a => a.status === 'open');

      if (!upcoming.length) {
        grid.innerHTML = `
          <div class="col-span-3 border-2 border-dashed border-ink-black/30 p-8 text-center bg-surface-bright">
            <span class="material-symbols-outlined text-4xl text-ink-black/30 mb-2 block">how_to_vote</span>
            <p class="font-headline-sm uppercase text-ink-black/60" style="font-family:'Oswald',sans-serif;">No auditions running right now</p>
            <p class="text-on-surface-variant text-sm mt-1">When new mentors join, their audition sessions show up here.</p>
          </div>`;
        return;
      }

      grid.innerHTML = upcoming.slice(0, 6).map(a => {
        const candidate = a.auditionFor || {};
        const candidateInitial = candidate.name?.[0]?.toUpperCase() || '?';
        const dateLabel = new Date(a.scheduledAt || a.date).toLocaleDateString(undefined, {
          month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
        });
        const participantCount = a.participants?.length || 0;
        const max = a.maxParticipants || 10;
        const alreadyJoined = user && a.participants?.some(p => String(p) === String(user._id));
        const isOwn = user && String(candidate._id) === String(user._id);

        let cta;
        if (isOwn) {
          cta = `<button class="bg-surface-variant text-ink-black border-2 border-ink-black font-label-md uppercase px-4 py-2.5 w-full text-sm cursor-not-allowed opacity-60" disabled>Your audition</button>`;
        } else if (alreadyJoined) {
          cta = `<a href="#/meeting?session=${a._id}" class="block text-center bg-deep-forest text-paper-base border-2 border-ink-black font-label-md uppercase px-4 py-2.5 w-full text-sm shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;font-family:'Oswald',sans-serif;">Open room →</a>`;
        } else {
          cta = `<button class="join-audition-btn bg-rust-accent text-paper-base border-2 border-ink-black font-label-md uppercase px-4 py-2.5 w-full text-sm shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" data-id="${a._id}" style="font-family:'Oswald',sans-serif;">Attend free →</button>`;
        }

        return `
          <div class="border-2 border-ink-black bg-paper-base shadow-hard flex flex-col overflow-hidden audition-card">
            <!-- Top strip -->
            <div class="bg-ink-black text-paper-base px-4 py-1.5 flex items-center justify-between">
              <p class="font-mono uppercase text-[10px] tracking-[.25em] flex items-center gap-1.5">
                <span class="w-1.5 h-1.5 bg-rust-accent rounded-full"></span>
                Audition
              </p>
              <p class="font-mono text-[10px] uppercase tracking-wider opacity-70">${dateLabel}</p>
            </div>

            <!-- Candidate header -->
            <div class="p-5 flex items-center gap-3 border-b border-ink-black/10">
              <div class="w-12 h-12 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-xl overflow-hidden shrink-0" style="font-family:'Oswald',sans-serif;">
                ${candidate.profilePicture
                  ? `<img src="${candidate.profilePicture}" class="w-full h-full object-cover" alt="" />`
                  : candidateInitial}
              </div>
              <div class="min-w-0">
                <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Candidate</p>
                <p class="font-black text-base truncate" style="font-family:'Oswald',sans-serif;">${candidate.name || 'Unknown'}</p>
              </div>
            </div>

            <!-- Title + bio -->
            <div class="p-5 flex-grow flex flex-col gap-3">
              <h3 class="font-bold uppercase leading-tight line-clamp-2" style="font-family:'Oswald',sans-serif;">${a.title}</h3>
              <p class="text-sm text-on-surface-variant line-clamp-3">${a.description}</p>
              <div class="mt-auto flex items-center gap-3 text-[11px] uppercase tracking-wider text-on-surface-variant border-t border-ink-black/10 pt-3">
                <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">groups</span>${participantCount}/${max}</span>
                <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[14px]">timer</span>${a.duration || 30}m</span>
                <span class="flex items-center gap-1 text-deep-forest font-bold"><span class="material-symbols-outlined text-[14px]">toll</span>Free</span>
              </div>
            </div>

            <!-- CTA -->
            <div class="p-5 pt-0">
              ${cta}
            </div>
          </div>
        `;
      }).join('');

      grid.querySelectorAll('.join-audition-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true; btn.textContent = 'JOINING...';
          try {
            await joinSession(id);
            showToast('Joined! After the session, come back and rate the candidate.', 'success');
            loadAuditions();
          } catch (err) {
            showToast(err.message || 'Could not join audition', 'error');
            btn.disabled = false; btn.textContent = 'Attend free →';
          }
        });
      });
    } catch (e) {
      grid.innerHTML = `<div class="col-span-3 text-center py-6 text-rust-accent font-label-md">Failed to load auditions: ${e.message}</div>`;
    }
  }

  // Initial load
  loadCourses();
  loadMentorHighlights();
  loadAuditions();
  loadSessions();
}
