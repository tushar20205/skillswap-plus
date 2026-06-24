/* ═══════════════════════════════════════════
   SkillSwap+ — Teaching Dashboard (mentor/admin)
   Brutalist Craft — course management + stats
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import { getMySessions, completeSession } from '../services/session.service.js';
import { getMyCourses, createCourse } from '../services/course.service.js';
import { getMentorInsights, getMyMentorNotes, dismissMentorNote } from '../services/admin.service.js';

const COURSE_CATEGORIES = ['Programming', 'Design', 'Marketing', 'Data Science', 'Languages', 'Business', 'Public Speaking', 'Leadership', 'Other'];

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function initials(name = '?') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export function renderTeaching(container) {
  const user = store.getUserSafe();

  if (!user || (user.role !== 'mentor' && user.role !== 'admin')) {
    container.innerHTML = `
      <div class="bg-surface text-ink-black min-h-[80vh] flex items-center justify-center px-margin-desktop">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard p-10 text-center max-w-md space-y-5">
          <span class="material-symbols-outlined text-5xl text-rust-accent">workspace_premium</span>
          <h1 class="font-display-lg text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Mentors only</h1>
          <p class="font-body-md text-on-surface-variant">Become a mentor to host sessions and track your teaching here.</p>
          <a href="#/mentor-apply" class="inline-block bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;font-family:'Oswald',sans-serif;">Apply to Mentor</a>
        </div>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="w-full max-w-[1280px] mx-auto px-margin-desktop py-8 flex flex-col gap-7 flex-grow">
        <header class="border-b-2 border-ink-black pb-5 flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <div class="flex items-center gap-3 mb-2">
              <span class="material-symbols-outlined text-rust-accent text-3xl" style="font-variation-settings:'FILL' 1;">school</span>
              <h1 class="font-display-lg text-headline-lg uppercase leading-none" style="font-family:'Oswald',sans-serif;">Teaching</h1>
            </div>
            <p class="font-body-md text-on-surface-variant">Your impact at a glance, plus every course you host and who's enrolled.</p>
          </div>
          <a href="#/create-session" class="bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-2 self-start" style="text-decoration:none;font-family:'Oswald',sans-serif;"><span class="material-symbols-outlined">add</span> New Session</a>
        </header>

        <!-- Admin notes (rendered async if any are active) -->
        <div id="mentor-notes-slot"></div>

        <!-- INSIGHTS: hero + counters + activity -->
        <section id="teaching-insights" class="space-y-5">
          <div class="bg-paper-base border-2 border-ink-black p-8 text-center text-on-surface-variant font-label-lg">Loading your impact…</div>
        </section>

        <!-- Courses (paid, multi-class) -->
        <section class="flex flex-col gap-4">
          <div class="flex items-center justify-between border-b-2 border-ink-black pb-2">
            <h2 class="font-headline-md text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Your Courses</h2>
            <button id="open-new-course" class="bg-rust-accent text-paper-base border-2 border-ink-black px-4 py-2 font-label-lg uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">add</span> New Course</button>
          </div>
          <div id="teaching-course-grid" class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div class="col-span-full text-center py-8 text-on-surface-variant font-label-lg">Loading courses…</div>
          </div>
        </section>

        <!-- Free / demo single sessions this mentor hosts -->
        <section class="flex flex-col gap-4">
          <h2 class="font-headline-md text-headline-md uppercase border-b-2 border-ink-black pb-2" style="font-family:'Oswald',sans-serif;">Free &amp; Demo Sessions</h2>
          <div id="teaching-sessions" class="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div class="col-span-full text-center py-8 text-on-surface-variant font-label-lg">Loading sessions…</div>
          </div>
        </section>
      </main>

      <!-- New Course Modal -->
      <div id="new-course-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-ink-black/80 backdrop-blur-sm">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between border-b-2 border-ink-black p-4 sticky top-0 bg-paper-base">
            <h3 class="font-headline-sm text-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">New Course</h3>
            <button id="nc-close" class="w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-container grid place-items-center"><span class="material-symbols-outlined text-[18px]">close</span></button>
          </div>
          <form id="nc-form" class="p-5 space-y-3">
            <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Title</label><input id="nc-title" type="text" required class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="Mastering Modern CSS" /></div>
            <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Description</label><textarea id="nc-desc" rows="3" required class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="What learners will master across the classes (min 10 chars)."></textarea></div>
            <div class="grid grid-cols-3 gap-3">
              <div class="space-y-1 col-span-1"><label class="font-label-md uppercase block font-bold">Price (cr)</label><input id="nc-price" type="number" min="1" max="500" value="10" required class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              <div class="space-y-1 col-span-1"><label class="font-label-md uppercase block font-bold">Seats</label><input id="nc-seats" type="number" min="1" max="200" value="20" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              <div class="space-y-1 col-span-1"><label class="font-label-md uppercase block font-bold">Category</label><select id="nc-cat" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md text-sm">${COURSE_CATEGORIES.map(c => `<option value="${c}">${c}</option>`).join('')}</select></div>
            </div>
            <p class="text-body-sm text-on-surface-variant italic flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-rust-accent">info</span> After creating, add classes from the course's Manage page. Classes are free for enrolled learners.</p>
            <button type="submit" id="nc-submit" class="w-full bg-rust-accent text-paper-base border-2 border-ink-black py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">Create Course</button>
          </form>
        </div>
      </div>

      ${getFooterHTML()}
    </div>`;

  const insightsEl = container.querySelector('#teaching-insights');
  const courseGridEl = container.querySelector('#teaching-course-grid');
  const sessionsEl = container.querySelector('#teaching-sessions');

  function timeAgo(iso) {
    if (!iso) return '';
    const ms = Date.now() - new Date(iso).getTime();
    const min = Math.floor(ms / 60000);
    if (min < 1) return 'just now';
    if (min < 60) return `${min}m ago`;
    const hr = Math.floor(min / 60);
    if (hr < 24) return `${hr}h ago`;
    const d = Math.floor(hr / 24);
    return `${d}d ago`;
  }

  async function load() {
    const [schedule, myCourses, insights] = await Promise.all([
      getMySessions().catch(() => ({ hosting: [], attending: [] })),
      getMyCourses().catch(() => ({ teaching: [], learning: [] })),
      getMentorInsights().catch(() => null)
    ]);

    const hosting = schedule?.hosting || [];
    // Free/demo single sessions only — course classes are managed inside their course.
    const singleSessions = hosting.filter((s) => !s.course);
    const courses = myCourses?.teaching || [];

    const hero = insights?.hero || {};
    const counters = insights?.counters || {};
    const breakdown = insights?.courseBreakdown || [];
    const recent = insights?.recentEarnActivity || [];

    const maxLearners = Math.max(1, ...breakdown.map((b) => b.totalLearners || 0));

    // ── Insights hero + counters ──
    insightsEl.innerHTML = `
      <!-- Hero card -->
      <div class="border-2 border-ink-black shadow-hard bg-ink-black text-paper-base overflow-hidden">
        <div class="px-5 py-2 border-b border-paper-base/10 flex items-center justify-between">
          <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Your Impact</p>
          <p class="font-mono uppercase text-[10px] tracking-widest opacity-50">All-time</p>
        </div>
        <div class="p-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div class="lg:col-span-7">
            <p class="font-mono uppercase text-[10px] tracking-[.25em] opacity-60 mb-2">Lifetime credits earned</p>
            <p class="text-[clamp(2.6rem,6vw,5rem)] font-black leading-[0.9] tracking-tight" style="font-family:'Oswald',sans-serif;">
              ${(hero.creditsEarnedLifetime || 0).toLocaleString()}
            </p>
            <p class="font-mono uppercase text-[11px] tracking-widest mt-2 opacity-70">
              ${(hero.creditsInEscrow || 0).toLocaleString()} cr in escrow · ${hero.uniqueLearners || 0} learner${hero.uniqueLearners === 1 ? '' : 's'} taught
            </p>
          </div>
          <div class="lg:col-span-5 grid grid-cols-3 gap-2">
            ${[
              ['Courses', hero.coursesTaught || 0, 'menu_book'],
              ['Active', counters.activeEnrollments || 0, 'play_circle'],
              ['Done', counters.completedEnrollments || 0, 'task_alt']
            ].map(([label, val, icon]) => `
              <div class="border-2 border-paper-base/30 p-3 text-center">
                <span class="material-symbols-outlined text-[14px] text-rust-accent mb-1 block">${icon}</span>
                <p class="font-black text-2xl leading-none" style="font-family:'Oswald',sans-serif;">${val}</p>
                <p class="font-mono uppercase text-[9px] tracking-widest opacity-70 mt-1">${label}</p>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <!-- Pending actions banner -->
      ${counters.pendingSubmissions ? `
        <div class="bg-rust-accent text-paper-base border-2 border-ink-black p-4 flex items-center justify-between gap-3">
          <div class="flex items-start gap-3 min-w-0">
            <span class="material-symbols-outlined text-2xl">grading</span>
            <div>
              <p class="font-mono uppercase text-[10px] tracking-widest opacity-80">Awaiting review</p>
              <p class="font-bold text-lg" style="font-family:'Oswald',sans-serif;">
                ${counters.pendingSubmissions} submission${counters.pendingSubmissions > 1 ? 's' : ''} need grading
              </p>
            </div>
          </div>
          <a href="#/assignments" class="bg-paper-base text-ink-black border-2 border-ink-black px-4 py-2 font-label-md uppercase text-xs hover:bg-ink-black hover:text-paper-base transition-colors shrink-0" style="text-decoration:none;font-family:'Oswald',sans-serif;">Grade now →</a>
        </div>
      ` : ''}

      <!-- Per-course breakdown + activity row -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">

        <!-- Per-course stats -->
        <div class="lg:col-span-7 border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
          <div class="px-5 py-3 border-b-2 border-ink-black bg-tertiary-fixed flex items-center justify-between">
            <div>
              <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Course Performance</p>
              <p class="font-black text-base leading-none" style="font-family:'Oswald',sans-serif;">By total learners</p>
            </div>
          </div>
          <div class="divide-y divide-ink-black/10">
            ${breakdown.length ? breakdown.sort((a, b) => b.totalLearners - a.totalLearners).slice(0, 5).map((c) => {
              const pct = (c.totalLearners / maxLearners) * 100;
              return `
                <div class="px-5 py-3">
                  <div class="flex items-start justify-between gap-3 mb-2">
                    <div class="min-w-0 flex-grow">
                      <p class="font-bold truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(c.title)}</p>
                      <div class="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-wider text-on-surface-variant mt-1">
                        <span>${escapeHTML(c.skillCategory)}</span>
                        <span>·</span>
                        <span class="text-rust-accent font-bold">${c.priceCredits} cr</span>
                        <span>·</span>
                        <span class="text-deep-forest font-bold">${(c.revenueReleased || 0).toLocaleString()} earned</span>
                        ${c.revenuePending ? `<span class="text-on-surface-variant">+ ${c.revenuePending.toLocaleString()} in escrow</span>` : ''}
                      </div>
                    </div>
                    <p class="font-mono text-sm font-bold tabular-nums shrink-0">${c.totalLearners}</p>
                  </div>
                  <div class="w-full h-1.5 bg-ink-black/10">
                    <div class="h-full bg-rust-accent" style="width:${pct}%"></div>
                  </div>
                  <div class="flex gap-2 mt-1.5 text-[9px] uppercase tracking-widest text-on-surface-variant">
                    <span><strong class="text-ink-black">${c.enrolledActive}</strong> active</span>
                    <span>·</span>
                    <span><strong class="text-ink-black">${c.enrolledCompleted}</strong> completed</span>
                  </div>
                </div>
              `;
            }).join('') : `
              <div class="p-8 text-center text-on-surface-variant text-sm italic">
                No course performance yet. Publish a course to start tracking.
              </div>
            `}
          </div>
        </div>

        <!-- Recent activity feed -->
        <div class="lg:col-span-5 border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
          <div class="px-5 py-3 border-b-2 border-ink-black bg-tertiary-fixed">
            <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Recent Earnings</p>
            <p class="font-black text-base leading-none" style="font-family:'Oswald',sans-serif;">Credits flowing in</p>
          </div>
          <div class="divide-y divide-ink-black/10 max-h-[420px] overflow-y-auto">
            ${recent.length ? recent.map((t) => `
              <div class="px-5 py-3 flex items-start gap-3">
                <div class="w-8 h-8 border-2 border-ink-black bg-deep-forest text-paper-base grid place-items-center shrink-0">
                  <span class="material-symbols-outlined text-[14px]">payments</span>
                </div>
                <div class="flex-grow min-w-0">
                  <p class="text-sm font-bold truncate" style="font-family:'Oswald',sans-serif;">+${t.amount} credits</p>
                  <p class="text-[11px] text-on-surface-variant line-clamp-2 leading-tight">${escapeHTML(t.description || '')}</p>
                  <p class="font-mono text-[9px] uppercase tracking-widest text-on-surface-variant mt-1">${timeAgo(t.createdAt)}</p>
                </div>
              </div>
            `).join('') : `
              <div class="p-8 text-center text-on-surface-variant text-sm italic">
                No recent earnings. Complete a course to release escrow.
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    // ── Courses grid ──
    if (!courses.length) {
      courseGridEl.innerHTML = `
        <div class="col-span-full bg-paper-base border-dashed border-2 border-ink-black p-10 text-center">
          <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3">school</span>
          <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">No courses yet</p>
          <p class="text-on-surface-variant mt-1">Click "New Course" to publish a paid, multi-class course.</p>
        </div>`;
    } else {
      const order = { open: 0, draft: 1, completed: 2, cancelled: 3 };
      courses.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9));
      courseGridEl.innerHTML = courses.map(realCourseCard).join('');
    }

    // ── Free/demo single sessions ──
    if (!singleSessions.length) {
      sessionsEl.innerHTML = `
        <div class="col-span-full bg-paper-base border-dashed border-2 border-ink-black p-8 text-center text-on-surface-variant">
          No free or demo sessions. <a href="#/create-session" class="text-rust-accent font-bold underline">Create one</a> (e.g. a free masterclass).
        </div>`;
    } else {
      const order = { open: 0, full: 1, 'in-progress': 1, completed: 2, cancelled: 3 };
      singleSessions.sort((a, b) => (order[a.status] ?? 9) - (order[b.status] ?? 9) || new Date(a.date) - new Date(b.date));
      sessionsEl.innerHTML = singleSessions.map(courseCard).join('');

      sessionsEl.querySelectorAll('.complete-course-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          if (!confirm('Mark this session complete?')) return;
          btn.disabled = true; btn.textContent = 'COMPLETING…';
          try {
            await completeSession(id);
            showToast('Session completed.', 'success');
            load();
          } catch (err) {
            showToast(err.message || 'Failed to complete', 'error');
            btn.disabled = false; btn.textContent = 'Mark Complete';
          }
        });
      });
    }

    // ── Admin notes (active only) ──
    loadAdminNotes();
  }

  async function loadAdminNotes() {
    const slot = container.querySelector('#mentor-notes-slot');
    if (!slot) return;
    try {
      const { notes, tags } = await getMyMentorNotes();
      if (!notes.length) { slot.innerHTML = ''; return; }

      slot.innerHTML = `
        <section class="border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
          <div class="bg-ink-black text-paper-base px-5 py-2 flex items-center justify-between">
            <p class="font-mono uppercase text-[11px] tracking-[.3em] flex items-center gap-2">
              <span class="material-symbols-outlined text-[14px]">forum</span>
              Notes from admin · ${notes.length}
            </p>
            <p class="font-mono text-[10px] uppercase tracking-widest opacity-70">Dismiss after acting</p>
          </div>
          <div class="divide-y-2 divide-ink-black/10">
            ${notes.map((n) => {
              const tag = tags[n.tag] || { label: n.tag, icon: 'edit_note', tone: 'info' };
              const toneClass = tag.tone === 'warning' ? 'bg-rust-accent/10' : tag.tone === 'good' ? 'bg-deep-forest/10' : 'bg-tertiary-fixed/30';
              return `
                <div class="p-4 ${toneClass} flex items-start gap-3" data-note-id="${n._id}">
                  <span class="material-symbols-outlined text-rust-accent mt-0.5">${tag.icon}</span>
                  <div class="flex-grow min-w-0">
                    <div class="flex items-center gap-2 mb-1">
                      <p class="font-bold uppercase text-sm" style="font-family:'Oswald',sans-serif;">${escapeHTML(tag.label)}</p>
                      <p class="font-mono text-[10px] uppercase tracking-widest text-on-surface-variant ml-auto">${new Date(n.createdAt).toLocaleDateString()}</p>
                    </div>
                    ${n.message ? `<p class="text-sm text-on-surface-variant italic">"${escapeHTML(n.message)}"</p>` : ''}
                    <p class="text-[10px] text-on-surface-variant mt-1 uppercase tracking-wider">From ${escapeHTML(n.admin?.name || 'Admin')}</p>
                  </div>
                  <button class="dismiss-note-btn font-mono text-[10px] uppercase tracking-widest text-on-surface-variant hover:text-rust-accent underline shrink-0" data-id="${n._id}">Dismiss</button>
                </div>
              `;
            }).join('')}
          </div>
        </section>
      `;

      slot.querySelectorAll('.dismiss-note-btn').forEach((btn) => {
        btn.addEventListener('click', async () => {
          const id = btn.getAttribute('data-id');
          btn.disabled = true;
          btn.textContent = 'Dismissing…';
          try {
            await dismissMentorNote(id);
            loadAdminNotes();
          } catch (err) {
            showToast(err.message || 'Could not dismiss', 'error');
            btn.disabled = false;
            btn.textContent = 'Dismiss';
          }
        });
      });
    } catch (e) {
      slot.innerHTML = '';
    }
  }

  function realCourseCard(c) {
    const statusColor = {
      open: 'bg-deep-forest text-paper-base', draft: 'bg-surface-variant text-ink-black',
      completed: 'bg-ink-black text-paper-base', cancelled: 'bg-surface-variant text-ink-black'
    }[c.status] || 'bg-surface-variant text-ink-black';
    return `
      <article class="bg-paper-base border-2 border-ink-black shadow-hard p-5 flex flex-col gap-3">
        <div class="flex items-start justify-between gap-3 border-b border-ink-black/10 pb-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(c.skillCategory)}</span>
              <span class="border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold ${statusColor}">${escapeHTML(c.status)}</span>
              <span class="bg-rust-accent text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${c.priceCredits} cr</span>
            </div>
            <h3 class="font-headline-sm text-headline-sm uppercase font-bold leading-tight truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(c.title)}</h3>
          </div>
        </div>
        <div class="flex items-center gap-4 text-label-md font-label-md uppercase text-on-surface-variant">
          <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">menu_book</span>${c.classCount || 0} classes</span>
          <span class="flex items-center gap-1"><span class="material-symbols-outlined text-[16px]">group</span>${c.enrolledCount || 0}/${c.maxStudents} enrolled</span>
        </div>
        <a href="#/manage-course?id=${c._id}" class="mt-1 text-center bg-ink-black text-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase hover:bg-rust-accent transition-colors" style="text-decoration:none;">Manage Course</a>
      </article>`;
  }

  // ── New Course modal ──
  const ncModal = container.querySelector('#new-course-modal');
  const openNc = () => { ncModal.classList.remove('hidden'); ncModal.classList.add('flex'); };
  const closeNc = () => { ncModal.classList.add('hidden'); ncModal.classList.remove('flex'); };
  container.querySelector('#open-new-course')?.addEventListener('click', openNc);
  container.querySelector('#nc-close')?.addEventListener('click', closeNc);
  ncModal?.addEventListener('click', (e) => { if (e.target === ncModal) closeNc(); });

  container.querySelector('#nc-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = container.querySelector('#nc-submit');
    btn.disabled = true; btn.textContent = 'CREATING…';
    try {
      const course = await createCourse({
        title: container.querySelector('#nc-title').value,
        description: container.querySelector('#nc-desc').value,
        skillCategory: container.querySelector('#nc-cat').value,
        priceCredits: Number(container.querySelector('#nc-price').value || 10),
        maxStudents: Number(container.querySelector('#nc-seats').value || 20)
      });
      showToast('Course created — add classes next.', 'success');
      closeNc();
      if (course?._id) { window.location.hash = `/manage-course?id=${course._id}`; return; }
      load();
    } catch (err) {
      showToast(err.message || 'Failed to create course', 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'Create Course';
    }
  });

  function courseCard(s) {
    const roster = s.participants || [];
    const seats = `${roster.length}/${s.maxParticipants}`;
    const when = new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    const typeBadge = s.isDemo ? 'Demo' : s.isFree ? 'Free' : `${s.creditsRequired} cr`;
    const statusColor = {
      open: 'bg-deep-forest text-paper-base', full: 'bg-tertiary-fixed text-ink-black',
      completed: 'bg-ink-black text-paper-base', cancelled: 'bg-surface-variant text-ink-black'
    }[s.status] || 'bg-surface-variant text-ink-black';

    const rosterHTML = roster.length
      ? `<div class="flex flex-wrap gap-2">${roster.slice(0, 8).map((p) => `
          <span class="inline-flex items-center gap-1.5 bg-surface border-2 border-ink-black px-2 py-1 text-[11px] uppercase font-bold">
            <span class="w-5 h-5 rounded-full bg-primary-fixed border border-ink-black grid place-items-center text-[8px]">${initials(p.name)}</span>
            ${escapeHTML(p.name || 'Learner')}
          </span>`).join('')}${roster.length > 8 ? `<span class="text-on-surface-variant text-[11px] font-bold self-center">+${roster.length - 8} more</span>` : ''}</div>`
      : `<p class="text-on-surface-variant text-body-sm italic">No learners enrolled yet.</p>`;

    const canComplete = s.status === 'open' || s.status === 'full';

    return `
      <article class="bg-paper-base border-2 border-ink-black shadow-hard p-5 flex flex-col gap-4">
        <div class="flex items-start justify-between gap-3 border-b border-ink-black/10 pb-3">
          <div class="min-w-0">
            <div class="flex flex-wrap items-center gap-2 mb-1">
              <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(s.skillCategory)}</span>
              <span class="border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold ${statusColor}">${escapeHTML(s.status)}</span>
              <span class="bg-surface-variant border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${typeBadge}</span>
            </div>
            <h3 class="font-headline-sm text-headline-sm uppercase font-bold leading-tight truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(s.title)}</h3>
            <p class="text-body-sm text-on-surface-variant mt-0.5">${when} · ${escapeHTML(s.startTime)}–${escapeHTML(s.endTime)}</p>
          </div>
          <div class="text-right shrink-0">
            <p class="font-display-lg text-headline-sm leading-none" style="font-family:'Oswald',sans-serif;">${seats}</p>
            <p class="text-[10px] uppercase text-on-surface-variant">Enrolled</p>
          </div>
        </div>
        <div class="space-y-2">
          <p class="font-label-md text-label-md uppercase text-on-surface-variant font-bold">Roster</p>
          ${rosterHTML}
        </div>
        ${canComplete ? `
          <div class="flex justify-end pt-2 border-t border-ink-black/10">
            <button class="complete-course-btn bg-ink-black text-paper-base border-2 border-ink-black px-5 py-2 font-label-lg uppercase hover:bg-rust-accent transition-colors" data-id="${s._id}">Mark Complete</button>
          </div>` : ''}
      </article>`;
  }

  load();
}
