/* ═══════════════════════════════════════════
   SkillSwap+ — Assignments Page (role-aware)
   - Students: view, mark complete, upload proof, see feedback
   - Mentors/Admins: create (drag & drop), track submissions, review
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import {
  getMyAssignments,
  submitAssignment,
  submitAssignmentWithFile,
  createAssignment,
  updateAssignment,
  deleteAssignment,
  gradeSubmission
} from '../services/assignment.service.js';
import { getMySessions } from '../services/session.service.js';

// ─── Page-level state ───────────────────────
let assignments = [];
let hostingSessions = [];
let activeTab = 'All';            // student filter: All | Pending | Submitted | Graded
let mentorTab = 'teaching';       // mentor top-level view: teaching | learning
let isMentor = false;
let selectedTaskFile = null;      // file chosen in the New/Edit Assignment modal
let editingAssignmentId = null;   // null = create mode, else edit mode
let openDrawers = new Set();      // assignment ids whose submissions drawer is open (persist across reloads)

// ─── Helpers ────────────────────────────────
function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatDate(dateString) {
  if (!dateString) return 'No date';
  const date = new Date(dateString);
  return date.toLocaleString([], {
    month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit'
  });
}

function toDatetimeLocal(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  // Adjust to local timezone for the datetime-local input
  const tzOffset = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tzOffset).toISOString().slice(0, 16);
}

function getDueDateColorClass(dueDateString, isClosed) {
  if (isClosed) return 'text-on-surface-variant/50';
  const diffHours = (new Date(dueDateString) - new Date()) / (1000 * 60 * 60);
  if (diffHours < 0) return 'text-rust-accent font-bold';
  if (diffHours <= 24) return 'text-amber-600 font-bold';
  return 'text-emerald-600';
}

function currentUserId() {
  return store.getUserSafe()._id;
}

function isHostOf(assign) {
  const me = String(currentUserId());
  const mentorId = assign.mentor?._id || assign.mentor;
  const hostId = assign.session?.host?._id || assign.session?.host;
  return String(mentorId) === me || String(hostId) === me;
}

function mySubmission(assign) {
  const me = String(currentUserId());
  return assign.submissions?.find(s => String(s.student?._id || s.student) === me);
}

// ─── Entry point ────────────────────────────
export function renderAssignments(container) {
  const role = store.getUserSafe().role;
  isMentor = role === 'mentor' || role === 'admin';

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col justify-between">
      <main class="max-w-[1280px] w-full mx-auto px-margin-desktop py-12 flex flex-col gap-8 flex-grow">

        <section class="flex flex-col md:flex-row justify-between items-start md:items-center gap-6 border-b-2 border-ink-black pb-6">
          <div>
            <h1 class="font-display-lg text-headline-lg uppercase mb-2" style="font-family:'Oswald',sans-serif;">Assignments</h1>
            <p class="font-body-md text-on-surface-variant max-w-xl">
              ${isMentor
                ? 'Create assignments, track who has submitted, and review student work.'
                : 'View your skill-exchange assignments and upload your homework.'}
            </p>
          </div>
          ${isMentor ? `
            <button id="open-create-assignment" class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm uppercase px-5 py-3 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all flex items-center gap-2 shrink-0" style="font-family:'Oswald',sans-serif;">
              <span class="material-symbols-outlined">add</span>
              New Assignment
            </button>
          ` : ''}
        </section>

        ${isMentor ? `
          <div class="flex gap-2 border-b-2 border-ink-black/10 pb-2">
            <button class="mentor-tab-btn font-label-md text-label-md uppercase border-2 border-ink-black px-4 py-2 font-bold transition-all" data-mtab="teaching">Teaching</button>
            <button class="mentor-tab-btn font-label-md text-label-md uppercase border-2 border-ink-black px-4 py-2 font-bold transition-all" data-mtab="learning">My Learning</button>
          </div>
        ` : ''}

        <div id="assignments-content" class="flex flex-col gap-8">
          <div class="flex items-center justify-center p-16">
            <span class="material-symbols-outlined text-4xl text-rust-accent animate-spin">sync</span>
            <span class="font-headline-sm uppercase ml-3" style="font-family:'Oswald',sans-serif;">Loading Assignments...</span>
          </div>
        </div>
      </main>

      ${homeworkModalHTML()}
      ${assignmentModalHTML()}

      ${getFooterHTML()}
    </div>
  `;

  // Static bindings
  document.getElementById('close-homework-modal').addEventListener('click', closeHomeworkModal);
  document.getElementById('homework-form').addEventListener('submit', handleHomeworkSubmit);

  if (isMentor) {
    document.getElementById('open-create-assignment').addEventListener('click', () => openAssignmentModal());
    document.getElementById('close-assignment-modal').addEventListener('click', closeAssignmentModal);
    document.getElementById('assignment-form').addEventListener('submit', handleAssignmentSubmit);
    bindDropzone();
    document.querySelectorAll('.mentor-tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        mentorTab = btn.getAttribute('data-mtab');
        renderRoot();
      });
    });
  }

  loadAssignments();
}

async function loadAssignments() {
  const contentArea = document.getElementById('assignments-content');
  if (!contentArea) return;

  try {
    const tasks = [getMyAssignments()];
    if (isMentor) tasks.push(getMySessions());
    const [fetchedAssignments, sessionData] = await Promise.all(tasks);
    assignments = fetchedAssignments || [];
    if (isMentor && sessionData) hostingSessions = sessionData.hosting || [];
    renderRoot();
  } catch (err) {
    contentArea.innerHTML = `
      <div class="text-center py-8 text-rust-accent font-label-lg bg-paper-base border-2 border-ink-black">
        Failed to load assignments: ${escapeHTML(err.message)}
      </div>`;
  }
}

// ─── Root router (role + tab) ───────────────
function renderRoot() {
  // Refresh mentor tab active styles
  if (isMentor) {
    document.querySelectorAll('.mentor-tab-btn').forEach(btn => {
      const active = btn.getAttribute('data-mtab') === mentorTab;
      btn.classList.toggle('bg-ink-black', active);
      btn.classList.toggle('text-paper-base', active);
      btn.classList.toggle('bg-paper-base', !active);
      btn.classList.toggle('hover:bg-surface-variant', !active);
    });
  }

  if (isMentor && mentorTab === 'teaching') {
    renderMentorDashboard();
  } else {
    renderLearningView();
  }
}

/* ═══════════════════════════════════════════
   MENTOR — Assignment analysis panel
   ═══════════════════════════════════════════ */
