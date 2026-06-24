/* ═══════════════════════════════════════════
   SkillSwap+ — Refer & Earn
   Real referral code + history + share buttons.
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { showToast } from '../components/toast.js';
import { getMyReferral } from '../services/user.service.js';
import { store } from '../state.js';

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&#039;');
}

function initials(name = '?') {
  return name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);
}

function timeAgo(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const d = Math.floor(ms / (1000 * 60 * 60 * 24));
  if (d < 1) return 'Today';
  if (d < 7) return `${d}d ago`;
  if (d < 30) return `${Math.floor(d / 7)}w ago`;
  return `${Math.floor(d / 30)}mo ago`;
}

export function renderReferral(container) {
  const user = store.getUserSafe();
  const firstName = user?.name?.split(' ')[0] || 'You';

  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="max-w-[1280px] mx-auto px-margin-desktop py-10 flex flex-col gap-8 flex-grow w-full">

        <!-- Header -->
        <header class="border-b-2 border-ink-black pb-5">
          <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent mb-2">Refer & Earn · ${escapeHTML(firstName)}</p>
          <h1 class="text-[clamp(2.4rem,5vw,3.8rem)] font-black uppercase leading-none tracking-tight" style="font-family:'Oswald',sans-serif;">
            Bring a friend.<br>Earn 50 credits.
          </h1>
          <p class="mt-3 text-on-surface-variant max-w-2xl">
            Every friend who signs up with your code gets a <strong>25-credit head start</strong>.
            You get <strong>50 credits</strong> the moment they join. No cap. No waiting.
          </p>
        </header>

        <!-- Code + share -->
        <section class="bg-ink-black text-paper-base border-2 border-ink-black shadow-hard overflow-hidden">
          <div class="px-6 py-3 border-b border-paper-base/10 flex items-center justify-between">
            <p class="font-mono uppercase text-[11px] tracking-[.3em] text-rust-accent flex items-center gap-2">
              <span class="material-symbols-outlined text-[14px]">qr_code</span>
              Your code
            </p>
            <p class="font-mono text-[10px] uppercase tracking-widest opacity-50" id="ref-status">Loading…</p>
          </div>
          <div class="p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div class="lg:col-span-7">
              <p id="ref-code" class="text-[clamp(2.4rem,5vw,3.6rem)] font-black leading-none tracking-tight tabular-nums" style="font-family:'Oswald',sans-serif;">— — — — —</p>
              <p id="ref-link" class="font-mono text-xs uppercase tracking-wider opacity-60 mt-3 truncate">Loading link…</p>
            </div>
            <div class="lg:col-span-5 flex flex-col gap-2">
              <button id="ref-copy-code" class="bg-rust-accent text-paper-base border-2 border-paper-base/30 hover:border-rust-accent px-5 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all flex items-center justify-center gap-2" style="font-family:'Oswald',sans-serif;">
                <span class="material-symbols-outlined text-[18px]">content_copy</span>
                Copy code
              </button>
              <button id="ref-copy-link" class="bg-paper-base text-ink-black border-2 border-paper-base/30 px-5 py-3 font-label-md uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all flex items-center justify-center gap-2" style="font-family:'Oswald',sans-serif;">
                <span class="material-symbols-outlined text-[18px]">link</span>
                Copy share link
              </button>
            </div>
          </div>

          <!-- Share row -->
          <div class="px-7 py-4 border-t border-paper-base/10 flex flex-wrap items-center gap-3">
            <p class="font-mono uppercase text-[10px] tracking-widest opacity-60 mr-2">Quick share</p>
            <button id="ref-share-wa" class="border-2 border-paper-base/30 hover:border-rust-accent px-3 py-1.5 text-xs uppercase flex items-center gap-1.5" style="font-family:'Oswald',sans-serif;">
              <span class="material-symbols-outlined text-[14px]">chat</span> WhatsApp
            </button>
            <button id="ref-share-tw" class="border-2 border-paper-base/30 hover:border-rust-accent px-3 py-1.5 text-xs uppercase flex items-center gap-1.5" style="font-family:'Oswald',sans-serif;">
              <span class="material-symbols-outlined text-[14px]">share</span> X / Twitter
            </button>
            <button id="ref-share-li" class="border-2 border-paper-base/30 hover:border-rust-accent px-3 py-1.5 text-xs uppercase flex items-center gap-1.5" style="font-family:'Oswald',sans-serif;">
              <span class="material-symbols-outlined text-[14px]">work</span> LinkedIn
            </button>
            <button id="ref-share-mail" class="border-2 border-paper-base/30 hover:border-rust-accent px-3 py-1.5 text-xs uppercase flex items-center gap-1.5" style="font-family:'Oswald',sans-serif;">
              <span class="material-symbols-outlined text-[14px]">mail</span> Email
            </button>
          </div>
        </section>

        <!-- Stats -->
        <section class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div class="bg-paper-base border-2 border-ink-black p-5 shadow-hard">
            <div class="flex items-center gap-2 mb-3">
              <span class="material-symbols-outlined text-rust-accent">group_add</span>
              <p class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant">Total referred</p>
            </div>
            <p id="stat-total" class="text-4xl font-black leading-none" style="font-family:'Oswald',sans-serif;">0</p>
          </div>
          <div class="bg-paper-base border-2 border-ink-black p-5 shadow-hard">
            <div class="flex items-center gap-2 mb-3">
              <span class="material-symbols-outlined text-deep-forest">payments</span>
              <p class="font-mono uppercase text-[10px] tracking-widest text-on-surface-variant">Credits earned</p>
            </div>
            <p id="stat-earned" class="text-4xl font-black leading-none text-deep-forest" style="font-family:'Oswald',sans-serif;">0</p>
          </div>
          <div class="bg-rust-accent text-paper-base border-2 border-ink-black p-5 shadow-hard relative overflow-hidden">
            <div class="absolute -top-4 -right-4 w-20 h-20 border-2 border-paper-base/20 rotate-12 pointer-events-none"></div>
            <div class="flex items-center gap-2 mb-3 relative">
              <span class="material-symbols-outlined">workspace_premium</span>
              <p class="font-mono uppercase text-[10px] tracking-widest opacity-80">Per signup</p>
            </div>
            <p class="text-4xl font-black leading-none relative" style="font-family:'Oswald',sans-serif;">+50</p>
            <p class="text-[10px] uppercase tracking-widest opacity-80 mt-1 relative">credits to you, +25 to them</p>
          </div>
        </section>

        <!-- History -->
        <section class="bg-paper-base border-2 border-ink-black shadow-hard overflow-hidden">
          <div class="px-5 py-3 border-b-2 border-ink-black bg-tertiary-fixed flex items-center justify-between">
            <div>
              <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent">Your referrals</p>
              <p class="font-black text-lg leading-none" style="font-family:'Oswald',sans-serif;">Who joined through you</p>
            </div>
          </div>
          <div id="ref-history" class="divide-y divide-ink-black/10">
            <div class="p-16 text-center text-on-surface-variant text-sm">Loading…</div>
          </div>
        </section>

        <!-- How it works -->
        <section class="bg-paper-base border-2 border-ink-black p-6 shadow-hard">
          <p class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent mb-3">How it works</p>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            ${[
              { num: '01', label: 'Share', desc: 'Send your code or share link to a friend.' },
              { num: '02', label: 'They join', desc: 'Friend pastes the code while signing up.' },
              { num: '03', label: 'Both win', desc: 'You get +50 credits, friend gets +25.' }
            ].map((step) => `
              <div class="border-2 border-ink-black p-4 bg-surface">
                <p class="font-mono text-xs font-black mb-2 inline-block px-2 py-0.5 border-2 border-ink-black bg-ink-black text-paper-base" style="font-family:'Oswald',sans-serif;">${step.num}</p>
                <p class="font-bold uppercase text-base" style="font-family:'Oswald',sans-serif;">${step.label}</p>
                <p class="text-sm text-on-surface-variant mt-1">${step.desc}</p>
              </div>
            `).join('')}
          </div>
        </section>
      </main>
      ${getFooterHTML()}
    </div>
  `;

  // ─── Wire it up ──────────────────────────────
  (async () => {
    try {
      const data = await getMyReferral();
      if (!data) throw new Error('Could not load referral info.');

      const code = data.code || '';
      const url = `${window.location.origin}/?ref=${encodeURIComponent(code)}`;

      document.getElementById('ref-code').textContent = code || '—';
      document.getElementById('ref-link').textContent = url;
      document.getElementById('ref-status').textContent = 'Active';

      document.getElementById('stat-total').textContent = data.stats?.totalReferred || 0;
      document.getElementById('stat-earned').textContent = data.stats?.creditsEarned || 0;

      // Copy buttons
      const copy = (text, label) => {
        navigator.clipboard?.writeText(text).then(() => showToast(`${label} copied!`, 'success'));
      };
      document.getElementById('ref-copy-code')?.addEventListener('click', () => copy(code, 'Code'));
      document.getElementById('ref-copy-link')?.addEventListener('click', () => copy(url, 'Link'));

      // Share buttons
      const shareText = `Join me on SkillSwap+ — learn anything without spending money. Use code ${code} for +25 bonus credits.`;
      document.getElementById('ref-share-wa')?.addEventListener('click', () => {
        window.open(`https://wa.me/?text=${encodeURIComponent(shareText + ' ' + url)}`, '_blank');
      });
      document.getElementById('ref-share-tw')?.addEventListener('click', () => {
        window.open(`https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(url)}`, '_blank');
      });
      document.getElementById('ref-share-li')?.addEventListener('click', () => {
        window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, '_blank');
      });
      document.getElementById('ref-share-mail')?.addEventListener('click', () => {
        window.location.href = `mailto:?subject=${encodeURIComponent('Join me on SkillSwap+')}&body=${encodeURIComponent(shareText + '\n\n' + url)}`;
      });

      // History
      const historyEl = document.getElementById('ref-history');
      const referred = data.referred || [];
      if (!referred.length) {
        historyEl.innerHTML = `
          <div class="p-12 text-center">
            <span class="material-symbols-outlined text-5xl text-ink-black/20 block mb-3">group_off</span>
            <p class="font-bold uppercase text-base" style="font-family:'Oswald',sans-serif;">No one yet</p>
            <p class="text-on-surface-variant text-sm mt-1 max-w-md mx-auto">Share your code with friends. The moment they sign up, +50 credits arrive in your wallet.</p>
          </div>
        `;
      } else {
        historyEl.innerHTML = referred.map((r) => `
          <div class="px-5 py-3 flex items-center gap-3">
            <div class="w-10 h-10 border-2 border-ink-black bg-tertiary-fixed flex items-center justify-center font-black text-sm overflow-hidden shrink-0" style="font-family:'Oswald',sans-serif;">
              ${r.profilePicture
                ? `<img src="${escapeHTML(r.profilePicture)}" class="w-full h-full object-cover" alt="" />`
                : initials(r.name)}
            </div>
            <div class="flex-grow min-w-0">
              <p class="font-bold truncate" style="font-family:'Oswald',sans-serif;">${escapeHTML(r.name)}</p>
              <p class="text-xs text-on-surface-variant truncate">${escapeHTML(r.email)}</p>
            </div>
            <div class="text-right">
              <p class="font-mono text-xs uppercase tracking-widest text-on-surface-variant">${timeAgo(r.createdAt)}</p>
              <p class="font-bold text-xs text-deep-forest mt-0.5">+50 cr</p>
            </div>
          </div>
        `).join('');
      }
    } catch (err) {
      showToast(err.message || 'Could not load referral info', 'error');
      document.getElementById('ref-status').textContent = 'Error';
      document.getElementById('ref-history').innerHTML = `<div class="p-8 text-center text-rust-accent text-sm">${escapeHTML(err.message)}</div>`;
    }
  })();
}
