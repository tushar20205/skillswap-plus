/* ═══════════════════════════════════════════
   SkillSwap+ — My Courses (learner view)
   Track enrolled courses: past & upcoming classes + assignments
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { store } from '../state.js';
import { getMyCourses } from '../services/course.service.js';
import { getSessionTimeWindow } from '../utils/datetime.js';

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function classMeetingUrl(c) {
  return c.meetingUrl || `https://meet.jit.si/skillswap-class-${c._id}`;
}

export function renderMyCourses(container) {
  store.getUserSafe();

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="w-full max-w-[1100px] mx-auto px-margin-desktop py-8 flex flex-col gap-6 flex-grow">
        <header class="border-b-2 border-ink-black pb-5 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div class="flex items-center gap-3 mb-2">
              <span class="material-symbols-outlined text-rust-accent text-3xl" style="font-variation-settings:'FILL' 1;">menu_book</span>
              <h1 class="font-display-lg text-headline-lg uppercase leading-none" style="font-family:'Oswald',sans-serif;">My Courses</h1>
            </div>
            <p class="font-body-md text-on-surface-variant">Every course you're enrolled in, with all past and upcoming classes in one place.</p>
          </div>
          <a href="#/marketplace" class="bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-2 self-start" style="text-decoration:none;font-family:'Oswald',sans-serif;"><span class="material-symbols-outlined">storefront</span> Browse Courses</a>
        </header>

        <div id="mycourses-list" class="flex flex-col gap-6">
          <div class="text-center py-16 text-on-surface-variant font-label-lg">Loading your courses…</div>
        </div>
      </main>
      ${getFooterHTML()}
    </div>`;

  const listEl = container.querySelector('#mycourses-list');

  async function load() {
    let learning;
    try {
      const data = await getMyCourses();
      learning = data?.learning || [];
    } catch {
      learning = [];
    }

    if (!learning.length) {
      listEl.innerHTML = `
        <div class="bg-paper-base border-dashed border-2 border-ink-black p-12 text-center">
          <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3">school</span>
          <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">You're not enrolled in any courses yet</p>
          <p class="text-on-surface-variant mt-1 mb-5">Find a course in the marketplace and enrol — credits stay in escrow until it's completed.</p>
          <a href="#/marketplace" class="inline-block bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-2.5 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;font-family:'Oswald',sans-serif;">Browse Courses</a>
        </div>`;
      return;
    }

    listEl.innerHTML = learning.map(courseBlock).join('');
  }

  function classLine(c, isUpcoming) {
    const when = new Date(c.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    const live = isUpcoming && getSessionTimeWindow(c).isLive;
    const action = live
      ? `<a href="#/meeting?session=${c._id}" class="bg-rust-accent text-paper-base border-2 border-ink-black px-4 py-1.5 font-label-md uppercase text-[11px] shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-1.5" style="text-decoration:none;"><span class="material-symbols-outlined text-[14px]">videocam</span> Join</a>`
      : isUpcoming
      ? `<span class="text-label-md text-[11px] uppercase text-on-surface-variant font-bold">Upcoming</span>`
      : `<span class="text-label-md text-[11px] uppercase text-on-surface-variant/60 font-bold">Done</span>`;
    return `
      <div class="flex items-center justify-between gap-3 border-2 border-ink-black bg-surface p-3">
        <div class="min-w-0">
          <p class="font-label-lg text-label-lg uppercase font-bold truncate">${escapeHTML(c.title)}</p>
          <p class="text-body-sm text-on-surface-variant">${when} · ${escapeHTML(c.startTime)}–${escapeHTML(c.endTime)}</p>
        </div>
        ${action}
      </div>`;
  }

  function courseBlock(item) {
    const course = item.course || {};
    const upcoming = item.upcoming || [];
    const past = item.past || [];
    const done = item.enrollmentStatus === 'completed';

    return `
      <article class="bg-paper-base border-2 border-ink-black shadow-hard">
        <div class="p-5 border-b-2 border-ink-black flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(course.skillCategory || '')}</span>
              ${done ? `<span class="bg-ink-black text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">Completed</span>` : `<span class="bg-deep-forest text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">Active</span>`}
            </div>
            <h2 class="font-headline-md text-headline-sm uppercase font-bold leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(course.title || 'Course')}</h2>
            <p class="text-body-sm text-on-surface-variant mt-0.5">Mentor: <span class="font-bold">${escapeHTML(course.mentor?.name || 'Mentor')}</span></p>
          </div>
          <a href="#/assignments" class="bg-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase shadow-hard hover:bg-surface-container transition-all inline-flex items-center justify-center gap-2 shrink-0" style="text-decoration:none;"><span class="material-symbols-outlined text-[18px]">assignment</span> Assignments</a>
        </div>
        <div class="p-5 grid grid-cols-1 md:grid-cols-2 gap-5">
          <div class="space-y-2">
            <p class="font-label-md text-[10px] uppercase font-bold text-on-surface-variant">Upcoming Classes (${upcoming.length})</p>
            ${upcoming.length ? upcoming.map(c => classLine(c, true)).join('') : `<p class="text-on-surface-variant text-sm italic">No upcoming classes scheduled.</p>`}
          </div>
          <div class="space-y-2">
            <p class="font-label-md text-[10px] uppercase font-bold text-on-surface-variant">Past Classes (${past.length})</p>
            ${past.length ? past.map(c => classLine(c, false)).join('') : `<p class="text-on-surface-variant text-sm italic">No past classes yet.</p>`}
          </div>
        </div>
      </article>`;
  }

  load();
}