function renderAssignmentAnalysis(teaching, agg) {
  const { totalSubs, awaitingReview, graded, returned, avgGrade } = agg;
  const reviewed = graded + returned;
  const reviewRate = totalSubs ? Math.round((reviewed / totalSubs) * 100) : 0;

  // Per-assignment breakdown rows (only those with at least one submission).
  const rows = teaching
    .map(a => {
      const subs = a.submissions || [];
      if (!subs.length) return '';
      const g = subs.filter(s => s.status === 'graded');
      const aw = subs.filter(s => s.status === 'submitted' || s.status === 'late').length;
      const ret = subs.filter(s => s.status === 'returned').length;
      const gradedVals = g.map(s => s.grade).filter(v => typeof v === 'number');
      const avg = gradedVals.length ? Math.round(gradedVals.reduce((x, y) => x + y, 0) / gradedVals.length) : null;
      const n = subs.length;
      const pct = (x) => `${Math.round((x / n) * 100)}%`;
      return `
        <div class="border-2 border-ink-black/15 p-4">
          <div class="flex items-center justify-between gap-3 mb-2">
            <p class="font-bold uppercase text-sm truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(a.title)}</p>
            <span class="font-mono text-[11px] uppercase whitespace-nowrap ${avg !== null ? (avg >= 80 ? 'text-deep-forest' : 'text-rust-accent') : 'text-on-surface-variant'}">${avg !== null ? `avg ${avg}` : 'ungraded'}</span>
          </div>
          <div class="h-3 border-2 border-ink-black flex overflow-hidden">
            ${g.length ? `<div class="bg-deep-forest" style="width:${pct(g.length)}" title="Graded: ${g.length}"></div>` : ''}
            ${aw ? `<div class="bg-amber-400" style="width:${pct(aw)}" title="Awaiting: ${aw}"></div>` : ''}
            ${ret ? `<div class="bg-rust-accent" style="width:${pct(ret)}" title="Needs revision: ${ret}"></div>` : ''}
          </div>
          <div class="flex gap-4 mt-2 font-mono text-[10px] uppercase tracking-wider text-on-surface-variant">
            <span>${n} submitted</span>
            <span class="text-deep-forest">${g.length} graded</span>
            ${aw ? `<span class="text-amber-600">${aw} awaiting</span>` : ''}
            ${ret ? `<span class="text-rust-accent">${ret} revision</span>` : ''}
          </div>
        </div>`;
    })
    .filter(Boolean)
    .join('');

  return `
    <section class="border-2 border-ink-black bg-paper-base shadow-hard">
      <div class="bg-ink-black text-paper-base px-5 py-2 flex items-center gap-2">
        <span class="material-symbols-outlined text-[18px]" style="font-variation-settings:'FILL' 1;">analytics</span>
        <h3 class="font-mono uppercase text-[11px] tracking-[.3em]">Assignment Analysis</h3>
      </div>
      <div class="p-5 grid grid-cols-2 md:grid-cols-4 gap-5 border-b-2 border-ink-black/10">
        <div>
          <p class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold mb-1">Avg grade</p>
          <p class="font-black leading-none ${avgGrade !== null && avgGrade >= 80 ? 'text-deep-forest' : 'text-ink-black'}" style="font-family:'Oswald',sans-serif;font-size:34px;">${avgGrade !== null ? avgGrade : '—'}<span class="text-base text-on-surface-variant">${avgGrade !== null ? '/100' : ''}</span></p>
        </div>
        <div>
          <p class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold mb-1">Reviewed</p>
          <p class="font-black leading-none" style="font-family:'Oswald',sans-serif;font-size:34px;">${reviewRate}<span class="text-base text-on-surface-variant">%</span></p>
          <p class="font-mono text-[10px] text-on-surface-variant mt-1">${reviewed} of ${totalSubs} subs</p>
        </div>
        <div>
          <p class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold mb-1">Awaiting</p>
          <p class="font-black leading-none ${awaitingReview ? 'text-amber-600' : 'text-ink-black'}" style="font-family:'Oswald',sans-serif;font-size:34px;">${awaitingReview}</p>
        </div>
        <div>
          <p class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold mb-1">Needs revision</p>
          <p class="font-black leading-none ${returned ? 'text-rust-accent' : 'text-ink-black'}" style="font-family:'Oswald',sans-serif;font-size:34px;">${returned}</p>
        </div>
      </div>
      <div class="p-5 flex flex-col gap-3">
        <p class="font-mono uppercase text-[10px] tracking-[.25em] text-on-surface-variant">Per assignment</p>
        ${rows || '<p class="text-on-surface-variant text-sm italic">No submissions to analyse yet.</p>'}
      </div>
    </section>`;
}

/* ═══════════════════════════════════════════
   MENTOR — Teaching dashboard
   ═══════════════════════════════════════════ */
function renderMentorDashboard() {
  const contentArea = document.getElementById('assignments-content');
  if (!contentArea) return;

  const teaching = assignments.filter(isHostOf);

  let totalSubs = 0;
  let awaitingReview = 0;
  let graded = 0;
  let returned = 0;
  let gradeSum = 0;
  teaching.forEach(a => {
    (a.submissions || []).forEach(s => {
      totalSubs++;
      if (s.status === 'submitted' || s.status === 'late') awaitingReview++;
      else if (s.status === 'returned') returned++;
      else if (s.status === 'graded') { graded++; if (typeof s.grade === 'number') gradeSum += s.grade; }
    });
  });
  const avgGrade = graded ? Math.round(gradeSum / graded) : null;

  const stats = [
    { label: 'Assignments', value: teaching.length, icon: 'assignment' },
    { label: 'Submissions', value: totalSubs, icon: 'inbox' },
    { label: 'Awaiting Review', value: awaitingReview, icon: 'rate_review' },
    { label: 'Your Sessions', value: hostingSessions.length, icon: 'cast_for_education' }
  ];

  contentArea.innerHTML = `
    <section class="grid grid-cols-2 md:grid-cols-4 gap-gutter">
      ${stats.map(s => `
        <div class="border-2 border-ink-black p-5 bg-paper-base shadow-hard flex flex-col justify-between">
          <div class="flex items-center gap-2 mb-2">
            <span class="material-symbols-outlined text-rust-accent text-xl">${s.icon}</span>
            <p class="font-label-sm text-[11px] uppercase text-on-surface-variant font-bold">${s.label}</p>
          </div>
          <p class="font-headline-md text-headline-md text-ink-black font-black leading-none mt-2" style="font-family:'Oswald',sans-serif;">${s.value}</p>
        </div>
      `).join('')}
    </section>

    ${totalSubs > 0 ? renderAssignmentAnalysis(teaching, { totalSubs, awaitingReview, graded, returned, avgGrade }) : ''}

    <div class="flex flex-col gap-6" id="teaching-list">
      ${teaching.length === 0 ? emptyState('No assignments yet', 'Click "New Assignment" to create your first one and share it with your session participants.') : teaching.map(renderTeachingCard).join('')}
    </div>
  `;

  bindTeachingActions();
}

