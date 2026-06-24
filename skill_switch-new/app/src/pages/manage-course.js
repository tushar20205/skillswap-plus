/* ═══════════════════════════════════════════
   SkillSwap+ — Manage Course (mentor/admin)
   Brutalist Craft — classes, roster, complete, assignments
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import { getCourse, addClass, removeClass, completeCourse, deleteCourse } from '../services/course.service.js';

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function initials(name = '?') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function hashParam(name) {
  const [, query = ''] = (window.location.hash || '').split('?');
  return new URLSearchParams(query).get(name);
}

export function renderManageCourse(container) {
  const user = store.getUserSafe();
  const courseId = hashParam('id');

  if (!user || (user.role !== 'mentor' && user.role !== 'admin')) {
    container.innerHTML = `
      <div class="bg-surface text-ink-black min-h-[80vh] flex items-center justify-center px-margin-desktop">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard p-10 text-center max-w-md space-y-4">
          <span class="material-symbols-outlined text-5xl text-rust-accent">block</span>
          <h1 class="font-display-lg text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Mentors only</h1>
          <a href="#/dashboard" class="inline-block bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard" style="text-decoration:none;font-family:'Oswald',sans-serif;">Back</a>
        </div>
      </div>`;
    return;
  }

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="w-full max-w-[1100px] mx-auto px-margin-desktop py-8 flex flex-col gap-6 flex-grow" id="mc-root">
        <div class="text-center py-16 text-on-surface-variant font-label-lg">Loading course…</div>
      </main>
      ${getFooterHTML()}
    </div>`;

  const root = container.querySelector('#mc-root');

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().slice(0, 10);

  async function load() {
    let course;
    try {
      course = await getCourse(courseId);
    } catch (err) {
      root.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }
    if (!course) {
      root.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center">Course not found.</div>`;
      return;
    }

    const classes = course.classes || [];
    const students = course.students || [];
    const now = new Date();
    const upcoming = classes.filter(c => new Date(c.scheduledAt || c.date) >= now);
    const past = classes.filter(c => new Date(c.scheduledAt || c.date) < now);
    const isCompleted = course.status === 'completed';

    root.innerHTML = `
      <a href="#/teaching" class="inline-flex items-center gap-1 font-label-md text-label-md uppercase text-on-surface-variant hover:text-rust-accent w-fit" style="text-decoration:none;"><span class="material-symbols-outlined text-[18px]">arrow_back</span> Teaching</a>

      <!-- Header -->
      <header class="bg-paper-base border-2 border-ink-black shadow-hard p-6 flex flex-col md:flex-row md:items-start md:justify-between gap-4">
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2 mb-2">
            <span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(course.skillCategory)}</span>
            <span class="border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold ${isCompleted ? 'bg-ink-black text-paper-base' : 'bg-deep-forest text-paper-base'}">${escapeHTML(course.status)}</span>
            <span class="bg-rust-accent text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${course.priceCredits} cr</span>
          </div>
          <h1 class="font-display-lg text-headline-lg uppercase leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(course.title)}</h1>
          <p class="font-body-md text-on-surface-variant mt-1 max-w-2xl">${escapeHTML(course.description)}</p>
        </div>
        <div class="flex flex-col gap-2 shrink-0">
          <a href="#/assignments" class="bg-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase shadow-hard hover:bg-surface-container transition-all inline-flex items-center justify-center gap-2" style="text-decoration:none;"><span class="material-symbols-outlined text-[18px]">assignment</span> Assignments</a>
          ${!isCompleted ? `<button id="mc-complete" class="bg-ink-black text-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase hover:bg-rust-accent transition-colors">Mark Course Complete</button>` : ''}
          <button id="mc-delete" class="bg-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase hover:bg-rust-accent hover:text-paper-base transition-all">Delete Course</button>
        </div>
      </header>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Classes -->
        <div class="lg:col-span-8 space-y-5">
          <div class="bg-paper-base border-2 border-ink-black shadow-hard">
            <div class="bg-tertiary border-b-2 border-ink-black p-4 flex items-center justify-between">
              <h2 class="font-label-lg text-paper-base uppercase tracking-widest">Classes (${classes.length})</h2>
            </div>
            <div class="p-5 space-y-5">
              ${!isCompleted ? `
                <form id="mc-class-form" class="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end border-b-2 border-dashed border-ink-black/20 pb-5">
                  <div class="sm:col-span-5 space-y-1"><label class="font-label-md uppercase text-[10px] font-bold block">Class title</label><input id="mc-title" required type="text" class="w-full bg-paper-base border-2 border-ink-black p-2.5 text-sm focus:border-rust-accent focus:outline-none" placeholder="Class 1: Fundamentals" /></div>
                  <div class="sm:col-span-3 space-y-1"><label class="font-label-md uppercase text-[10px] font-bold block">Date</label><input id="mc-date" required type="date" min="${minDate}" value="${minDate}" class="w-full bg-paper-base border-2 border-ink-black p-2 text-sm focus:border-rust-accent focus:outline-none" /></div>
                  <div class="sm:col-span-2 space-y-1"><label class="font-label-md uppercase text-[10px] font-bold block">Start</label><input id="mc-start" required type="time" value="17:00" class="w-full bg-paper-base border-2 border-ink-black p-2 text-sm focus:border-rust-accent focus:outline-none" /></div>
                  <div class="sm:col-span-2 space-y-1"><label class="font-label-md uppercase text-[10px] font-bold block">End</label><input id="mc-end" required type="time" value="18:00" class="w-full bg-paper-base border-2 border-ink-black p-2 text-sm focus:border-rust-accent focus:outline-none" /></div>
                  <div class="sm:col-span-12"><button type="submit" id="mc-add" class="bg-rust-accent text-paper-base border-2 border-ink-black px-5 py-2.5 font-label-lg uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all w-full sm:w-auto">Add Class</button></div>
                </form>` : ''}

              ${classes.length ? `
                ${upcoming.length ? `<p class="font-label-md text-[10px] uppercase font-bold text-on-surface-variant">Upcoming</p>${upcoming.map(classRow).join('')}` : ''}
                ${past.length ? `<p class="font-label-md text-[10px] uppercase font-bold text-on-surface-variant pt-2">Past</p>${past.map(classRow).join('')}` : ''}
              ` : `<p class="text-on-surface-variant text-center py-6 italic">No classes scheduled yet. Add the first one above.</p>`}
            </div>
          </div>
        </div>

        <!-- Roster -->
        <div class="lg:col-span-4">
          <div class="bg-paper-base border-2 border-ink-black shadow-hard">
            <div class="bg-ink-black text-paper-base p-4 flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px]">group</span>
              <h2 class="font-headline-sm text-headline-sm uppercase leading-none" style="font-family:'Oswald',sans-serif;">Enrolled (${students.length}/${course.maxStudents})</h2>
            </div>
            <div class="divide-y divide-ink-black/10">
              ${students.length ? students.map(s => `
                <div class="p-3 flex items-center gap-3">
                  <div class="w-8 h-8 rounded-full border-2 border-ink-black bg-primary-fixed grid place-items-center text-[10px] font-bold" style="font-family:'Oswald',sans-serif;">${initials(s.name)}</div>
                  <p class="font-label-md text-label-md uppercase font-bold truncate">${escapeHTML(s.name || 'Learner')}</p>
                </div>`).join('') : `<p class="p-5 text-center text-on-surface-variant text-sm">No learners enrolled yet.</p>`}
            </div>
            ${students.length && !isCompleted ? `<p class="p-3 text-[10px] uppercase text-on-surface-variant border-t-2 border-ink-black">${students.length} × ${course.priceCredits} cr held in escrow — released when you mark the course complete.</p>` : ''}
          </div>
        </div>
      </div>`;

    // Add class
    root.querySelector('#mc-class-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const start = root.querySelector('#mc-start').value;
      const end = root.querySelector('#mc-end').value;
      if (end <= start) { showToast('End time must be after start time.', 'error'); return; }
      const btn = root.querySelector('#mc-add');
      btn.disabled = true; btn.textContent = 'ADDING…';
      try {
        await addClass(courseId, {
          title: root.querySelector('#mc-title').value,
          date: root.querySelector('#mc-date').value,
          startTime: start,
          endTime: end
        });
        showToast('Class scheduled.', 'success');
        load();
      } catch (err) {
        showToast(err.message || 'Failed to add class', 'error');
        btn.disabled = false; btn.textContent = 'Add Class';
      }
    });

    // Remove class
    root.querySelectorAll('.mc-remove-class').forEach(btn => {
      btn.addEventListener('click', async () => {
        if (!confirm('Remove this class?')) return;
        try {
          await removeClass(courseId, btn.getAttribute('data-id'));
          showToast('Class removed.', 'success');
          load();
        } catch (err) { showToast(err.message || 'Failed to remove', 'error'); }
      });
    });

    // Complete course
    root.querySelector('#mc-complete')?.addEventListener('click', async (e) => {
      if (!confirm('Mark this whole course complete? Escrowed credits will be released to you for every enrolled learner. This cannot be undone.')) return;
      e.target.disabled = true; e.target.textContent = 'RELEASING…';
      try {
        const r = await completeCourse(courseId);
        showToast(r.message || 'Course completed — escrow released.', 'success');
        load();
      } catch (err) {
        showToast(err.message || 'Failed to complete', 'error');
        e.target.disabled = false; e.target.textContent = 'Mark Course Complete';
      }
    });

    // Delete course
    root.querySelector('#mc-delete')?.addEventListener('click', async () => {
      if (!confirm('Delete this course? Active enrolments are refunded and all its classes removed.')) return;
      try {
        await deleteCourse(courseId);
        showToast('Course deleted.', 'success');
        window.location.hash = '/teaching';
      } catch (err) { showToast(err.message || 'Failed to delete', 'error'); }
    });
  }

  function classRow(c) {
    const when = new Date(c.date).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
    return `
      <div class="border-2 border-ink-black bg-surface p-3 flex items-center justify-between gap-3">
        <div class="min-w-0">
          <p class="font-label-lg text-label-lg uppercase font-bold truncate">${escapeHTML(c.title)}</p>
          <p class="text-body-sm text-on-surface-variant">${when} · ${escapeHTML(c.startTime)}–${escapeHTML(c.endTime)} · ${c.participants?.length || 0} attended</p>
        </div>
        <button class="mc-remove-class w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base grid place-items-center shrink-0" data-id="${c._id}" title="Remove class"><span class="material-symbols-outlined text-[16px]">delete</span></button>
      </div>`;
  }

  load();
}
