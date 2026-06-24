/* ═══════════════════════════════════════════
   SkillSwap+ — Admin Console
   Brutalist Craft — platform management
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import { getOverview, getAllSessions, listApplications, reviewApplication, getInsights, getMentorsWithStats, getMentorNoteTags, sendMentorNote, listMentorNotes } from '../services/admin.service.js';
import { createSession, deleteSession, updateSession } from '../services/session.service.js';
import { getCandidates, getCandidateDetail, promoteCandidate, rejectCandidate } from '../services/mentorFeedback.service.js';
import { analyzeSentiment, aggregateSentiment, sentimentChipHTML } from '../services/sentiment.js';

const CATEGORIES = ['Programming', 'Design', 'Marketing', 'Data Science', 'Languages', 'Business', 'Public Speaking', 'Leadership', 'Other'];

let activeTab = 'overview';
let allSessions = [];

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function initials(name = '?') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

export function renderAdmin(container) {
  const user = store.getUserSafe();

  // ── Role guard ──
  if (!user || user.role !== 'admin') {
    container.innerHTML = `
      <div class="bg-surface text-ink-black min-h-[80vh] flex items-center justify-center px-margin-desktop">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard p-10 text-center max-w-md space-y-5">
          <span class="material-symbols-outlined text-5xl text-rust-accent">block</span>
          <h1 class="font-display-lg text-headline-md uppercase" style="font-family:'Oswald',sans-serif;">Admins only</h1>
          <p class="font-body-md text-on-surface-variant">This console is restricted to platform administrators.</p>
          <a href="#/dashboard" class="inline-block bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="text-decoration:none;font-family:'Oswald',sans-serif;">Back to Overview</a>
        </div>
      </div>`;
    return;
  }

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().slice(0, 10);

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="w-full max-w-[1440px] mx-auto px-margin-desktop py-8 flex flex-col gap-6 flex-grow">

        <!-- Header -->
        <header class="border-b-2 border-ink-black pb-5">
          <div class="flex items-center gap-3 mb-2">
            <span class="material-symbols-outlined text-rust-accent text-3xl" style="font-variation-settings:'FILL' 1;">admin_panel_settings</span>
            <h1 class="font-display-lg text-headline-lg uppercase leading-none" style="font-family:'Oswald',sans-serif;">Admin Console</h1>
          </div>
          <p class="font-body-md text-on-surface-variant">Manage the whole platform — people, sessions, demos and mentor approvals.</p>
        </header>

        <!-- Tabs -->
        <nav class="flex flex-wrap gap-2" id="admin-tabs">
          ${[
            ['overview', 'insights', 'Overview'],
            ['mentors', 'workspace_premium', 'Mentors'],
            ['applications', 'how_to_reg', 'Applications'],
            ['candidates', 'how_to_vote', 'Candidates'],
            ['demos', 'rocket_launch', 'Demos'],
            ['manage', 'tune', 'Marketplace']
          ].map(([key, icon, label]) => `
            <button data-tab="${key}" class="admin-tab-btn flex items-center gap-2 border-2 border-ink-black px-4 py-2.5 font-label-md text-label-md uppercase font-bold transition-all ${activeTab === key ? 'bg-ink-black text-paper-base' : 'bg-paper-base hover:bg-surface-variant'}">
              <span class="material-symbols-outlined text-[18px]">${icon}</span>${label}
            </button>`).join('')}
        </nav>

        <!-- Tab content -->
        <section id="admin-tab-content" class="min-h-[40vh]">
          <div class="text-center py-16 text-on-surface-variant font-label-lg">Loading…</div>
        </section>
      </main>

      <!-- Edit Session Modal -->
      <div id="admin-edit-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-ink-black/80 backdrop-blur-sm">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard w-full max-w-lg max-h-[90vh] overflow-y-auto">
          <div class="flex items-center justify-between border-b-2 border-ink-black p-4 sticky top-0 bg-paper-base">
            <h3 class="font-headline-sm text-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">Edit Session</h3>
            <button id="admin-edit-close" class="w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-container grid place-items-center"><span class="material-symbols-outlined text-[18px]">close</span></button>
          </div>
          <form id="admin-edit-form" class="p-5 space-y-4">
            <input type="hidden" id="ae-id" />
            <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Title</label><input id="ae-title" type="text" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" required /></div>
            <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Description</label><textarea id="ae-desc" rows="3" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" required></textarea></div>
            <div class="grid grid-cols-2 gap-3">
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Credits</label><input id="ae-credits" type="number" min="1" max="100" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Max Seats</label><input id="ae-max" type="number" min="1" max="20" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" /></div>
            </div>
            <div class="grid grid-cols-3 gap-3">
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Date</label><input id="ae-date" type="date" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Start</label><input id="ae-start" type="time" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">End</label><input id="ae-end" type="time" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
            </div>
            <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Status</label>
              <select id="ae-status" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md">
                <option value="open">Open</option><option value="full">Full</option><option value="completed">Completed</option><option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div class="flex gap-6 pt-1">
              <label class="flex items-center gap-2 font-label-md uppercase font-bold cursor-pointer"><input id="ae-free" type="checkbox" class="w-4 h-4 accent-rust-accent" /> Free to join</label>
              <label class="flex items-center gap-2 font-label-md uppercase font-bold cursor-pointer"><input id="ae-demo" type="checkbox" class="w-4 h-4 accent-rust-accent" /> Demo session</label>
            </div>
            <button type="submit" class="w-full bg-rust-accent text-paper-base border-2 border-ink-black py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">Save Changes</button>
          </form>
        </div>
      </div>

      ${getFooterHTML()}
    </div>`;

  const contentEl = container.querySelector('#admin-tab-content');
  const editModal = container.querySelector('#admin-edit-modal');

  // ─── Tab switching ───
  function setTab(key) {
    activeTab = key;
    container.querySelectorAll('.admin-tab-btn').forEach((b) => {
      const on = b.getAttribute('data-tab') === key;
      b.classList.toggle('bg-ink-black', on);
      b.classList.toggle('text-paper-base', on);
      b.classList.toggle('bg-paper-base', !on);
    });
    if (key === 'overview') renderOverview();
    else if (key === 'mentors') renderMentors();
    else if (key === 'applications') renderApplications();
    else if (key === 'candidates') renderCandidates();
    else if (key === 'demos') renderDemos(minDate);
    else if (key === 'manage') renderManage();
  }

  container.querySelectorAll('.admin-tab-btn').forEach((btn) => {
    btn.addEventListener('click', () => setTab(btn.getAttribute('data-tab')));
  });

  // ─── OVERVIEW (Insights Page) ───
  async function renderOverview() {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading insights…</div>`;
    let t, ins;
    try {
      [t, ins] = await Promise.all([getOverview(), getInsights()]);
    } catch (err) {
      contentEl.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }

    const hero = ins?.hero || {};
    const series = ins?.signupSeries || [];
    const topMentors = ins?.topMentors || [];
    const topCourses = ins?.topCoursesByEnrollment || [];

    // Signup chart — pure CSS bars.
    const maxSignups = Math.max(1, ...series.map((d) => d.count));
    const totalSignupsThisMonth = series.reduce((s, d) => s + d.count, 0);
    const maxMentorEarn = Math.max(1, ...topMentors.map((m) => m.stats?.creditsEarned || 0));
    const maxCourseCount = Math.max(1, ...topCourses.map((c) => c.count || 0));

    contentEl.innerHTML = `
      <div class="space-y-6">

        <!-- HERO: platform members -->
        <section class="border-2 border-ink-black shadow-hard overflow-hidden bg-ink-black text-paper-base">
          <div class="px-6 py-3 border-b border-paper-base/10 flex items-center justify-between">
            <p class="font-mono uppercase text-[11px] tracking-[.3em] text-rust-accent">Platform Pulse · This Week</p>
            <p class="font-mono uppercase text-[10px] tracking-widest opacity-50">Live</p>
          </div>
          <div class="p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div class="lg:col-span-7">
              <p class="font-mono uppercase text-[10px] tracking-[.25em] text-paper-base/60 mb-2">Members on SkillSwap+</p>
              <p class="text-[clamp(3rem,7vw,5.5rem)] font-black leading-[0.85] tracking-tight" style="font-family:'Oswald',sans-serif;">
                ${(t.users || 0).toLocaleString()}
              </p>
              <p class="font-mono uppercase text-[11px] tracking-widest mt-3 text-paper-base/70">
                ${(ins?.headline?.totalCourses ?? 0).toLocaleString()} courses live · audition network active
              </p>
            </div>
            <div class="lg:col-span-5 grid grid-cols-2 gap-3">
              ${[
                ['Mentors', t.mentors, 'workspace_premium', '#B84915'],
                ['Candidates', t.candidates, 'how_to_vote', 'rgb(220,180,80)'],
                ['Learners', t.learners, 'school', 'rgb(180,180,180)'],
                ['Courses', ins?.headline?.totalCourses ?? 0, 'menu_book', 'rgb(180,180,180)']
              ].map(([label, val, icon, color]) => `
                <div class="border-2 border-paper-base/30 p-3">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="material-symbols-outlined text-[14px]" style="color:${color}">${icon}</span>
                    <p class="font-mono uppercase text-[9px] tracking-widest opacity-70">${label}</p>
                  </div>
                  <p class="font-black text-2xl leading-none" style="font-family:'Oswald',sans-serif;">${(val ?? 0).toLocaleString()}</p>
                </div>
              `).join('')}
            </div>
          </div>
        </section>

        <!-- Action banner -->
        ${t.pendingApplications || t.candidates ? `
          <section class="bg-rust-accent text-paper-base border-2 border-ink-black p-5 flex flex-wrap items-center justify-between gap-4">
            <div class="flex items-start gap-3 min-w-0">
              <span class="material-symbols-outlined text-2xl">priority_high</span>
              <div>
                <p class="font-mono uppercase text-[10px] tracking-widest opacity-80">Needs your attention</p>
                <p class="font-bold text-lg" style="font-family:'Oswald',sans-serif;">
                  ${t.pendingApplications ? `${t.pendingApplications} pending application${t.pendingApplications > 1 ? 's' : ''}` : ''}
                  ${t.pendingApplications && t.candidates ? ' · ' : ''}
                  ${t.candidates ? `${t.candidates} candidate${t.candidates > 1 ? 's' : ''} auditioning` : ''}
                </p>
              </div>
            </div>
            <div class="flex gap-2">
              ${t.pendingApplications ? `<button data-go-tab="applications" class="bg-paper-base text-ink-black border-2 border-ink-black px-4 py-2 font-label-md uppercase text-xs hover:bg-ink-black hover:text-paper-base transition-colors" style="font-family:'Oswald',sans-serif;">Review applications →</button>` : ''}
              ${t.candidates ? `<button data-go-tab="candidates" class="bg-paper-base text-ink-black border-2 border-ink-black px-4 py-2 font-label-md uppercase text-xs hover:bg-ink-black hover:text-paper-base transition-colors" style="font-family:'Oswald',sans-serif;">View candidates →</button>` : ''}
            </div>
          </section>
        ` : ''}

        <!-- TWO COLUMN: signups chart + top mentors -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">

          <!-- Signups chart -->
          <div class="lg:col-span-7 border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
            <div class="px-5 py-3 border-b-2 border-ink-black flex items-center justify-between bg-tertiary-fixed">
              <div>
                <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Signup Velocity</p>
                <p class="font-black text-lg leading-none" style="font-family:'Oswald',sans-serif;">Last 30 days · ${totalSignupsThisMonth} new</p>
              </div>
              <p class="font-mono text-[10px] uppercase opacity-50">Daily</p>
            </div>
            <div class="p-5">
              <div class="flex items-end gap-[2px] h-40 border-b-2 border-ink-black/20">
                ${series.map((d, i) => {
                  const h = Math.max(2, (d.count / maxSignups) * 100);
                  const peak = d.count === maxSignups && d.count > 0;
                  return `
                    <div class="flex-1 relative group" title="${d.date}: ${d.count} signups">
                      <div class="${peak ? 'bg-rust-accent' : 'bg-ink-black'} transition-all hover:bg-rust-accent" style="height:${h}%; min-height:2px;"></div>
                    </div>
                  `;
                }).join('')}
              </div>
              <div class="flex justify-between mt-2 font-mono text-[9px] uppercase text-on-surface-variant tracking-widest">
                <span>${series[0]?.date.slice(5) || ''}</span>
                <span>${series[Math.floor(series.length / 2)]?.date.slice(5) || ''}</span>
                <span>Today</span>
              </div>
            </div>
          </div>

          <!-- Top mentors -->
          <div class="lg:col-span-5 border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
            <div class="px-5 py-3 border-b-2 border-ink-black bg-tertiary-fixed">
              <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Top Mentors</p>
              <p class="font-black text-lg leading-none" style="font-family:'Oswald',sans-serif;">By lifetime credits earned</p>
            </div>
            <div class="divide-y divide-ink-black/10">
              ${topMentors.length ? topMentors.map((m, i) => {
                const earned = m.stats?.creditsEarned || 0;
                const pct = (earned / maxMentorEarn) * 100;
                return `
                  <div class="px-5 py-3">
                    <div class="flex items-center gap-3 mb-2">
                      <div class="w-7 h-7 border-2 border-ink-black ${i === 0 ? 'bg-rust-accent text-paper-base' : 'bg-paper-base'} grid place-items-center font-black text-xs" style="font-family:'Oswald',sans-serif;">${i + 1}</div>
                      <div class="w-8 h-8 border-2 border-ink-black bg-tertiary-fixed grid place-items-center font-black text-xs overflow-hidden" style="font-family:'Oswald',sans-serif;">
                        ${m.profilePicture ? `<img src="${m.profilePicture}" class="w-full h-full object-cover" />` : initials(m.name)}
                      </div>
                      <p class="font-bold truncate flex-grow text-sm" style="font-family:'Oswald',sans-serif;">${escapeHTML(m.name)}</p>
                      <p class="font-mono text-xs font-bold tabular-nums">${earned.toLocaleString()}</p>
                    </div>
                    <div class="w-full h-1.5 bg-ink-black/10">
                      <div class="h-full ${i === 0 ? 'bg-rust-accent' : 'bg-ink-black'}" style="width:${pct}%"></div>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="p-8 text-center text-on-surface-variant text-sm italic">No mentor earnings yet.</div>`}
            </div>
          </div>
        </div>

        <!-- Top courses -->
        <section class="border-2 border-ink-black shadow-hard bg-paper-base overflow-hidden">
          <div class="px-5 py-3 border-b-2 border-ink-black bg-tertiary-fixed flex items-center justify-between">
            <div>
              <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Top Courses</p>
              <p class="font-black text-lg leading-none" style="font-family:'Oswald',sans-serif;">By total enrollments</p>
            </div>
            <p class="font-mono text-[10px] uppercase opacity-50">${ins?.headline?.activeEnrollments || 0} active · ${ins?.headline?.totalEnrollments || 0} all-time</p>
          </div>
          <div class="divide-y divide-ink-black/10">
            ${topCourses.length ? topCourses.map((c, i) => {
              const pct = (c.count / maxCourseCount) * 100;
              return `
                <div class="px-5 py-3 grid grid-cols-12 gap-3 items-center">
                  <div class="col-span-1 w-7 h-7 border-2 border-ink-black ${i === 0 ? 'bg-rust-accent text-paper-base' : 'bg-paper-base'} grid place-items-center font-black text-xs" style="font-family:'Oswald',sans-serif;">${i + 1}</div>
                  <div class="col-span-7 min-w-0">
                    <p class="font-bold truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(c.title || 'Untitled')}</p>
                    <div class="flex items-center gap-2 text-[10px] uppercase tracking-wider text-on-surface-variant mt-0.5">
                      <span>${escapeHTML(c.skillCategory || '')}</span>
                      <span>·</span>
                      <span>${escapeHTML(c.mentorName || 'Unknown')}</span>
                      <span>·</span>
                      <span class="text-rust-accent font-bold">${c.priceCredits || 0} cr</span>
                    </div>
                  </div>
                  <div class="col-span-3">
                    <div class="w-full h-2 bg-ink-black/10">
                      <div class="h-full ${i === 0 ? 'bg-rust-accent' : 'bg-ink-black'}" style="width:${pct}%"></div>
                    </div>
                  </div>
                  <div class="col-span-1 text-right font-mono text-sm font-bold tabular-nums">${c.count}</div>
                </div>
              `;
            }).join('') : `<div class="p-8 text-center text-on-surface-variant text-sm italic">No enrollments yet.</div>`}
          </div>
        </section>

        <!-- Secondary counts -->
        <section class="grid grid-cols-2 md:grid-cols-4 gap-3">
          ${[
            ['Open Sessions', t.openSessions, 'event_available'],
            ['Demo Sessions', t.demoSessions, 'rocket_launch'],
            ['Auditions Live', t.auditionSessions, 'how_to_vote'],
            ['Community Posts', t.posts, 'forum']
          ].map(([label, val, icon]) => `
            <div class="bg-paper-base border-2 border-ink-black p-4">
              <div class="flex items-center gap-2 mb-1">
                <span class="material-symbols-outlined text-[16px] text-rust-accent">${icon}</span>
                <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">${label}</p>
              </div>
              <p class="font-black text-2xl leading-none" style="font-family:'Oswald',sans-serif;">${(val ?? 0).toLocaleString()}</p>
            </div>
          `).join('')}
        </section>

      </div>
    `;

    // Wire up the "needs attention" tab jump buttons.
    contentEl.querySelectorAll('[data-go-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setTab(btn.getAttribute('data-go-tab')));
    });
  }

  // ─── MENTOR APPLICATIONS ───
  async function renderApplications() {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading applications…</div>`;
    let apps;
    try {
      apps = await listApplications('pending');
    } catch (err) {
      contentEl.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }
    if (!apps.length) {
      contentEl.innerHTML = `
        <div class="bg-paper-base border-dashed border-2 border-ink-black p-12 text-center">
          <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3">how_to_reg</span>
          <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">No pending applications</p>
          <p class="text-on-surface-variant mt-1">New mentor requests will appear here for approval.</p>
        </div>`;
      return;
    }
    contentEl.innerHTML = `<div class="grid grid-cols-1 lg:grid-cols-2 gap-4" id="apps-grid">
      ${apps.map((a) => `
        <article class="bg-paper-base border-2 border-ink-black shadow-hard p-5 space-y-4" data-app="${a._id}">
          <div class="flex items-center gap-3 border-b border-ink-black/10 pb-3">
            <div class="w-12 h-12 rounded-full border-2 border-ink-black bg-primary-fixed grid place-items-center font-bold" style="font-family:'Oswald',sans-serif;">${initials(a.applicant?.name)}</div>
            <div>
              <p class="font-label-lg text-label-lg uppercase font-bold leading-none">${escapeHTML(a.applicant?.name || 'Applicant')}</p>
              <p class="text-body-sm text-on-surface-variant">${escapeHTML(a.applicant?.email || '')}</p>
            </div>
          </div>
          <div class="space-y-2 text-body-sm">
            <p><span class="font-bold uppercase text-label-md">Expertise:</span> ${escapeHTML(a.expertise || '—')}</p>
            <p><span class="font-bold uppercase text-label-md">Experience:</span> ${escapeHTML(a.experience || '—')}</p>
            ${a.portfolio ? `<p><span class="font-bold uppercase text-label-md">Portfolio:</span> <a href="${escapeHTML(a.portfolio)}" target="_blank" rel="noopener" class="text-rust-accent underline break-all">${escapeHTML(a.portfolio)}</a></p>` : ''}
            <p class="text-on-surface-variant italic">"${escapeHTML(a.motivation || '')}"</p>
          </div>
          <div class="bg-tertiary-fixed border border-ink-black/20 p-3 text-xs flex gap-2 items-start">
            <span class="material-symbols-outlined text-rust-accent text-[16px] shrink-0">info</span>
            <span class="text-on-surface-variant">Approving will auto-schedule a free audition session 3 days out. The user becomes a <strong>Mentor Candidate</strong> (not a full mentor) until learners rate them.</span>
          </div>
          <div class="flex gap-2 pt-2 border-t border-ink-black/10">
            <button class="app-approve flex-1 bg-rust-accent text-paper-base border-2 border-ink-black py-2.5 font-label-md uppercase font-bold hover:translate-x-0.5 hover:translate-y-0.5 transition-all" data-id="${a._id}">Approve → Audition</button>
            <button class="app-reject flex-1 bg-paper-base border-2 border-ink-black py-2.5 font-label-md uppercase font-bold hover:bg-surface-variant transition-all" data-id="${a._id}">Reject</button>
          </div>
        </article>`).join('')}
    </div>`;

    contentEl.querySelectorAll('.app-approve, .app-reject').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const decision = btn.classList.contains('app-approve') ? 'approved' : 'rejected';
        const note = decision === 'rejected' ? (prompt('Optional note to the applicant:') || '') : '';
        const card = contentEl.querySelector(`[data-app="${id}"]`);
        card?.querySelectorAll('button').forEach((b) => (b.disabled = true));
        try {
          await reviewApplication(id, decision, note);
          showToast(decision === 'approved' ? 'Approved — audition scheduled!' : 'Application rejected.', 'success');
          renderApplications();
        } catch (err) {
          showToast(err.message || 'Failed to review', 'error');
          card?.querySelectorAll('button').forEach((b) => (b.disabled = false));
        }
      });
    });
  }

  // ─── MENTORS (per-mentor profile + stats) ───
  async function renderMentors() {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading mentor stats…</div>`;
    let mentors;
    try {
      mentors = await getMentorsWithStats();
    } catch (err) {
      contentEl.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }

    if (!mentors.length) {
      contentEl.innerHTML = `
        <div class="bg-paper-base border-dashed border-2 border-ink-black p-12 text-center">
          <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3">workspace_premium</span>
          <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">No mentors yet</p>
          <p class="text-on-surface-variant mt-1">Approve a mentor application + their audition to populate this view.</p>
        </div>`;
      return;
    }

    const totalEarned = mentors.reduce((s, m) => s + (m.stats.creditsEarnedLifetime || 0), 0);
    const totalLearners = mentors.reduce((s, m) => s + (m.stats.uniqueLearners || 0), 0);
    const totalCourses = mentors.reduce((s, m) => s + (m.stats.courses || 0), 0);
    const totalEscrow = mentors.reduce((s, m) => s + (m.stats.creditsInEscrow || 0), 0);

    function timeAgo(iso) {
      if (!iso) return 'No activity yet';
      const ms = Date.now() - new Date(iso).getTime();
      const d = Math.floor(ms / (1000 * 60 * 60 * 24));
      if (d < 1) return 'Today';
      if (d < 7) return `${d}d ago`;
      if (d < 30) return `${Math.floor(d / 7)}w ago`;
      return `${Math.floor(d / 30)}mo ago`;
    }

    contentEl.innerHTML = `
      <!-- Top summary strip -->
      <div class="bg-ink-black text-paper-base px-5 py-4 mb-5 grid grid-cols-2 md:grid-cols-4 gap-3 border-2 border-ink-black">
        ${[
          ['Mentors',            mentors.length,                            'workspace_premium'],
          ['Courses',            totalCourses,                              'menu_book'],
          ['Learners taught',    totalLearners,                             'groups'],
          ['Credits earned',     totalEarned.toLocaleString(),              'payments']
        ].map(([label, val, icon]) => `
          <div>
            <div class="flex items-center gap-2 mb-1">
              <span class="material-symbols-outlined text-[14px] text-rust-accent">${icon}</span>
              <p class="font-mono uppercase text-[9px] tracking-widest opacity-70">${label}</p>
            </div>
            <p class="font-black text-2xl leading-none" style="font-family:'Oswald',sans-serif;">${val}</p>
          </div>
        `).join('')}
      </div>

      <!-- Mentor cards -->
      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5" id="mentors-grid">
        ${mentors.map((m, idx) => {
          const initialsTxt = initials(m.name);
          const skills = (m.skillsOffered || []).slice(0, 3);
          const isTop = idx === 0;

          return `
            <article class="bg-paper-base border-2 border-ink-black shadow-hard overflow-hidden" data-mentor="${m._id}">
              <!-- Header strip -->
              <div class="bg-ink-black text-paper-base px-5 py-2 flex items-center justify-between">
                <p class="font-mono uppercase text-[10px] tracking-[.3em] flex items-center gap-2">
                  ${isTop ? '<span class="text-rust-accent">★</span>' : ''}
                  ${isTop ? 'Top Earner' : `Rank #${idx + 1}`}
                </p>
                <p class="font-mono text-[10px] uppercase tracking-widest opacity-70">Joined ${new Date(m.joinedAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })}</p>
              </div>

              <!-- Identity -->
              <div class="p-5 flex items-center gap-4 border-b border-ink-black/10">
                <div class="w-16 h-16 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-2xl overflow-hidden" style="font-family:'Oswald',sans-serif;">
                  ${m.profilePicture
                    ? `<img src="${escapeHTML(m.profilePicture)}" class="w-full h-full object-cover" alt="" />`
                    : initialsTxt}
                </div>
                <div class="min-w-0 flex-grow">
                  <p class="font-black text-xl truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(m.name)}</p>
                  <p class="text-xs text-on-surface-variant truncate mb-1">${escapeHTML(m.email)}</p>
                  ${skills.length ? `<div class="flex flex-wrap gap-1">${skills.map(s => `<span class="bg-tertiary-fixed border border-ink-black px-1.5 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(s.name)}</span>`).join('')}</div>` : ''}
                </div>
              </div>

              ${m.bio ? `
                <div class="px-5 py-3 border-b border-ink-black/10 text-sm text-on-surface-variant italic">
                  "${escapeHTML(m.bio)}"
                </div>
              ` : ''}

              <!-- Stats grid -->
              <div class="grid grid-cols-4 divide-x-2 divide-ink-black/10 border-b border-ink-black/10">
                <div class="p-3 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Courses</p>
                  <p class="font-black text-xl mt-1" style="font-family:'Oswald',sans-serif;">${m.stats.courses}</p>
                </div>
                <div class="p-3 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Learners</p>
                  <p class="font-black text-xl mt-1" style="font-family:'Oswald',sans-serif;">${m.stats.uniqueLearners}</p>
                </div>
                <div class="p-3 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Sessions</p>
                  <p class="font-black text-xl mt-1" style="font-family:'Oswald',sans-serif;">${m.stats.completedSessions}</p>
                </div>
                <div class="p-3 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Rating</p>
                  <p class="font-black text-xl mt-1 ${m.rating >= 4 ? 'text-deep-forest' : ''}" style="font-family:'Oswald',sans-serif;">${m.rating > 0 ? m.rating.toFixed(1) : '—'}</p>
                </div>
              </div>

              <!-- Credits row -->
              <div class="grid grid-cols-2 divide-x-2 divide-ink-black/10 border-b border-ink-black/10 bg-tertiary-fixed/40">
                <div class="p-3 flex items-center gap-2">
                  <span class="material-symbols-outlined text-deep-forest text-[18px]">trending_up</span>
                  <div>
                    <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Lifetime earned</p>
                    <p class="font-bold tabular-nums">${m.stats.creditsEarnedLifetime.toLocaleString()} cr</p>
                  </div>
                </div>
                <div class="p-3 flex items-center gap-2">
                  <span class="material-symbols-outlined text-rust-accent text-[18px]">lock</span>
                  <div>
                    <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Held in escrow</p>
                    <p class="font-bold tabular-nums">${m.stats.creditsInEscrow.toLocaleString()} cr</p>
                  </div>
                </div>
              </div>

              <!-- Footer: last activity + actions -->
              <div class="p-4 flex items-center justify-between gap-3 bg-surface flex-wrap">
                <p class="text-xs text-on-surface-variant uppercase tracking-wider">
                  <span class="font-mono text-[10px]">Last earned:</span>
                  <span class="font-bold">${timeAgo(m.lastEarnedAt)}</span>
                </p>
                <div class="flex items-center gap-2">
                  <button class="mentor-history-btn font-mono text-[10px] uppercase tracking-widest text-on-surface-variant hover:text-rust-accent underline" data-id="${m._id}" data-name="${escapeHTML(m.name)}">View notes</button>
                  <button class="mentor-note-btn bg-rust-accent text-paper-base border-2 border-ink-black px-3 py-1.5 font-label-md uppercase text-xs shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" data-id="${m._id}" data-name="${escapeHTML(m.name)}" style="font-family:'Oswald',sans-serif;">+ Send feedback</button>
                </div>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    // Wire up "Send feedback" + "View notes" buttons
    contentEl.querySelectorAll('.mentor-note-btn').forEach((btn) => {
      btn.addEventListener('click', () => openSendNoteModal(btn.getAttribute('data-id'), btn.getAttribute('data-name')));
    });
    contentEl.querySelectorAll('.mentor-history-btn').forEach((btn) => {
      btn.addEventListener('click', () => openNoteHistoryModal(btn.getAttribute('data-id'), btn.getAttribute('data-name')));
    });
  }

  // ─── Send-note modal (admin → mentor) ───
  let cachedTags = null;
  async function openSendNoteModal(mentorId, mentorName) {
    if (!cachedTags) {
      try { cachedTags = await getMentorNoteTags(); } catch { cachedTags = {}; }
    }
    const tags = cachedTags || {};
    const modalRoot = ensureModalRoot();

    modalRoot.innerHTML = `
      <div id="note-backdrop" class="fixed inset-0 z-[1100] bg-ink-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
        <div class="w-full max-w-xl bg-paper-base border-2 border-ink-black shadow-hard">
          <div class="bg-ink-black text-paper-base px-5 py-3 flex items-center justify-between border-b-2 border-ink-black">
            <p class="font-mono uppercase text-[11px] tracking-[.3em] flex items-center gap-2">
              <span class="material-symbols-outlined text-[14px]">edit_note</span>
              Note to ${escapeHTML(mentorName)}
            </p>
            <button id="note-close" class="hover:opacity-70"><span class="material-symbols-outlined">close</span></button>
          </div>
          <div class="p-6">
            <label class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant block mb-2">Pick a tag</label>
            <div class="grid grid-cols-2 gap-2 mb-5">
              ${Object.entries(tags).map(([key, t]) => `
                <label class="tag-opt border-2 border-ink-black p-3 cursor-pointer hover:bg-ink-black hover:text-paper-base transition-all bg-paper-base group" data-tag="${key}">
                  <input type="radio" name="note-tag" value="${key}" class="sr-only" />
                  <div class="flex items-center gap-2">
                    <span class="material-symbols-outlined text-[16px] text-rust-accent group-[.tag-active]:text-paper-base">${t.icon}</span>
                    <span class="font-bold text-xs uppercase" style="font-family:'Oswald',sans-serif;">${t.label}</span>
                  </div>
                </label>
              `).join('')}
            </div>

            <label class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant block mb-2">Add a personal note <span class="normal-case text-on-surface-variant/70">(optional)</span></label>
            <textarea id="note-msg" rows="3" maxlength="500"
              class="w-full bg-surface border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none resize-none mb-2"
              placeholder="e.g. Your last two sessions ran 15+ min over schedule — consider trimming the recap section."></textarea>
            <p class="text-[10px] uppercase tracking-widest text-on-surface-variant text-right mb-5" id="note-char">0 / 500</p>

            <div class="flex justify-end gap-3">
              <button id="note-cancel" class="font-label-md uppercase text-sm text-on-surface-variant hover:text-ink-black">Cancel</button>
              <button id="note-send" disabled
                class="bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-2.5 font-label-md uppercase text-sm shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:translate-x-0 disabled:hover:translate-y-0 disabled:hover:shadow-hard"
                style="font-family:'Oswald',sans-serif;">Send note</button>
            </div>
          </div>
        </div>
      </div>
    `;

    let selectedTag = null;
    const sendBtn = modalRoot.querySelector('#note-send');
    const msgEl = modalRoot.querySelector('#note-msg');
    const charEl = modalRoot.querySelector('#note-char');

    modalRoot.querySelectorAll('.tag-opt').forEach((opt) => {
      opt.addEventListener('click', () => {
        modalRoot.querySelectorAll('.tag-opt').forEach((o) => {
          o.classList.remove('bg-ink-black', 'text-paper-base', 'tag-active');
          o.classList.add('bg-paper-base');
        });
        opt.classList.add('bg-ink-black', 'text-paper-base', 'tag-active');
        opt.classList.remove('bg-paper-base');
        selectedTag = opt.getAttribute('data-tag');
        sendBtn.disabled = false;
      });
    });

    msgEl.addEventListener('input', () => { charEl.textContent = `${msgEl.value.length} / 500`; });

    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#note-close').addEventListener('click', close);
    modalRoot.querySelector('#note-cancel').addEventListener('click', close);
    modalRoot.querySelector('#note-backdrop').addEventListener('click', (e) => { if (e.target.id === 'note-backdrop') close(); });

    sendBtn.addEventListener('click', async () => {
      if (!selectedTag) return;
      sendBtn.disabled = true;
      sendBtn.textContent = 'Sending…';
      try {
        await sendMentorNote(mentorId, { tag: selectedTag, message: msgEl.value.trim() });
        showToast(`Note sent to ${mentorName}.`, 'success');
        close();
      } catch (err) {
        showToast(err.message || 'Could not send note', 'error');
        sendBtn.disabled = false;
        sendBtn.textContent = 'Send note';
      }
    });
  }

  // ─── Note history modal ───
  async function openNoteHistoryModal(mentorId, mentorName) {
    const modalRoot = ensureModalRoot();
    modalRoot.innerHTML = `
      <div id="hist-backdrop" class="fixed inset-0 z-[1100] bg-ink-black/70 flex items-center justify-center p-4 backdrop-blur-sm">
        <div class="w-full max-w-xl bg-paper-base border-2 border-ink-black shadow-hard max-h-[80vh] flex flex-col">
          <div class="bg-ink-black text-paper-base px-5 py-3 flex items-center justify-between border-b-2 border-ink-black shrink-0">
            <p class="font-mono uppercase text-[11px] tracking-[.3em]">Note history · ${escapeHTML(mentorName)}</p>
            <button id="hist-close" class="hover:opacity-70"><span class="material-symbols-outlined">close</span></button>
          </div>
          <div class="overflow-y-auto p-5" id="hist-body">
            <div class="text-center text-on-surface-variant text-sm py-10">Loading…</div>
          </div>
        </div>
      </div>
    `;
    const close = () => { modalRoot.innerHTML = ''; };
    modalRoot.querySelector('#hist-close').addEventListener('click', close);
    modalRoot.querySelector('#hist-backdrop').addEventListener('click', (e) => { if (e.target.id === 'hist-backdrop') close(); });

    try {
      const notes = await listMentorNotes(mentorId);
      const tags = cachedTags || (cachedTags = await getMentorNoteTags());
      const body = modalRoot.querySelector('#hist-body');

      if (!notes.length) {
        body.innerHTML = `<div class="text-center text-on-surface-variant text-sm py-10 italic">No notes sent yet. Use "+ Send feedback" on the mentor card to start.</div>`;
        return;
      }
      body.innerHTML = notes.map((n) => {
        const tag = tags[n.tag] || { label: n.tag, icon: 'edit_note', tone: 'info' };
        const toneClass = tag.tone === 'warning' ? 'bg-rust-accent/15' : tag.tone === 'good' ? 'bg-deep-forest/15' : 'bg-tertiary-fixed';
        return `
          <div class="border-2 border-ink-black p-3 mb-3 ${toneClass}">
            <div class="flex items-center gap-2 mb-1">
              <span class="material-symbols-outlined text-[16px] text-rust-accent">${tag.icon}</span>
              <p class="font-bold text-sm uppercase" style="font-family:'Oswald',sans-serif;">${escapeHTML(tag.label)}</p>
              <p class="ml-auto font-mono text-[9px] uppercase tracking-widest text-on-surface-variant">${new Date(n.createdAt).toLocaleDateString()} · ${n.status}</p>
            </div>
            ${n.message ? `<p class="text-sm text-on-surface-variant italic">"${escapeHTML(n.message)}"</p>` : ''}
            <p class="text-[10px] text-on-surface-variant mt-2 uppercase tracking-wider">by ${escapeHTML(n.admin?.name || 'Admin')}</p>
          </div>
        `;
      }).join('');
    } catch (err) {
      modalRoot.querySelector('#hist-body').innerHTML = `<div class="text-center text-rust-accent text-sm py-10">${escapeHTML(err.message)}</div>`;
    }
  }

  function ensureModalRoot() {
    let r = document.getElementById('admin-modal-root');
    if (!r) {
      r = document.createElement('div');
      r.id = 'admin-modal-root';
      document.body.appendChild(r);
    }
    return r;
  }

  // ─── MENTOR CANDIDATES (audition flow) ───
  async function renderCandidates() {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading mentor candidates…</div>`;
    let candidates;
    try {
      candidates = await getCandidates();
    } catch (err) {
      contentEl.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }

    if (!candidates.length) {
      contentEl.innerHTML = `
        <div class="bg-paper-base border-dashed border-2 border-ink-black p-12 text-center">
          <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-3">how_to_vote</span>
          <p class="font-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">No mentor candidates right now</p>
          <p class="text-on-surface-variant mt-1">When you approve a mentor application, the user becomes a candidate and gets an audition session scheduled. They'll appear here for you to track + decide.</p>
        </div>`;
      return;
    }

    contentEl.innerHTML = `
      <!-- Explainer strip -->
      <div class="bg-ink-black text-paper-base px-5 py-3 mb-5 flex items-center gap-3 flex-wrap">
        <span class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent">Audition Flow</span>
        <span class="text-xs uppercase tracking-wider opacity-80">Application approved → Audition scheduled → Learners rate → Auto-promote at avg ≥ 4.0 across 3+ ratings</span>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-2 gap-5" id="candidates-grid">
        ${candidates.map(c => {
          const avg = c.stats?.avgRating || 0;
          const count = c.stats?.feedbackCount || 0;
          const meetsThreshold = avg >= 4.0 && count >= 3;
          const auditionDate = c.auditionSession
            ? new Date(c.auditionSession.scheduledAt || c.auditionSession.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
            : '—';
          const attendees = c.auditionSession?.participants?.length || 0;
          const initialsTxt = initials(c.name);
          // AI sentiment across all of this candidate's written feedback.
          const mood = aggregateSentiment((c.recentFeedbacks || []).map(f => f.comments));
          const moodBar = {
            positive: 'bg-deep-forest', negative: 'bg-rust-accent', mixed: 'bg-tertiary-fixed', neutral: 'bg-surface-variant'
          }[mood.tone] || 'bg-surface-variant';

          return `
            <article class="bg-paper-base border-2 border-ink-black shadow-hard overflow-hidden" data-candidate="${c._id}">
              <!-- Top strip -->
              <div class="bg-ink-black text-paper-base px-5 py-2 flex items-center justify-between">
                <p class="font-mono uppercase text-[10px] tracking-[.3em] flex items-center gap-2">
                  <span class="w-2 h-2 ${meetsThreshold ? 'bg-green-400' : 'bg-rust-accent'} rounded-full ${meetsThreshold ? 'animate-pulse' : ''}"></span>
                  ${meetsThreshold ? 'Auto-Promote Ready' : 'Awaiting Reviews'}
                </p>
                <p class="font-mono text-[10px] uppercase tracking-widest opacity-70">Joined ${new Date(c.createdAt).toLocaleDateString()}</p>
              </div>

              <!-- Header -->
              <div class="p-5 flex items-center gap-4 border-b border-ink-black/10">
                <div class="w-14 h-14 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-xl overflow-hidden" style="font-family:'Oswald',sans-serif;">
                  ${c.profilePicture
                    ? `<img src="${c.profilePicture}" class="w-full h-full object-cover" alt="" />`
                    : initialsTxt}
                </div>
                <div class="min-w-0 flex-grow">
                  <p class="font-mono uppercase text-[10px] tracking-widest text-rust-accent">Mentor Candidate</p>
                  <p class="font-black text-xl truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(c.name || 'Unnamed')}</p>
                  <p class="text-xs text-on-surface-variant truncate">${escapeHTML(c.email || '')}</p>
                </div>
              </div>

              <!-- Stats -->
              <div class="grid grid-cols-3 divide-x-2 divide-ink-black/10 border-b-2 border-ink-black/10">
                <div class="p-4 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Avg Rating</p>
                  <p class="font-black text-2xl ${meetsThreshold ? 'text-deep-forest' : 'text-ink-black'}" style="font-family:'Oswald',sans-serif;">
                    ${avg > 0 ? avg.toFixed(1) : '—'}
                  </p>
                  <p class="text-[10px] uppercase text-on-surface-variant">${avg > 0 ? '/ 5.0' : 'no ratings'}</p>
                </div>
                <div class="p-4 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Reviews</p>
                  <p class="font-black text-2xl" style="font-family:'Oswald',sans-serif;">${count}</p>
                  <p class="text-[10px] uppercase text-on-surface-variant">of ${3} needed</p>
                </div>
                <div class="p-4 text-center">
                  <p class="font-mono uppercase text-[9px] tracking-widest text-on-surface-variant">Attended</p>
                  <p class="font-black text-2xl" style="font-family:'Oswald',sans-serif;">${attendees}</p>
                  <p class="text-[10px] uppercase text-on-surface-variant">learners</p>
                </div>
              </div>

              <!-- Learner mood (AI sentiment) -->
              ${mood.count ? `
              <div class="px-5 py-3 border-b border-ink-black/10">
                <div class="flex items-center justify-between mb-1.5">
                  <p class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[14px]" style="font-variation-settings:'FILL' 1;">psychology</span>
                    Learner mood · AI
                  </p>
                  <span class="font-mono text-[11px] uppercase tracking-wider font-bold">${mood.emoji} ${mood.label} <span class="text-on-surface-variant">(${mood.count})</span></span>
                </div>
                <div class="h-2 border-2 border-ink-black bg-paper-base overflow-hidden">
                  <div class="h-full ${moodBar}" style="width:${mood.pct}%;"></div>
                </div>
              </div>` : ''}

              <!-- Audition session -->
              <div class="px-5 py-3 bg-tertiary-fixed/40 border-b border-ink-black/10 text-xs flex items-center gap-2">
                <span class="material-symbols-outlined text-[16px] text-rust-accent">event</span>
                <span class="uppercase tracking-wider text-on-surface-variant">Audition:</span>
                <span class="font-bold">${auditionDate}</span>
                ${c.auditionSession?.status === 'completed' ? '<span class="ml-auto bg-deep-forest text-paper-base px-2 py-0.5 uppercase text-[10px] tracking-widest font-bold">Done</span>' : ''}
              </div>

              <!-- Recent feedbacks -->
              ${c.recentFeedbacks?.length ? `
                <div class="p-5 space-y-2 border-b border-ink-black/10 max-h-48 overflow-y-auto">
                  <p class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant mb-2">Recent Feedback</p>
                  ${c.recentFeedbacks.slice(0, 3).map(f => `
                    <div class="bg-surface border-2 border-ink-black/10 p-3 text-sm">
                      <div class="flex items-center gap-2 mb-1 flex-wrap">
                        <span class="font-bold text-xs uppercase">${escapeHTML(f.learner?.name || 'Learner')}</span>
                        <span class="text-rust-accent text-xs">${'★'.repeat(f.rating)}${'☆'.repeat(5 - f.rating)}</span>
                        ${f.comments ? sentimentChipHTML(analyzeSentiment(f.comments)) : ''}
                      </div>
                      ${f.comments ? `<p class="text-on-surface-variant text-xs italic">"${escapeHTML(f.comments)}"</p>` : '<p class="text-on-surface-variant text-xs italic opacity-50">No comments</p>'}
                    </div>
                  `).join('')}
                </div>
              ` : `
                <div class="p-5 text-center text-on-surface-variant text-sm italic border-b border-ink-black/10">
                  No feedback submitted yet.
                </div>
              `}

              <!-- Actions -->
              <div class="p-4 flex gap-2 bg-surface">
                <button class="candidate-promote-btn flex-1 bg-deep-forest text-paper-base border-2 border-ink-black px-3 py-2.5 font-label-md uppercase text-xs shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" data-id="${c._id}" style="font-family:'Oswald',sans-serif;">
                  ${meetsThreshold ? '✓ Promote (Met Bar)' : 'Promote Anyway'}
                </button>
                <button class="candidate-reject-btn flex-1 bg-paper-base text-ink-black border-2 border-ink-black px-3 py-2.5 font-label-md uppercase text-xs hover:bg-rust-accent hover:text-paper-base transition-colors" data-id="${c._id}" data-name="${escapeHTML(c.name || '')}" style="font-family:'Oswald',sans-serif;">
                  Reject
                </button>
              </div>
            </article>
          `;
        }).join('')}
      </div>
    `;

    // Promote handlers
    contentEl.querySelectorAll('.candidate-promote-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        if (!confirm('Promote this candidate to full Mentor? They will be able to create paid courses.')) return;
        btn.disabled = true;
        btn.textContent = 'Promoting…';
        try {
          await promoteCandidate(id);
          showToast('Promoted to Mentor!', 'success');
          renderCandidates();
        } catch (err) {
          showToast(err.message || 'Failed to promote', 'error');
          btn.disabled = false;
        }
      });
    });

    // Reject handlers
    contentEl.querySelectorAll('.candidate-reject-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const name = btn.getAttribute('data-name');
        const reason = prompt(`Reject ${name} as mentor? Optional reason for the notification:`);
        if (reason === null) return; // cancelled
        btn.disabled = true;
        btn.textContent = 'Rejecting…';
        try {
          await rejectCandidate(id, reason || '');
          showToast('Candidate reverted to user.', 'success');
          renderCandidates();
        } catch (err) {
          showToast(err.message || 'Failed to reject', 'error');
          btn.disabled = false;
        }
      });
    });
  }

  // ─── DEMO SESSIONS ───
  async function renderDemos(minDateVal) {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading…</div>`;
    try {
      allSessions = await getAllSessions();
    } catch {
      allSessions = [];
    }
    const demos = allSessions.filter((s) => s.isDemo);

    contentEl.innerHTML = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <!-- Create demo -->
        <div class="lg:col-span-5">
          <div class="bg-paper-base border-2 border-ink-black shadow-hard">
            <div class="bg-tertiary border-b-2 border-ink-black p-4"><h2 class="font-label-lg text-paper-base uppercase tracking-widest">New Demo Session</h2></div>
            <form id="demo-form" class="p-5 space-y-3">
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Title</label><input id="dm-title" type="text" required class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="Free Demo: Intro to UI Design" /></div>
              <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Description</label><textarea id="dm-desc" rows="3" required class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="What anyone joining will see / learn (min 10 chars)."></textarea></div>
              <div class="grid grid-cols-2 gap-3">
                <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Category</label><select id="dm-cat" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md">${CATEGORIES.map((c) => `<option value="${c}">${c}</option>`).join('')}</select></div>
                <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Max Seats</label><input id="dm-max" type="number" min="1" max="20" value="10" class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              </div>
              <div class="grid grid-cols-3 gap-3">
                <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Date</label><input id="dm-date" type="date" required min="${minDateVal}" value="${minDateVal}" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
                <div class="space-y-1"><label class="font-label-md uppercase block font-bold">Start</label><input id="dm-start" type="time" required value="17:00" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
                <div class="space-y-1"><label class="font-label-md uppercase block font-bold">End</label><input id="dm-end" type="time" required value="18:00" class="w-full bg-paper-base border-2 border-ink-black p-2 font-body-md focus:border-rust-accent focus:outline-none" /></div>
              </div>
              <p class="text-body-sm text-on-surface-variant italic flex items-center gap-2"><span class="material-symbols-outlined text-[16px] text-rust-accent">info</span> Demo sessions are free — anyone can join with no credits.</p>
              <button type="submit" id="dm-submit" class="w-full bg-rust-accent text-paper-base border-2 border-ink-black py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">Publish Demo</button>
            </form>
          </div>
        </div>
        <!-- Existing demos -->
        <div class="lg:col-span-7 space-y-3">
          <h2 class="font-headline-sm text-headline-sm uppercase border-b-2 border-ink-black pb-2" style="font-family:'Oswald',sans-serif;">Live Demo Sessions (${demos.length})</h2>
          <div id="demo-list" class="space-y-3">
            ${demos.length ? demos.map(demoRow).join('') : `<div class="bg-paper-base border-dashed border-2 border-ink-black p-8 text-center text-on-surface-variant">No demo sessions yet. Publish one — it shows up for every user under "Demo Sessions" on the Sessions page.</div>`}
          </div>
        </div>
      </div>`;

    bindDemoForm();
    bindRowActions();
  }

  function demoRow(s) {
    const seats = `${s.participants?.length || 0}/${s.maxParticipants}`;
    const when = new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    return `
      <div class="bg-paper-base border-2 border-ink-black p-4 flex items-center justify-between gap-3" data-sess="${s._id}">
        <div class="min-w-0">
          <p class="font-label-lg text-label-lg uppercase font-bold truncate">${escapeHTML(s.title)}</p>
          <p class="text-body-sm text-on-surface-variant">${escapeHTML(s.skillCategory)} · ${when} ${escapeHTML(s.startTime)} · ${seats} joined</p>
        </div>
        <div class="flex gap-2 shrink-0">
          <button class="sess-edit w-9 h-9 border-2 border-ink-black bg-paper-base hover:bg-surface-variant grid place-items-center" data-id="${s._id}" title="Edit"><span class="material-symbols-outlined text-[18px]">edit</span></button>
          <button class="sess-delete w-9 h-9 border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base grid place-items-center" data-id="${s._id}" title="Delete"><span class="material-symbols-outlined text-[18px]">delete</span></button>
        </div>
      </div>`;
  }

  function bindDemoForm() {
    contentEl.querySelector('#demo-form')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const btn = contentEl.querySelector('#dm-submit');
      const start = contentEl.querySelector('#dm-start').value;
      const end = contentEl.querySelector('#dm-end').value;
      if (end <= start) { showToast('End time must be after start time.', 'error'); return; }
      btn.disabled = true; btn.textContent = 'PUBLISHING…';
      try {
        await createSession({
          title: contentEl.querySelector('#dm-title').value,
          description: contentEl.querySelector('#dm-desc').value,
          skillCategory: contentEl.querySelector('#dm-cat').value,
          date: contentEl.querySelector('#dm-date').value,
          startTime: start,
          endTime: end,
          creditsRequired: 1,
          maxParticipants: Number(contentEl.querySelector('#dm-max').value || 10),
          isDemo: true,
          isFree: true,
          tags: ['demo']
        });
        showToast('Demo session published!', 'success');
        renderDemos(minDate);
      } catch (err) {
        showToast(err.message || 'Failed to publish demo', 'error');
        btn.disabled = false; btn.textContent = 'PUBLISH DEMO';
      }
    });
  }

  // ─── MANAGE MARKETPLACE (all sessions) ───
  async function renderManage() {
    contentEl.innerHTML = `<div class="text-center py-16 text-on-surface-variant font-label-lg">Loading sessions…</div>`;
    try {
      allSessions = await getAllSessions();
    } catch (err) {
      contentEl.innerHTML = `<div class="bg-paper-base border-2 border-ink-black p-8 text-center text-rust-accent">${escapeHTML(err.message)}</div>`;
      return;
    }
    if (!allSessions.length) {
      contentEl.innerHTML = `<div class="bg-paper-base border-dashed border-2 border-ink-black p-12 text-center text-on-surface-variant">No sessions on the platform yet.</div>`;
      return;
    }
    contentEl.innerHTML = `
      <div class="bg-paper-base border-2 border-ink-black shadow-hard overflow-x-auto">
        <table class="w-full text-left border-collapse min-w-[640px]">
          <thead>
            <tr class="bg-ink-black text-paper-base font-label-md text-label-md uppercase">
              <th class="p-3">Session</th><th class="p-3">Host</th><th class="p-3">When</th>
              <th class="p-3">Seats</th><th class="p-3">Type</th><th class="p-3">Status</th><th class="p-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${allSessions.map(manageRow).join('')}
          </tbody>
        </table>
      </div>`;
    bindRowActions();
  }

  function manageRow(s) {
    const seats = `${s.participants?.length || 0}/${s.maxParticipants}`;
    const when = `${new Date(s.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} ${escapeHTML(s.startTime)}`;
    const type = s.isDemo ? '<span class="bg-rust-accent text-paper-base border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">Demo</span>'
      : s.isFree ? '<span class="bg-secondary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">Free</span>'
      : `<span class="bg-surface-variant border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${s.creditsRequired} cr</span>`;
    return `
      <tr class="border-b border-ink-black/10 hover:bg-surface-bright" data-sess="${s._id}">
        <td class="p-3 font-bold">${escapeHTML(s.title)}</td>
        <td class="p-3 text-body-sm">${escapeHTML(s.host?.name || '—')}</td>
        <td class="p-3 text-body-sm whitespace-nowrap">${when}</td>
        <td class="p-3 text-body-sm">${seats}</td>
        <td class="p-3">${type}</td>
        <td class="p-3"><span class="text-label-md uppercase">${escapeHTML(s.status)}</span></td>
        <td class="p-3">
          <div class="flex gap-2 justify-end">
            <button class="sess-edit w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-variant grid place-items-center" data-id="${s._id}" title="Edit"><span class="material-symbols-outlined text-[16px]">edit</span></button>
            <button class="sess-delete w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base grid place-items-center" data-id="${s._id}" title="Delete"><span class="material-symbols-outlined text-[16px]">delete</span></button>
          </div>
        </td>
      </tr>`;
  }

  // ─── Row actions (edit/delete) — shared by demos + manage ───
  function bindRowActions() {
    contentEl.querySelectorAll('.sess-delete').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-id');
        const s = allSessions.find((x) => String(x._id) === String(id));
        if (!confirm(`Delete "${s?.title || 'this session'}"? Any reserved credits are refunded.`)) return;
        btn.disabled = true;
        try {
          await deleteSession(id);
          showToast('Session deleted.', 'success');
          activeTab === 'demos' ? renderDemos(minDate) : renderManage();
        } catch (err) {
          showToast(err.message || 'Failed to delete', 'error');
          btn.disabled = false;
        }
      });
    });
    contentEl.querySelectorAll('.sess-edit').forEach((btn) => {
      btn.addEventListener('click', () => openEdit(btn.getAttribute('data-id')));
    });
  }

  // ─── Edit modal ───
  function openEdit(id) {
    const s = allSessions.find((x) => String(x._id) === String(id));
    if (!s) return;
    editModal.querySelector('#ae-id').value = s._id;
    editModal.querySelector('#ae-title').value = s.title || '';
    editModal.querySelector('#ae-desc').value = s.description || '';
    editModal.querySelector('#ae-credits').value = s.creditsRequired || 1;
    editModal.querySelector('#ae-max').value = s.maxParticipants || 1;
    editModal.querySelector('#ae-date').value = new Date(s.date).toISOString().slice(0, 10);
    editModal.querySelector('#ae-start').value = s.startTime || '';
    editModal.querySelector('#ae-end').value = s.endTime || '';
    editModal.querySelector('#ae-status').value = s.status || 'open';
    editModal.querySelector('#ae-free').checked = !!s.isFree;
    editModal.querySelector('#ae-demo').checked = !!s.isDemo;
    editModal.classList.remove('hidden');
    editModal.classList.add('flex');
  }

  function closeEdit() {
    editModal.classList.add('hidden');
    editModal.classList.remove('flex');
  }

  editModal.querySelector('#admin-edit-close')?.addEventListener('click', closeEdit);
  editModal.addEventListener('click', (e) => { if (e.target === editModal) closeEdit(); });

  editModal.querySelector('#admin-edit-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = editModal.querySelector('#ae-id').value;
    const start = editModal.querySelector('#ae-start').value;
    const end = editModal.querySelector('#ae-end').value;
    if (end <= start) { showToast('End time must be after start time.', 'error'); return; }
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true; btn.textContent = 'SAVING…';
    try {
      await updateSession(id, {
        title: editModal.querySelector('#ae-title').value,
        description: editModal.querySelector('#ae-desc').value,
        creditsRequired: Number(editModal.querySelector('#ae-credits').value || 1),
        maxParticipants: Number(editModal.querySelector('#ae-max').value || 1),
        date: editModal.querySelector('#ae-date').value,
        startTime: start,
        endTime: end,
        status: editModal.querySelector('#ae-status').value,
        isFree: editModal.querySelector('#ae-free').checked,
        isDemo: editModal.querySelector('#ae-demo').checked
      });
      showToast('Session updated.', 'success');
      closeEdit();
      activeTab === 'demos' ? renderDemos(minDate) : renderManage();
    } catch (err) {
      showToast(err.message || 'Failed to update', 'error');
    } finally {
      btn.disabled = false; btn.textContent = 'SAVE CHANGES';
    }
  });

  // Initial tab
  setTab(activeTab);
}