function renderTeachingCard(assign) {
  const isClosed = assign.status === 'closed';
  const dueColorClass = getDueDateColorClass(assign.dueDate, isClosed);
  const participantCount = (assign.session?.participants || []).length;
  const subs = assign.submissions || [];
  const submittedCount = subs.length;
  const awaiting = subs.filter(s => s.status === 'submitted' || s.status === 'late').length;
  const drawerOpen = openDrawers.has(assign._id);

  let statusBg = 'bg-emerald-100 text-emerald-800 border-emerald-300';
  if (assign.status === 'draft') statusBg = 'bg-surface-variant text-on-surface-variant border-ink-black/20';
  if (assign.status === 'closed') statusBg = 'bg-rust-accent/10 text-rust-accent border-rust-accent/30';

  return `
    <div class="bg-paper-base border-2 border-ink-black shadow-hard flex flex-col">
      <!-- Card head -->
      <div class="p-5 flex flex-col gap-3">
        <div class="flex justify-between items-start gap-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="border px-2 py-0.5 text-[9px] font-bold uppercase rounded-sm ${statusBg}">${assign.status}</span>
            <span class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold flex items-center gap-1">
              <span class="material-symbols-outlined text-[12px]">calendar_month</span>
              Due: <span class="${dueColorClass}">${formatDate(assign.dueDate)}</span>
            </span>
          </div>
          <span class="font-mono text-xs font-bold uppercase bg-surface-variant px-2.5 py-1 border border-ink-black shrink-0" style="font-family:'Oswald',sans-serif;">MAX: ${assign.maxScore} XP</span>
        </div>

        <div class="text-xs font-bold text-rust-accent uppercase">Session: ${escapeHTML(assign.session?.title || 'General Session')}</div>
        <h3 class="font-headline-md text-headline-sm uppercase font-bold leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(assign.title)}</h3>
        <p class="text-body-sm text-ink-black/80 font-medium whitespace-pre-wrap leading-relaxed">${escapeHTML(assign.description)}</p>

        ${assign.fileUrl ? `
          <a href="${escapeHTML(assign.fileUrl)}" target="_blank" download="${escapeHTML(assign.fileName)}" class="self-start border-2 border-ink-black bg-tertiary-fixed hover:bg-rust-accent hover:text-paper-base text-[10px] font-bold px-3 py-1.5 inline-flex items-center gap-1.5 uppercase transition-all shadow-sm">
            <span class="material-symbols-outlined text-xs">description</span> Task sheet: ${escapeHTML(assign.fileName || 'Download')}
          </a>` : ''}

        <!-- Progress + actions -->
        <div class="flex flex-wrap justify-between items-center gap-3 border-t border-ink-black/10 pt-3 mt-1">
          <div class="flex items-center gap-2 font-label-md text-xs uppercase font-bold">
            <span class="material-symbols-outlined text-rust-accent text-base">groups</span>
            <span>${submittedCount} / ${participantCount} submitted</span>
          </div>
          <div class="flex items-center gap-2">
            <button class="toggle-subs-btn border-2 border-ink-black font-label-md uppercase px-3 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1 ${awaiting > 0 ? 'bg-rust-accent text-paper-base' : 'bg-paper-base hover:bg-surface-variant'}" data-id="${assign._id}">
              <span class="material-symbols-outlined text-sm">${drawerOpen ? 'visibility_off' : 'visibility'}</span> Submissions${awaiting > 0 ? ` <span class="bg-paper-base text-rust-accent rounded-full px-1.5 ml-0.5 text-[10px] leading-none">${awaiting}</span>` : ''}
            </button>
            <button class="edit-assign-btn border-2 border-ink-black bg-paper-base hover:bg-surface-variant font-label-md uppercase px-3 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1" data-id="${assign._id}">
              <span class="material-symbols-outlined text-sm">edit</span> Edit
            </button>
            <button class="delete-assign-btn border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base font-label-md uppercase px-3 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1" data-id="${assign._id}" data-title="${escapeHTML(assign.title)}">
              <span class="material-symbols-outlined text-sm">delete</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Submissions drawer -->
      <div class="subs-drawer ${drawerOpen ? '' : 'hidden'} border-t-2 border-ink-black bg-surface-variant/20 p-5 flex-col gap-4" data-drawer="${assign._id}">
        ${subs.length === 0
          ? `<p class="text-xs uppercase font-bold text-on-surface-variant text-center py-4">No submissions yet.</p>`
          : subs.map(sub => renderSubmissionRow(assign, sub)).join('')}
      </div>
    </div>
  `;
}

