/* ═══════════════════════════════════════════
   SkillSwap+ — Become a Mentor (3-step form)
   Brutalist Craft design
   ═══════════════════════════════════════════ */
import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';

const STEPS = [
  { num: '01', title: 'Your Craft',   subtitle: 'What do you know?'     },
  { num: '02', title: 'Your Proof',   subtitle: 'Show your work.'        },
  { num: '03', title: 'Your Story',   subtitle: 'Why do you want to teach?' }
];

export function renderMentorApply(container) {
  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="flex-grow max-w-[1100px] mx-auto w-full px-6 lg:px-10 py-12 flex flex-col gap-10">

        <!-- Page header -->
        <section class="border-b-2 border-ink-black pb-6">
          <p class="font-label-md text-label-md uppercase text-rust-accent tracking-widest mb-2">Mentor Network</p>
          <h1 class="text-[clamp(2.4rem,6vw,4.5rem)] font-black uppercase leading-none tracking-tight" style="font-family:'Oswald',sans-serif;">Become a<br>Mentor</h1>
          <p class="mt-4 text-on-surface-variant max-w-xl font-body-lg">
            Share your expertise. Earn credits. Build your reputation.<br>
            New mentors do a free <strong>audition session</strong> — learners rate you, and if you clear the bar you're in.
          </p>
        </section>

        <!-- Status banner (hidden until needed) -->
        <div id="ma-status" class="hidden"></div>

        <!-- Two-column layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">

          <!-- LEFT: 3-step form -->
          <div class="lg:col-span-7" id="ma-form-col">

            <!-- Progress bar -->
            <div class="mb-8">
              <div class="flex items-center gap-0 mb-4" id="ma-step-indicators">
                ${STEPS.map((s, i) => `
                  <div class="flex items-center ${i < STEPS.length - 1 ? 'flex-1' : ''}">
                    <div class="step-dot w-10 h-10 border-2 border-ink-black flex items-center justify-center font-mono text-sm font-bold transition-all duration-300 ${i === 0 ? 'bg-ink-black text-paper-base' : 'bg-paper-base text-ink-black'}" data-step="${i}">
                      <span class="step-dot-check hidden">✓</span>
                      <span class="step-dot-num">${i + 1}</span>
                    </div>
                    ${i < STEPS.length - 1 ? `<div class="step-line h-0.5 flex-1 bg-ink-black/20 transition-all duration-300" data-line="${i}"></div>` : ''}
                  </div>
                `).join('')}
              </div>
              <div class="flex justify-between">
                ${STEPS.map((s, i) => `
                  <div class="text-center ${i === 1 ? 'flex-1' : ''}">
                    <p class="font-label-md uppercase text-[10px] tracking-widest step-label ${i === 0 ? 'text-ink-black font-bold' : 'text-ink-black/40'}" data-step-label="${i}">${s.title}</p>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Form card -->
            <form id="mentor-apply-form">
              <div class="bg-paper-base border-2 border-ink-black shadow-hard overflow-hidden">

                <!-- Step header -->
                <div class="border-b-2 border-ink-black p-6 flex items-end justify-between bg-tertiary-fixed" id="ma-step-header">
                  <div>
                    <p class="font-mono text-[11px] uppercase tracking-[.2em] text-ink-black/50" id="ma-step-num">${STEPS[0].num} / 03</p>
                    <h2 class="text-[1.8rem] font-black uppercase leading-none mt-1" style="font-family:'Oswald',sans-serif;" id="ma-step-title">${STEPS[0].title}</h2>
                  </div>
                  <p class="font-body-md text-on-surface-variant italic" id="ma-step-subtitle">${STEPS[0].subtitle}</p>
                </div>

                <!-- Step panels -->
                <div class="p-8">

                  <!-- Step 0: Your Craft -->
                  <div class="ma-step-panel" data-panel="0">
                    <div class="space-y-6">
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Areas of Expertise <span class="text-rust-accent">*</span></label>
                        <input id="ma-expertise" type="text"
                          class="w-full bg-surface border-2 border-ink-black p-4 font-body-md focus:border-rust-accent focus:outline-none transition-colors text-lg"
                          placeholder="e.g. UI/UX Design, React, Data Science"
                          required />
                        <p class="text-[11px] text-on-surface-variant">Separate multiple skills with commas.</p>
                      </div>
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Years of Experience <span class="text-rust-accent">*</span></label>
                        <div class="grid grid-cols-2 sm:grid-cols-4 gap-3" id="ma-experience-btns">
                          ${['1-3 years','3-5 years','5-10 years','10+ years'].map((opt, i) => `
                            <label class="exp-opt border-2 border-ink-black p-3 text-center cursor-pointer font-label-md uppercase text-sm transition-all hover:bg-ink-black hover:text-paper-base ${i === 0 ? 'bg-ink-black text-paper-base' : 'bg-paper-base text-ink-black'}">
                              <input type="radio" name="ma-experience" value="${opt}" class="sr-only" ${i === 0 ? 'checked' : ''} />
                              ${opt}
                            </label>
                          `).join('')}
                        </div>
                      </div>
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Primary Teaching Category <span class="text-rust-accent">*</span></label>
                        <select id="ma-category" class="w-full bg-surface border-2 border-ink-black p-4 font-body-md focus:border-rust-accent focus:outline-none">
                          ${['Programming','Design','Marketing','Data Science','Languages','Music','Writing','Business','Photography','Finance','Public Speaking','Other'].map(c => `<option>${c}</option>`).join('')}
                        </select>
                      </div>
                    </div>
                  </div>

                  <!-- Step 1: Your Proof -->
                  <div class="ma-step-panel hidden" data-panel="1">
                    <div class="space-y-6">
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Portfolio / LinkedIn URL</label>
                        <input id="ma-portfolio" type="url"
                          class="w-full bg-surface border-2 border-ink-black p-4 font-body-md focus:border-rust-accent focus:outline-none transition-colors"
                          placeholder="https://your-portfolio.com" />
                        <p class="text-[11px] text-on-surface-variant">Share a link that shows your work. Optional but recommended.</p>
                      </div>
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Have you taught or mentored before?</label>
                        <div class="grid grid-cols-2 gap-3">
                          ${[['yes','Yes — formally or informally'],['no','No — but I\'m ready']].map(([val, label], i) => `
                            <label class="taught-opt border-2 border-ink-black p-4 cursor-pointer font-label-md uppercase text-sm transition-all hover:bg-ink-black hover:text-paper-base ${i === 0 ? 'bg-ink-black text-paper-base' : 'bg-paper-base'}">
                              <input type="radio" name="ma-taught" value="${val}" class="sr-only" ${i === 0 ? 'checked' : ''} />
                              ${label}
                            </label>
                          `).join('')}
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- Step 2: Your Story -->
                  <div class="ma-step-panel hidden" data-panel="2">
                    <div class="space-y-6">
                      <div class="space-y-2">
                        <label class="font-label-md text-ink-black uppercase block tracking-widest text-[11px]">Why do you want to mentor? <span class="text-rust-accent">*</span></label>
                        <textarea id="ma-motivation" rows="6"
                          class="w-full bg-surface border-2 border-ink-black p-4 font-body-md focus:border-rust-accent focus:outline-none transition-colors resize-none"
                          placeholder="Tell us what drives you to teach. What will your students gain from a session with you?"
                          required></textarea>
                        <div class="flex justify-between text-[11px] text-on-surface-variant">
                          <span>Be honest — reviewers look for genuine passion.</span>
                          <span id="ma-char-count">0 / 500</span>
                        </div>
                      </div>
                      <!-- Audition info callout -->
                      <div class="border-2 border-ink-black p-4 bg-tertiary-fixed flex gap-3">
                        <span class="material-symbols-outlined text-rust-accent shrink-0">info</span>
                        <div>
                          <p class="font-label-md uppercase text-sm font-bold">What happens next</p>
                          <p class="text-sm text-on-surface-variant mt-1">After admin review, you'll be scheduled for a <strong>free 30-min audition session</strong>. Learners attend and rate you. Average ≥ 4.0 stars across 3+ ratings = you're a Mentor.</p>
                        </div>
                      </div>
                    </div>
                  </div>

                </div>

                <!-- Navigation footer -->
                <div class="border-t-2 border-ink-black p-6 flex justify-between items-center bg-surface">
                  <button type="button" id="ma-back-btn"
                    class="hidden border-2 border-ink-black px-8 py-3 font-label-md uppercase hover:bg-ink-black hover:text-paper-base transition-all"
                    style="font-family:'Oswald',sans-serif;">
                    ← Back
                  </button>
                  <span></span>
                  <button type="button" id="ma-next-btn"
                    class="bg-ink-black text-paper-base border-2 border-ink-black px-10 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                    style="font-family:'Oswald',sans-serif;">
                    Next →
                  </button>
                  <button type="submit" id="ma-submit-btn"
                    class="hidden bg-rust-accent text-paper-base border-2 border-ink-black px-10 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all"
                    style="font-family:'Oswald',sans-serif;">
                    Submit Application
                  </button>
                </div>

              </div>
            </form>
          </div>

          <!-- RIGHT: Why mentor + requirements -->
          <div class="lg:col-span-5 space-y-6">
            <!-- Audition Flow explainer -->
            <div class="border-2 border-ink-black shadow-hard overflow-hidden">
              <div class="bg-ink-black text-paper-base p-5 border-b-2 border-ink-black">
                <h3 class="font-black uppercase text-lg" style="font-family:'Oswald',sans-serif;">The Mentor Path</h3>
              </div>
              <div class="p-5 space-y-0">
                ${[
                  { icon: 'edit_note',       step: '01', label: 'Apply',         desc: 'Fill this form — takes 3 minutes.' },
                  { icon: 'hourglass_top',   step: '02', label: 'Admin Review',  desc: 'We review within 48 hours.' },
                  { icon: 'event',           step: '03', label: 'Audition',      desc: 'Free demo session, scheduled for you.' },
                  { icon: 'star',            step: '04', label: 'Learner Rating',desc: 'Attendees rate your session (1–5 ★).' },
                  { icon: 'verified',        step: '05', label: 'Mentor Badge',  desc: 'Avg ≥ 4.0 across 3+ ratings = you\'re in.' }
                ].map((item, i, arr) => `
                  <div class="flex gap-4 py-4 ${i < arr.length - 1 ? 'border-b border-ink-black/10' : ''}">
                    <div class="w-8 h-8 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center shrink-0">
                      <span class="material-symbols-outlined text-[16px]">${item.icon}</span>
                    </div>
                    <div>
                      <p class="font-label-md uppercase text-[11px] tracking-widest text-rust-accent">${item.step}</p>
                      <p class="font-bold text-sm uppercase">${item.label}</p>
                      <p class="text-sm text-on-surface-variant mt-0.5">${item.desc}</p>
                    </div>
                  </div>
                `).join('')}
              </div>
            </div>

            <!-- Perks card -->
            <div class="bg-rust-accent text-paper-base border-2 border-ink-black p-6 shadow-hard relative overflow-hidden">
              <div class="absolute -top-4 -right-4 w-20 h-20 border-2 border-paper-base/20 rotate-12"></div>
              <h3 class="font-black uppercase text-lg mb-4" style="font-family:'Oswald',sans-serif;">Mentor Perks</h3>
              <ul class="space-y-3">
                ${[
                  { icon: 'toll',         text: 'Earn credits for every course' },
                  { icon: 'verified',     text: 'Verified badge on your profile' },
                  { icon: 'trending_up',  text: 'Top listing in the marketplace' },
                  { icon: 'groups',       text: 'Access to the mentor community' },
                ].map(b => `
                  <li class="flex items-center gap-3 text-sm">
                    <span class="material-symbols-outlined text-paper-base/70 text-[18px]">${b.icon}</span>
                    <span>${b.text}</span>
                  </li>
                `).join('')}
              </ul>
            </div>
          </div>

        </div>
      </main>
      ${getFooterHTML()}
    </div>
  `;

  // ─── State ───────────────────────────────
  let currentStep = 0;
  const TOTAL_STEPS = 3;

  const panels    = container.querySelectorAll('.ma-step-panel');
  const dots      = container.querySelectorAll('.step-dot');
  const lines     = container.querySelectorAll('[data-line]');
  const labels    = container.querySelectorAll('[data-step-label]');
  const stepNum   = document.getElementById('ma-step-num');
  const stepTitle = document.getElementById('ma-step-title');
  const stepSub   = document.getElementById('ma-step-subtitle');
  const backBtn   = document.getElementById('ma-back-btn');
  const nextBtn   = document.getElementById('ma-next-btn');
  const submitBtn = document.getElementById('ma-submit-btn');

  // ─── Experience radio toggle ──────────────
  container.querySelectorAll('#ma-experience-btns .exp-opt').forEach(label => {
    label.addEventListener('click', () => {
      container.querySelectorAll('#ma-experience-btns .exp-opt').forEach(l => {
        l.classList.remove('bg-ink-black', 'text-paper-base');
        l.classList.add('bg-paper-base', 'text-ink-black');
      });
      label.classList.add('bg-ink-black', 'text-paper-base');
      label.classList.remove('bg-paper-base', 'text-ink-black');
    });
  });

  // ─── Taught radio toggle ─────────────────
  container.querySelectorAll('.taught-opt').forEach(label => {
    label.addEventListener('click', () => {
      container.querySelectorAll('.taught-opt').forEach(l => {
        l.classList.remove('bg-ink-black', 'text-paper-base');
      });
      label.classList.add('bg-ink-black', 'text-paper-base');
    });
  });

  // ─── Char counter ─────────────────────────
  document.getElementById('ma-motivation')?.addEventListener('input', (e) => {
    const len = e.target.value.length;
    document.getElementById('ma-char-count').textContent = `${len} / 500`;
    if (len > 500) e.target.value = e.target.value.slice(0, 500);
  });

  // ─── Step rendering ───────────────────────
  function goToStep(n) {
    panels.forEach((p, i) => p.classList.toggle('hidden', i !== n));

    dots.forEach((dot, i) => {
      const check = dot.querySelector('.step-dot-check');
      const num   = dot.querySelector('.step-dot-num');
      if (i < n) {
        dot.classList.add('bg-rust-accent', 'text-paper-base');
        dot.classList.remove('bg-ink-black', 'bg-paper-base');
        check.classList.remove('hidden');
        num.classList.add('hidden');
      } else if (i === n) {
        dot.classList.add('bg-ink-black', 'text-paper-base');
        dot.classList.remove('bg-rust-accent', 'bg-paper-base');
        check.classList.add('hidden');
        num.classList.remove('hidden');
      } else {
        dot.classList.remove('bg-ink-black', 'bg-rust-accent', 'text-paper-base');
        dot.classList.add('bg-paper-base', 'text-ink-black');
        check.classList.add('hidden');
        num.classList.remove('hidden');
      }
    });

    lines.forEach((line, i) => {
      line.classList.toggle('bg-rust-accent', i < n);
      line.classList.toggle('bg-ink-black/20', i >= n);
    });

    labels.forEach((lbl, i) => {
      lbl.classList.toggle('text-ink-black', i <= n);
      lbl.classList.toggle('font-bold', i === n);
      lbl.classList.toggle('text-ink-black/40', i > n);
    });

    stepNum.textContent   = `${STEPS[n].num} / 03`;
    stepTitle.textContent = STEPS[n].title;
    stepSub.textContent   = STEPS[n].subtitle;

    backBtn.classList.toggle('hidden', n === 0);
    nextBtn.classList.toggle('hidden', n === TOTAL_STEPS - 1);
    submitBtn.classList.toggle('hidden', n !== TOTAL_STEPS - 1);

    currentStep = n;
  }

  // ─── Validation per step ──────────────────
  function validateStep(n) {
    if (n === 0) {
      const exp = document.getElementById('ma-expertise')?.value.trim();
      if (!exp) { showToast('Please enter your areas of expertise.', 'error'); return false; }
    }
    if (n === 2) {
      const mot = document.getElementById('ma-motivation')?.value.trim();
      if (!mot || mot.length < 30) { showToast('Please write at least 30 characters about your motivation.', 'error'); return false; }
    }
    return true;
  }

  // ─── Navigation ───────────────────────────
  nextBtn?.addEventListener('click', () => {
    if (!validateStep(currentStep)) return;
    if (currentStep < TOTAL_STEPS - 1) goToStep(currentStep + 1);
  });

  backBtn?.addEventListener('click', () => {
    if (currentStep > 0) goToStep(currentStep - 1);
  });

  // ─── Form submit ──────────────────────────
  document.getElementById('mentor-apply-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!validateStep(currentStep)) return;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Submitting...';

    try {
      const expertise   = document.getElementById('ma-expertise')?.value.trim();
      const experience  = container.querySelector('input[name="ma-experience"]:checked')?.value || '1-3 years';
      const portfolio   = document.getElementById('ma-portfolio')?.value.trim() || '';
      const motivation  = document.getElementById('ma-motivation')?.value.trim();

      const { applyMentor } = await import('../services/user.service.js');
      const application = await applyMentor({ expertise, experience, portfolio, motivation });

      showToast('Application submitted! Admin will review within 48 hours.', 'success');
      renderStatus(application);
      document.getElementById('ma-form-col')?.classList.add('hidden');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showToast(err.message || 'Failed to submit. Please try again.', 'error');
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Submit Application';
    }
  });

  // ─── HTML escape ─────────────────────────
  function esc(str = '') {
    return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
      .replace(/"/g,'&quot;').replace(/'/g,'&#39;');
  }

  // ─── Status banner ────────────────────────
  const STATUS_CFG = {
    pending:  { bg: 'bg-tertiary-fixed',  text: 'text-ink-black',  icon: 'hourglass_top', label: 'Under Review' },
    approved: { bg: 'bg-deep-forest',     text: 'text-paper-base', icon: 'verified',      label: 'Approved — Audition Scheduled' },
    rejected: { bg: 'bg-rust-accent',     text: 'text-paper-base', icon: 'cancel',        label: 'Not Approved' }
  };

  function renderStatus(application) {
    const statusEl = document.getElementById('ma-status');
    if (!statusEl || !application) return;

    const cfg = STATUS_CFG[application.status] || STATUS_CFG.pending;
    const locked = application.status === 'pending' || application.status === 'approved';

    if (locked) {
      document.getElementById('ma-form-col')?.classList.add('hidden');
    }

    const note      = application.reviewNote ? `<p class="text-sm mt-2 opacity-90">${esc(application.reviewNote)}</p>` : '';
    const reapply   = application.status === 'rejected'
      ? `<p class="text-sm mt-2 opacity-90">You can update and resubmit below.</p>` : '';
    const nextSteps = application.status === 'approved'
      ? `<p class="text-sm mt-2 opacity-90">Check your dashboard — your audition session will appear there. Teach well!</p>` : '';

    statusEl.className = `${cfg.bg} ${cfg.text} border-2 border-ink-black p-6 shadow-hard flex gap-4 items-start`;
    statusEl.removeAttribute('hidden');
    statusEl.classList.remove('hidden');
    statusEl.innerHTML = `
      <span class="material-symbols-outlined text-[28px] shrink-0">${cfg.icon}</span>
      <div>
        <p class="font-black uppercase text-lg" style="font-family:'Oswald',sans-serif;">${esc(cfg.label)}</p>
        <p class="text-sm mt-1 opacity-90">Expertise: <strong>${esc(application.expertise || '')}</strong></p>
        ${note}${reapply}${nextSteps}
      </div>
    `;

    if (application.status === 'rejected') {
      document.getElementById('ma-form-col')?.classList.remove('hidden');
      const form = document.getElementById('mentor-apply-form');
      form?.querySelectorAll('input, select, textarea').forEach(f => { f.disabled = false; });
      submitBtn && (submitBtn.style.display = '');
    }
  }

  // ─── Load existing status on mount ────────
  (async () => {
    try {
      const { getMyMentorApplication } = await import('../services/user.service.js');
      const application = await getMyMentorApplication();
      if (application) renderStatus(application);
    } catch { /* non-blocking */ }
  })();

  // ─── Init first step ─────────────────────
  goToStep(0);
}