function renderSubmissionRow(assign, sub) {
  const student = sub.student || {};
  const name = escapeHTML(student.name || 'Student');

  let badge = 'bg-teal-100 text-teal-800 border-teal-300';
  let label = 'Submitted';
  if (sub.status === 'late') { badge = 'bg-amber-100 text-amber-800 border-amber-300'; label = 'Submitted Late'; }
  if (sub.status === 'returned') { badge = 'bg-rust-accent/10 text-rust-accent border-rust-accent/30'; label = 'Needs Revision'; }
  if (sub.status === 'graded') { badge = 'bg-emerald-100 text-emerald-800 border-emerald-300'; label = 'Completed'; }

  const gradeText = (sub.grade !== undefined && sub.grade !== null) ? ` · ${sub.grade}/${assign.maxScore}` : '';

  return `
    <div class="border-2 border-ink-black bg-paper-base p-4 flex flex-col gap-3">
      <div class="flex justify-between items-center gap-3 border-b border-ink-black/10 pb-2">
        <div class="flex items-center gap-2">
          <span class="material-symbols-outlined text-rust-accent">person</span>
          <div>
            <p class="font-bold text-sm">${name}</p>
            <p class="text-[10px] uppercase text-on-surface-variant font-bold">${formatDate(sub.submittedAt)}</p>
          </div>
        </div>
        <span class="border px-2 py-0.5 text-[9px] font-bold uppercase rounded-sm ${badge}">${label}${gradeText}</span>
      </div>

      <div class="flex flex-col gap-1">
        <span class="font-label-sm text-[9px] uppercase font-bold text-on-surface-variant">Student comment / text:</span>
        <p class="text-xs whitespace-pre-wrap font-medium">${escapeHTML(sub.content || '—')}</p>
      </div>

      ${(sub.attachments && sub.attachments.length > 0) ? `
        <div class="flex flex-wrap gap-2 items-center">
          <span class="text-[9px] uppercase font-bold text-on-surface-variant">Files:</span>
          ${sub.attachments.map(att => {
            const isFile = att.type === 'file';
            return `<a href="${escapeHTML(att.url)}" target="_blank" ${isFile ? `download="${escapeHTML(att.name)}"` : ''} class="border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base text-[9px] font-bold px-3 py-1.5 flex items-center gap-1.5 uppercase transition-all shadow-sm">
              <span class="material-symbols-outlined text-[10px]">${isFile ? 'download' : 'link'}</span>${escapeHTML(att.name || 'File')}</a>`;
          }).join('')}
        </div>` : ''}

      ${sub.feedback ? `
        <div class="bg-surface-variant/40 border border-ink-black/10 p-2 text-[11px] italic">
          <span class="font-bold uppercase not-italic text-[9px] text-on-surface-variant">Your last feedback: </span>${escapeHTML(sub.feedback)}
        </div>` : ''}

      <!-- Review form -->
      <div class="border-t border-dashed border-ink-black/20 pt-3 flex flex-col gap-2" data-review="${sub._id}">
        <span class="font-label-sm text-[9px] uppercase font-bold text-on-surface-variant">Review this submission:</span>
        <textarea class="review-feedback border-2 border-ink-black p-2 text-xs bg-paper-base focus:outline-none focus:bg-surface-variant" rows="2" placeholder="Written feedback for the student...">${escapeHTML(sub.feedback || '')}</textarea>
        <div class="flex flex-wrap items-center gap-2">
          <div class="flex items-center gap-1">
            <span class="text-[9px] uppercase font-bold text-on-surface-variant">Score (optional):</span>
            <input type="number" class="review-score border-2 border-ink-black p-1.5 w-20 text-xs bg-paper-base focus:outline-none focus:bg-surface-variant" min="0" max="${assign.maxScore}" placeholder="0-${assign.maxScore}" value="${(sub.grade !== undefined && sub.grade !== null) ? sub.grade : ''}">
          </div>
          <div class="flex items-center gap-2 ml-auto">
            <button class="review-btn border-2 border-ink-black bg-paper-base hover:bg-amber-400 font-label-md uppercase px-3 py-1.5 text-[11px] font-bold transition-all flex items-center gap-1"
                    data-assign="${assign._id}" data-sub="${sub._id}" data-decision="needs_revision">
              <span class="material-symbols-outlined text-sm">replay</span> Needs Revision
            </button>
            <button class="review-btn bg-deep-forest text-paper-base border-2 border-ink-black font-label-md uppercase px-3 py-1.5 text-[11px] font-bold shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all flex items-center gap-1"
                    data-assign="${assign._id}" data-sub="${sub._id}" data-decision="completed">
              <span class="material-symbols-outlined text-sm">check</span> Mark Completed
            </button>
          </div>
        </div>
      </div>
    </div>
  `;
}

function bindTeachingActions() {
  const container = document.getElementById('assignments-content');
  if (!container) return;

  container.querySelectorAll('.toggle-subs-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.getAttribute('data-id');
      const drawer = container.querySelector(`.subs-drawer[data-drawer="${id}"]`);
      if (!drawer) return;
      const nowOpen = drawer.classList.toggle('hidden') === false;
      // Remember open/closed so a grade action (which reloads) keeps the drawer in place.
      if (nowOpen) openDrawers.add(id); else openDrawers.delete(id);
      const icon = btn.querySelector('.material-symbols-outlined');
      if (icon) icon.textContent = nowOpen ? 'visibility_off' : 'visibility';
    });
  });

  container.querySelectorAll('.edit-assign-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const assign = assignments.find(a => a._id === btn.getAttribute('data-id'));
      if (assign) openAssignmentModal(assign);
    });
  });

  container.querySelectorAll('.delete-assign-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const title = btn.getAttribute('data-title');
      if (!confirm(`Delete assignment "${title}"? This removes all its submissions.`)) return;
      btn.disabled = true;
      try {
        await deleteAssignment(id);
        showToast('Assignment deleted.', 'success');
        loadAssignments();
      } catch (err) {
        showToast(err.message || 'Failed to delete assignment', 'error');
        btn.disabled = false;
      }
    });
  });

  container.querySelectorAll('.review-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const assignId = btn.getAttribute('data-assign');
      const subId = btn.getAttribute('data-sub');
      const decision = btn.getAttribute('data-decision');
      const wrapper = btn.closest('[data-review]');
      const feedback = wrapper.querySelector('.review-feedback').value.trim();
      const scoreRaw = wrapper.querySelector('.review-score').value;

      const payload = { decision, feedback };
      if (scoreRaw !== '') payload.grade = Number(scoreRaw);

      // disable both buttons in this review block while saving
      wrapper.querySelectorAll('.review-btn').forEach(b => (b.disabled = true));
      try {
        await gradeSubmission(assignId, subId, payload);
        showToast(decision === 'completed' ? 'Marked as completed.' : 'Sent back for revision.', 'success');
        loadAssignments();
      } catch (err) {
        showToast(err.message || 'Failed to submit review', 'error');
        wrapper.querySelectorAll('.review-btn').forEach(b => (b.disabled = false));
      }
    });
  });
}

/* ═══════════════════════════════════════════
   STUDENT / LEARNER view
   ═══════════════════════════════════════════ */
function renderLearningView() {
  const contentArea = document.getElementById('assignments-content');
  if (!contentArea) return;

  // Mentors only see assignments where they're a learner here; students see all.
  const learning = isMentor ? assignments.filter(a => !isHostOf(a)) : assignments;
  const uid = currentUserId();

  let pendingCount = 0, submittedCount = 0, gradedCount = 0;
  learning.forEach(assign => {
    const mySub = mySubmission(assign);
    if (!mySub) pendingCount++;
    else if (mySub.status === 'graded') gradedCount++;
    else submittedCount++;
  });

  let filtered = [...learning];
  if (activeTab === 'Pending') filtered = learning.filter(a => !mySubmission(a));
  else if (activeTab === 'Submitted') filtered = learning.filter(a => { const s = mySubmission(a); return s && s.status !== 'graded'; });
  else if (activeTab === 'Graded') filtered = learning.filter(a => { const s = mySubmission(a); return s && s.status === 'graded'; });

  contentArea.innerHTML = `
    <section class="grid grid-cols-2 md:grid-cols-4 gap-gutter">
      ${[
        { label: 'Total', value: learning.length, icon: 'assignment' },
        { label: 'Pending', value: pendingCount, icon: 'pending_actions' },
        { label: 'Submitted', value: submittedCount, icon: 'upload_file' },
        { label: 'Completed', value: gradedCount, icon: 'grading' }
      ].map(s => `
        <div class="border-2 border-ink-black p-5 bg-paper-base shadow-hard flex flex-col justify-between">
          <div class="flex items-center gap-2 mb-2">
            <span class="material-symbols-outlined text-rust-accent text-xl">${s.icon}</span>
            <p class="font-label-sm text-[11px] uppercase text-on-surface-variant font-bold">${s.label}</p>
          </div>
          <p class="font-headline-md text-headline-md text-ink-black font-black leading-none mt-2" style="font-family:'Oswald',sans-serif;">${s.value}</p>
        </div>
      `).join('')}
    </section>

    <div class="flex gap-2 overflow-x-auto no-scrollbar border-b-2 border-ink-black/10 pb-2">
      ${['All', 'Pending', 'Submitted', 'Graded'].map(t => `
        <button class="tab-filter-btn font-label-md text-label-md uppercase border-2 border-ink-black px-4 py-2 ${activeTab === t ? 'bg-ink-black text-paper-base' : 'bg-paper-base hover:bg-surface-variant'} whitespace-nowrap font-bold shadow-sm transition-all" data-tab="${t}">${t}</button>
      `).join('')}
    </div>

    <div class="flex flex-col gap-6" id="assignments-list">
      ${renderStudentCards(filtered)}
    </div>
  `;

  contentArea.querySelectorAll('.tab-filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tab');
      renderLearningView();
    });
  });

  bindStudentActions();
}

function renderStudentCards(list) {
  if (list.length === 0) {
    return emptyState('No assignments found', 'No assignments match this filter.');
  }

  return list.map(assign => {
    let statusBg = 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (assign.status === 'draft') statusBg = 'bg-surface-variant text-on-surface-variant border-ink-black/20';
    if (assign.status === 'closed') statusBg = 'bg-rust-accent/10 text-rust-accent border-rust-accent/30';

    const isClosed = assign.status === 'closed';
    const dueColorClass = getDueDateColorClass(assign.dueDate, isClosed);
    const mySub = mySubmission(assign);

    let submissionStatusHTML = '';
    if (!mySub) {
      const submitAllowed = !isClosed;
      submissionStatusHTML = `
        <div class="border-t border-ink-black/10 pt-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-rust-accent/5 p-4 border border-rust-accent/20">
          <div class="flex items-center gap-2">
            <span class="material-symbols-outlined text-rust-accent">pending_actions</span>
            <div>
              <p class="font-bold text-xs uppercase text-rust-accent">Not Submitted</p>
              <p class="text-[11px] text-on-surface-variant">Complete this assignment to submit for review.</p>
            </div>
          </div>
          ${submitAllowed ? `
            <div class="flex flex-wrap items-center gap-2">
              <button class="mark-complete-btn border-2 border-ink-black bg-paper-base hover:bg-surface-variant text-ink-black font-label-md uppercase px-4 py-2 text-xs font-bold transition-all" data-id="${assign._id}" data-title="${escapeHTML(assign.title)}">Mark as Complete</button>
              <button class="submit-hw-btn bg-rust-accent text-paper-base border-2 border-ink-black font-label-md uppercase px-4 py-2 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all text-xs font-bold" data-id="${assign._id}" data-title="${escapeHTML(assign.title)}">Upload Proof</button>
            </div>
          ` : `<span class="text-xs font-bold text-on-surface-variant uppercase bg-surface-variant px-3 py-1.5 border border-ink-black/20">Closed</span>`}
        </div>`;
    } else {
      let accent = 'teal';
      let statusTitle = 'Submitted';
      let detailText = 'Waiting for mentor review and feedback.';
      let icon = 'check_circle';

      if (mySub.status === 'late') { accent = 'amber'; statusTitle = 'Submitted Late'; detailText = 'Your submission was uploaded past the due date.'; }
      else if (mySub.status === 'returned') { accent = 'rust'; statusTitle = 'Needs Revision'; detailText = 'Your mentor asked for changes. Review the feedback and resubmit.'; icon = 'replay'; }
      else if (mySub.status === 'graded') {
        accent = 'emerald';
        const score = (mySub.grade !== undefined && mySub.grade !== null) ? ` — ${mySub.grade} / ${assign.maxScore} XP` : '';
        statusTitle = `Completed${score}`;
        detailText = `Reviewed by ${escapeHTML(assign.mentor?.name || 'your mentor')}`;
      }

      const accentText = { teal: 'text-teal-700', amber: 'text-amber-700', rust: 'text-rust-accent', emerald: 'text-emerald-700' }[accent];
      const accentIcon = { teal: 'text-teal-600', amber: 'text-amber-600', rust: 'text-rust-accent', emerald: 'text-emerald-600' }[accent];
      const canResubmit = mySub.status !== 'graded' && !isClosed;

      submissionStatusHTML = `
        <div class="border-t border-ink-black/10 pt-4 flex flex-col gap-4">
          <div class="border-2 border-ink-black p-4 ${mySub.status === 'returned' ? 'bg-rust-accent/5' : 'bg-surface-variant/20'} flex flex-col gap-3">
            <div class="flex justify-between items-center border-b border-ink-black/10 pb-2">
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined ${accentIcon}">${icon}</span>
                <div>
                  <h5 class="font-label-md text-xs uppercase font-bold ${accentText}">${statusTitle}</h5>
                  <p class="text-[10px] text-on-surface-variant">${detailText}</p>
                </div>
              </div>
              ${canResubmit ? `
                <button class="submit-hw-btn border border-ink-black bg-paper-base hover:bg-surface-variant font-label-sm uppercase px-2 py-1 text-[10px] font-bold transition-all" data-id="${assign._id}" data-title="${escapeHTML(assign.title)}" data-content="${escapeHTML(mySub.content || '')}">Resubmit</button>
              ` : ''}
            </div>

            <div class="flex flex-col gap-1">
              <span class="font-label-sm text-[9px] uppercase font-bold text-on-surface-variant">Your comment / text:</span>
              <p class="text-xs whitespace-pre-wrap font-medium">${escapeHTML(mySub.content || '')}</p>
            </div>

            ${(mySub.attachments && mySub.attachments.length > 0) ? `
              <div class="flex flex-wrap gap-2 items-center">
                <span class="text-[9px] uppercase font-bold text-on-surface-variant">Proof / attachment:</span>
                ${mySub.attachments.map(att => {
                  const isFile = att.type === 'file';
                  return `<a href="${escapeHTML(att.url)}" target="_blank" ${isFile ? `download="${escapeHTML(att.name)}"` : ''} class="border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base text-[9px] font-bold px-3 py-1.5 flex items-center gap-1.5 uppercase transition-all shadow-sm">
                    <span class="material-symbols-outlined text-[10px]">${isFile ? 'download' : 'link'}</span>${isFile ? `Download: ${escapeHTML(att.name)}` : escapeHTML(att.name || 'View Link')}</a>`;
                }).join('')}
              </div>` : ''}

            ${(mySub.status === 'graded' || mySub.status === 'returned') && mySub.feedback ? `
              <div class="mt-2 pt-2 border-t border-dashed border-ink-black/25 flex flex-col gap-1.5 ${mySub.status === 'returned' ? 'bg-rust-accent/5 border border-rust-accent/20' : 'bg-emerald-50/50 border border-emerald-200'} p-2">
                <div class="flex items-center gap-1 font-bold text-[10px] uppercase ${mySub.status === 'returned' ? 'text-rust-accent' : 'text-emerald-800'}">
                  <span class="material-symbols-outlined text-xs">forum</span> Mentor Feedback:
                </div>
                <p class="text-xs italic text-ink-black/80 font-medium pl-4">"${escapeHTML(mySub.feedback)}"</p>
              </div>` : ''}
          </div>
        </div>`;
    }

    return `
      <div class="bg-paper-base border-2 border-ink-black p-5 shadow-hard flex flex-col gap-4 relative">
        <div class="flex justify-between items-start gap-4">
          <div class="flex flex-wrap items-center gap-2">
            <span class="border px-2 py-0.5 text-[9px] font-bold uppercase rounded-sm ${statusBg}">${assign.status}</span>
            <span class="font-label-sm text-[10px] uppercase text-on-surface-variant font-bold flex items-center gap-1">
              <span class="material-symbols-outlined text-[12px]">calendar_month</span>
              Due: <span class="${dueColorClass}">${formatDate(assign.dueDate)}</span>
            </span>
          </div>
          <span class="font-mono text-xs font-bold uppercase bg-surface-variant px-2.5 py-1 border border-ink-black shrink-0" style="font-family:'Oswald',sans-serif;">MAX: ${assign.maxScore} XP</span>
        </div>

        <div class="flex flex-col sm:flex-row justify-between items-start gap-4">
          <div class="flex-grow">
            <div class="text-xs font-bold text-rust-accent uppercase mb-1">Session: ${escapeHTML(assign.session?.title || 'General Session')}</div>
            <h3 class="font-headline-md text-headline-sm uppercase font-bold mb-1 leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(assign.title)}</h3>
            <p class="text-[10px] uppercase text-on-surface-variant font-bold mb-2">Mentor: ${escapeHTML(assign.mentor?.name || 'Taught')}</p>
            <p class="text-body-sm text-ink-black/80 font-medium whitespace-pre-wrap leading-relaxed">${escapeHTML(assign.description)}</p>
            ${assign.fileUrl ? `
              <div class="mt-3">
                <a href="${escapeHTML(assign.fileUrl)}" target="_blank" download="${escapeHTML(assign.fileName)}" class="border-2 border-ink-black bg-tertiary-fixed hover:bg-rust-accent hover:text-paper-base text-[10px] font-bold px-3 py-1.5 inline-flex items-center gap-1.5 uppercase transition-all shadow-sm">
                  <span class="material-symbols-outlined text-xs">download</span> Instructions: ${escapeHTML(assign.fileName || 'Download Task Sheet')}
                </a>
              </div>` : ''}
          </div>
        </div>

        ${submissionStatusHTML}
      </div>`;
  }).join('');
}

function bindStudentActions() {
  const container = document.getElementById('assignments-content');
  if (!container) return;

  container.querySelectorAll('.submit-hw-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      openHomeworkModal(btn.getAttribute('data-id'), btn.getAttribute('data-title'), btn.getAttribute('data-content') || '');
    });
  });

  container.querySelectorAll('.mark-complete-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.getAttribute('data-id');
      const title = btn.getAttribute('data-title');
      if (!confirm(`Are you sure you want to mark "${title}" as complete?`)) return;
      btn.disabled = true;
      try {
        await submitAssignment(id, { content: 'Marked as complete.' });
        showToast('Assignment marked as complete!', 'success');
        loadAssignments();
      } catch (err) {
        showToast(err.message || 'Failed to mark assignment as complete', 'error');
        btn.disabled = false;
      }
    });
  });
}

/* ═══════════════════════════════════════════
   Homework submit modal (student)
   ═══════════════════════════════════════════ */
function homeworkModalHTML() {
  return `
    <div id="submit-homework-modal" class="fixed inset-0 z-50 bg-ink-black/80 backdrop-blur-sm hidden flex items-center justify-center p-4">
      <div class="bg-paper-base border-2 border-ink-black p-6 w-full max-w-lg shadow-hard flex flex-col gap-4 relative">
        <button id="close-homework-modal" class="absolute top-4 right-4 text-ink-black hover:text-rust-accent"><span class="material-symbols-outlined text-2xl font-bold">close</span></button>
        <h2 class="font-display-md text-headline-md uppercase border-b-2 border-ink-black pb-2" style="font-family:'Oswald',sans-serif;">Submit Homework</h2>
        <p id="homework-modal-subtitle" class="font-body-sm text-on-surface-variant font-bold uppercase"></p>
        <form id="homework-form" class="flex flex-col gap-4">
          <input type="hidden" id="submit-assign-id">
          <div class="flex flex-col gap-1">
            <label for="homework-content" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Your Comment / Text Solution (Optional)</label>
            <textarea id="homework-content" rows="6" class="border-2 border-ink-black p-2.5 focus:outline-none focus:bg-surface-variant bg-paper-base font-body-md" placeholder="Write your text comments here (optional if uploading a file)..."></textarea>
          </div>
          <div class="flex flex-col gap-1">
            <label for="homework-file" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Upload Solution File (PDF, TXT, DOC, DOCX, ZIP, Images - Max 10MB)</label>
            <input type="file" id="homework-file" class="border-2 border-ink-black p-2.5 bg-paper-base text-xs font-bold w-full focus:outline-none focus:bg-surface-variant" accept=".pdf,.txt,.text,.doc,.docx,.zip,.png,.jpg,.jpeg,.webp">
          </div>
          <div class="flex flex-col gap-1 border-t border-ink-black/10 pt-3">
            <label class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Or Paste Attachment Link (Optional)</label>
            <div class="grid grid-cols-2 gap-2">
              <input type="text" id="homework-attachment-name" class="border-2 border-ink-black p-2 focus:outline-none focus:bg-surface-variant bg-paper-base text-xs" placeholder="Link Name (e.g. GitHub Repo)">
              <input type="url" id="homework-attachment-url" class="border-2 border-ink-black p-2 focus:outline-none focus:bg-surface-variant bg-paper-base text-xs" placeholder="URL (https://...)">
            </div>
          </div>
          <button type="submit" id="submit-homework-btn" class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm uppercase py-3 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all mt-2" style="font-family:'Oswald',sans-serif;">Submit Solution</button>
        </form>
      </div>
    </div>`;
}

function openHomeworkModal(assignmentId, title, existingContent = '') {
  const modal = document.getElementById('submit-homework-modal');
  if (!modal) return;
  document.getElementById('submit-assign-id').value = assignmentId;
  document.getElementById('homework-modal-subtitle').textContent = `Assignment: ${title}`;
  document.getElementById('homework-content').value = existingContent;
  document.getElementById('homework-file').value = '';
  document.getElementById('homework-attachment-name').value = '';
  document.getElementById('homework-attachment-url').value = '';
  modal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function closeHomeworkModal() {
  const modal = document.getElementById('submit-homework-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
}

async function handleHomeworkSubmit(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('submit-homework-btn');
  submitBtn.disabled = true;

  const id = document.getElementById('submit-assign-id').value;
  const content = document.getElementById('homework-content').value;
  const file = document.getElementById('homework-file').files[0] || null;

  if (!file && !content.trim()) {
    showToast('Please upload a file or write a comment/solution.', 'error');
    submitBtn.disabled = false;
    return;
  }

  try {
    if (file) {
      await submitAssignmentWithFile(id, content, file);
    } else {
      const attName = document.getElementById('homework-attachment-name').value;
      const attUrl = document.getElementById('homework-attachment-url').value;
      const attachments = (attName && attUrl) ? [{ name: attName, url: attUrl, type: 'link' }] : [];
      await submitAssignment(id, { content, attachments });
    }
    showToast('Homework solution submitted successfully!', 'success');
    closeHomeworkModal();
    loadAssignments();
  } catch (err) {
    showToast(err.message || 'Failed to submit homework', 'error');
    submitBtn.disabled = false;
  }
}

/* ═══════════════════════════════════════════
   New / Edit Assignment modal (mentor)
   ═══════════════════════════════════════════ */
function assignmentModalHTML() {
  if (!isMentor) return '';
  return `
    <div id="assignment-modal" class="fixed inset-0 z-50 bg-ink-black/80 backdrop-blur-sm hidden flex items-center justify-center p-4">
      <div class="bg-paper-base border-2 border-ink-black p-6 w-full max-w-lg shadow-hard flex flex-col gap-4 relative max-h-[92vh] overflow-y-auto">
        <button id="close-assignment-modal" class="absolute top-4 right-4 text-ink-black hover:text-rust-accent"><span class="material-symbols-outlined text-2xl font-bold">close</span></button>
        <h2 id="assignment-modal-title" class="font-display-md text-headline-md uppercase border-b-2 border-ink-black pb-2" style="font-family:'Oswald',sans-serif;">New Assignment</h2>
        <form id="assignment-form" class="flex flex-col gap-4">
          <input type="hidden" id="assignment-id">

          <div class="flex flex-col gap-1" id="session-field">
            <label for="assignment-session" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Session</label>
            <select id="assignment-session" class="border-2 border-ink-black p-2.5 bg-paper-base text-sm font-bold focus:outline-none focus:bg-surface-variant"></select>
          </div>

          <div class="flex flex-col gap-1">
            <label for="assignment-title" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Title</label>
            <input type="text" id="assignment-title" maxlength="200" required class="border-2 border-ink-black p-2.5 bg-paper-base text-sm focus:outline-none focus:bg-surface-variant" placeholder="e.g. Build a responsive navbar">
          </div>

          <div class="flex flex-col gap-1">
            <label for="assignment-desc" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Instructions / Description</label>
            <textarea id="assignment-desc" rows="4" maxlength="5000" required class="border-2 border-ink-black p-2.5 bg-paper-base text-sm focus:outline-none focus:bg-surface-variant" placeholder="What should students do?"></textarea>
          </div>

          <div class="grid grid-cols-2 gap-3">
            <div class="flex flex-col gap-1">
              <label for="assignment-due" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Due Date</label>
              <input type="datetime-local" id="assignment-due" required class="border-2 border-ink-black p-2.5 bg-paper-base text-xs font-bold focus:outline-none focus:bg-surface-variant">
            </div>
            <div class="flex flex-col gap-1">
              <label for="assignment-score" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Max Score (XP)</label>
              <input type="number" id="assignment-score" min="0" value="100" class="border-2 border-ink-black p-2.5 bg-paper-base text-sm font-bold focus:outline-none focus:bg-surface-variant">
            </div>
          </div>

          <div class="flex flex-col gap-1">
            <label for="assignment-status" class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Status</label>
            <select id="assignment-status" class="border-2 border-ink-black p-2.5 bg-paper-base text-sm font-bold focus:outline-none focus:bg-surface-variant">
              <option value="published">Published (students notified)</option>
              <option value="draft">Draft (hidden)</option>
              <option value="closed">Closed (no new submissions)</option>
            </select>
          </div>

          <!-- Drag & drop task sheet -->
          <div class="flex flex-col gap-1">
            <label class="font-label-md text-label-md uppercase font-bold text-on-surface-variant">Task Sheet (optional) — PDF, DOC, DOCX, TXT, ZIP, images, max 10MB</label>
            <div id="assignment-dropzone" class="border-2 border-dashed border-ink-black bg-surface-variant/20 p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-surface-variant/40 transition-all">
              <span class="material-symbols-outlined text-3xl text-rust-accent mb-1">cloud_upload</span>
              <p id="dropzone-text" class="text-xs font-bold uppercase text-on-surface-variant">Drag &amp; drop a file here, or click to browse</p>
            </div>
            <input type="file" id="assignment-file" class="hidden" accept=".pdf,.txt,.text,.doc,.docx,.zip,.png,.jpg,.jpeg,.webp">
            <p id="assignment-existing-file" class="text-[10px] uppercase font-bold text-on-surface-variant hidden"></p>
          </div>

          <button type="submit" id="assignment-submit-btn" class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm uppercase py-3 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all mt-2" style="font-family:'Oswald',sans-serif;">Create Assignment</button>
        </form>
      </div>
    </div>`;
}

function bindDropzone() {
  const dz = document.getElementById('assignment-dropzone');
  const input = document.getElementById('assignment-file');
  const text = document.getElementById('dropzone-text');
  if (!dz || !input) return;

  const setFile = (file) => {
    selectedTaskFile = file;
    if (file) text.textContent = `Selected: ${file.name}`;
    else text.textContent = 'Drag & drop a file here, or click to browse';
  };

  dz.addEventListener('click', () => input.click());
  input.addEventListener('change', () => setFile(input.files[0] || null));

  ['dragenter', 'dragover'].forEach(evt => dz.addEventListener(evt, (e) => {
    e.preventDefault();
    dz.classList.add('bg-surface-variant/60', 'border-rust-accent');
  }));
  ['dragleave', 'drop'].forEach(evt => dz.addEventListener(evt, (e) => {
    e.preventDefault();
    dz.classList.remove('bg-surface-variant/60', 'border-rust-accent');
  }));
  dz.addEventListener('drop', (e) => {
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      // Mirror into the hidden input so it's consistent
      input.files = e.dataTransfer.files;
      setFile(file);
    }
  });
}

function openAssignmentModal(assign = null) {
  const modal = document.getElementById('assignment-modal');
  if (!modal) return;

  editingAssignmentId = assign ? assign._id : null;
  selectedTaskFile = null;

  const sessionSelect = document.getElementById('assignment-session');
  const sessionField = document.getElementById('session-field');
  const titleEl = document.getElementById('assignment-modal-title');
  const submitBtn = document.getElementById('assignment-submit-btn');
  const existingFileEl = document.getElementById('assignment-existing-file');
  const dropText = document.getElementById('dropzone-text');

  document.getElementById('assignment-file').value = '';
  dropText.textContent = 'Drag & drop a file here, or click to browse';

  if (assign) {
    // EDIT mode
    titleEl.textContent = 'Edit Assignment';
    submitBtn.textContent = 'Save Changes';
    sessionField.classList.add('hidden'); // session can't be changed after creation
    document.getElementById('assignment-id').value = assign._id;
    document.getElementById('assignment-title').value = assign.title || '';
    document.getElementById('assignment-desc').value = assign.description || '';
    document.getElementById('assignment-due').value = toDatetimeLocal(assign.dueDate);
    document.getElementById('assignment-score').value = assign.maxScore ?? 100;
    document.getElementById('assignment-status').value = assign.status || 'published';
    if (assign.fileName) {
      existingFileEl.textContent = `Current file: ${assign.fileName} (upload a new one to replace)`;
      existingFileEl.classList.remove('hidden');
    } else {
      existingFileEl.classList.add('hidden');
    }
  } else {
    // CREATE mode
    titleEl.textContent = 'New Assignment';
    submitBtn.textContent = 'Create Assignment';
    sessionField.classList.remove('hidden');
    existingFileEl.classList.add('hidden');
    document.getElementById('assignment-id').value = '';
    document.getElementById('assignment-title').value = '';
    document.getElementById('assignment-desc').value = '';
    document.getElementById('assignment-due').value = '';
    document.getElementById('assignment-score').value = 100;
    document.getElementById('assignment-status').value = 'published';

    if (hostingSessions.length === 0) {
      sessionSelect.innerHTML = `<option value="">No sessions — create one first</option>`;
    } else {
      sessionSelect.innerHTML = hostingSessions
        .map(s => `<option value="${s._id}">${escapeHTML(s.title)}</option>`)
        .join('');
    }
  }

  modal.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');
}

function closeAssignmentModal() {
  const modal = document.getElementById('assignment-modal');
  if (!modal) return;
  modal.classList.add('hidden');
  document.body.classList.remove('overflow-hidden');
  selectedTaskFile = null;
  editingAssignmentId = null;
}

async function handleAssignmentSubmit(e) {
  e.preventDefault();
  const submitBtn = document.getElementById('assignment-submit-btn');

  const title = document.getElementById('assignment-title').value.trim();
  const description = document.getElementById('assignment-desc').value.trim();
  const dueRaw = document.getElementById('assignment-due').value;
  const maxScore = Number(document.getElementById('assignment-score').value) || 100;
  const status = document.getElementById('assignment-status').value;

  if (!title || !description || !dueRaw) {
    showToast('Title, description and due date are required.', 'error');
    return;
  }

  const dueDate = new Date(dueRaw).toISOString();

  submitBtn.disabled = true;
  try {
    if (editingAssignmentId) {
      await updateAssignment(editingAssignmentId, { title, description, dueDate, maxScore, status }, selectedTaskFile);
      showToast('Assignment updated.', 'success');
    } else {
      const sessionId = document.getElementById('assignment-session').value;
      if (!sessionId) {
        showToast('Please select a session (or create one first).', 'error');
        submitBtn.disabled = false;
        return;
      }
      await createAssignment({ title, description, sessionId, dueDate, maxScore, status }, selectedTaskFile);
      showToast('Assignment created!', 'success');
    }
    closeAssignmentModal();
    loadAssignments();
  } catch (err) {
    showToast(err.message || 'Failed to save assignment', 'error');
    submitBtn.disabled = false;
  }
}

/* ─── Shared ─────────────────────────────── */
function emptyState(title, subtitle) {
  return `
    <div class="bg-paper-base border-dashed border-2 border-ink-black p-12 flex flex-col items-center justify-center text-center">
      <span class="material-symbols-outlined text-4xl text-ink-black/20 mb-3">folder_open</span>
      <h4 class="font-headline-sm text-headline-sm uppercase mb-1 font-bold" style="font-family:'Oswald',sans-serif;">${escapeHTML(title)}</h4>
      <p class="font-body-sm text-on-surface-variant max-w-sm">${escapeHTML(subtitle)}</p>
    </div>`;
}
