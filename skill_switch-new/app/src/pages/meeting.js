/* ═══════════════════════════════════════════
   SkillSwap+ — Embedded Jitsi Live Meeting
   Brutalist craft chrome around a teaching-focused
   Jitsi iframe (whiteboard, screen share, tile view,
   audition feedback auto-prompt).
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { getBookingById } from '../services/booking.service.js';
import { getSessionById } from '../services/session.service.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';
import { openFeedbackModal } from '../components/feedback-modal.js';

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function getHashParam(name) {
  const [, query = ''] = (window.location.hash || '').split('?');
  return new URLSearchParams(query).get(name);
}

function formatDate(value) {
  if (!value) return 'Schedule pending';
  return new Date(value).toLocaleDateString(undefined, {
    weekday: 'short', month: 'short', day: 'numeric'
  });
}

function loadJitsiScript(domain) {
  return new Promise((resolve, reject) => {
    if (window.JitsiMeetExternalAPI) return resolve();
    const script = document.createElement('script');
    script.src = `https://${domain}/libs/external_api.min.js`;
    script.async = true;
    script.onload = resolve;
    script.onerror = () => reject(new Error('Failed to load Jitsi API script'));
    document.head.appendChild(script);
  });
}

function renderShell(container, content) {
  container.innerHTML = `
    <div class="bg-surface text-ink-black font-body-md min-h-screen flex flex-col">
      <main class="w-full max-w-[1600px] mx-auto px-margin-mobile md:px-6 py-6 flex flex-col gap-5 flex-grow">
        ${content}
      </main>
      ${getFooterHTML()}
    </div>
  `;
}

function renderError(container, { icon, title, message }) {
  renderShell(container, `
    <section class="bg-paper-base border-2 border-ink-black shadow-hard p-8 min-h-[60vh] flex flex-col items-center justify-center text-center gap-5">
      <span class="material-symbols-outlined text-6xl text-rust-accent">${icon}</span>
      <h1 class="font-display-lg text-headline-lg uppercase" style="font-family:'Oswald',sans-serif;">${escapeHTML(title)}</h1>
      <p class="text-on-surface-variant max-w-xl">${escapeHTML(message)}</p>
      <a href="#/session" class="bg-rust-accent text-paper-base border-2 border-ink-black font-headline-sm uppercase px-6 py-3 shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all inline-flex items-center gap-2" style="text-decoration:none;font-family:'Oswald',sans-serif;">
        <span class="material-symbols-outlined">calendar_month</span>
        Back to Sessions
      </a>
    </section>
  `);
}

export async function renderMeeting(container) {
  const bookingId = getHashParam('booking');
  const sessionId = getHashParam('session');

  renderShell(container, `
    <section class="bg-paper-base border-2 border-ink-black shadow-hard p-8 min-h-[60vh] flex flex-col items-center justify-center text-center gap-4">
      <span class="material-symbols-outlined text-6xl text-rust-accent animate-pulse">videocam</span>
      <h1 class="font-display-lg text-headline-lg uppercase" style="font-family:'Oswald',sans-serif;">Loading meeting room</h1>
      <p class="text-on-surface-variant max-w-xl">Connecting to the live session…</p>
    </section>
  `);

  if (!bookingId && !sessionId) {
    renderError(container, {
      icon: 'event_busy',
      title: 'No meeting selected',
      message: 'Open a session from My Courses, Sessions, or the Marketplace to join its live room.'
    });
    return;
  }

  try {
    // Resolve a unified ctx { meetingUrl, title, mentorName, attendeeCount, isAudition, candidate, sessionDoc }
    let ctx;
    if (bookingId) {
      const booking = await getBookingById(bookingId);
      if (!booking) throw new Error('Booking not found.');
      ctx = {
        meetingUrl: booking.meetingUrl,
        title: booking.session?.title || 'SkillSwap Live Session',
        skillCategory: booking.session?.skillCategory || '',
        mentorName: booking.mentor?.name || 'Mentor',
        date: booking.session?.date,
        startTime: booking.session?.startTime,
        endTime: booking.session?.endTime,
        isAudition: false,
        sessionId: booking.session?._id,
        creditsReserved: booking.creditsReserved || booking.session?.creditsRequired
      };
    } else {
      const sess = await getSessionById(sessionId);
      if (!sess) throw new Error('Session not found.');
      const fallbackUrl = sess.meetingUrl || `https://meet.jit.si/skillswap-${sess._id}`;
      ctx = {
        meetingUrl: fallbackUrl,
        title: sess.title,
        skillCategory: sess.skillCategory,
        mentorName: sess.host?.name || 'Mentor',
        date: sess.date,
        startTime: sess.startTime,
        endTime: sess.endTime,
        isAudition: !!sess.auditionFor,
        candidate: sess.auditionFor,
        sessionId: sess._id,
        creditsReserved: sess.isFree ? 0 : sess.creditsRequired
      };
    }

    if (!ctx.meetingUrl) {
      renderError(container, {
        icon: 'pending_actions',
        title: 'Meeting room not ready',
        message: 'The meeting link is being prepared. Refresh in a moment or try again from Your Sessions.'
      });
      return;
    }

    const user = store.getUserSafe();
    const displayName = user?.name || 'SkillSwap Guest';
    const email = user?.email || '';

    const url = new URL(ctx.meetingUrl);
    const domain = url.host;
    const roomName = url.pathname.replace(/^\/+/, '');

    renderShell(container, `
      <!-- Top bar -->
      <header class="border-b-2 border-ink-black pb-4 flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <div class="flex items-center gap-2 mb-2 flex-wrap">
            <span class="font-mono uppercase text-[10px] tracking-[.3em] text-rust-accent flex items-center gap-2">
              <span class="w-2 h-2 bg-red-500 rounded-full animate-pulse"></span>
              Live Room
            </span>
            ${ctx.isAudition ? `<span class="bg-yellow-300 text-ink-black border-2 border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold tracking-wider">Audition</span>` : ''}
            ${ctx.skillCategory ? `<span class="bg-tertiary-fixed border border-ink-black px-2 py-0.5 text-[10px] uppercase font-bold">${escapeHTML(ctx.skillCategory)}</span>` : ''}
          </div>
          <h1 class="font-display-lg text-headline-md uppercase leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(ctx.title)}</h1>
          <p class="text-on-surface-variant text-sm mt-1">
            <span class="font-bold">${escapeHTML(ctx.mentorName)}</span> · ${formatDate(ctx.date)} · ${escapeHTML(ctx.startTime || '')}–${escapeHTML(ctx.endTime || '')}
          </p>
        </div>
        <div class="flex gap-2">
          <a href="#/session" class="bg-paper-base text-ink-black border-2 border-ink-black px-4 py-2 font-label-md uppercase text-sm hover:bg-surface-container transition-all inline-flex items-center gap-2" style="text-decoration:none;font-family:'Oswald',sans-serif;">
            <span class="material-symbols-outlined text-[16px]">arrow_back</span>
            Exit
          </a>
        </div>
      </header>

      <!-- QUICK-ACTION TOOLBAR — the headline upgrade -->
      <section class="bg-ink-black text-paper-base border-2 border-ink-black p-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2">
        ${[
          { id: 'qa-screen',     icon: 'screen_share',      label: 'Share screen',  desc: 'Show your tab' },
          { id: 'qa-whiteboard', icon: 'draw',              label: 'Whiteboard',    desc: 'Excalidraw' },
          { id: 'qa-tile',       icon: 'grid_view',         label: 'Tile view',     desc: 'See everyone' },
          { id: 'qa-blur',       icon: 'blur_on',           label: 'Blur background', desc: 'Hide your room' },
          { id: 'qa-chat',       icon: 'chat',              label: 'Open chat',     desc: 'Side text panel' }
        ].map((b) => `
          <button id="${b.id}" class="quick-action group border-2 border-paper-base/30 hover:border-rust-accent p-3 transition-all flex items-start gap-2 text-left">
            <span class="material-symbols-outlined text-rust-accent group-hover:scale-110 transition-transform">${b.icon}</span>
            <div>
              <p class="font-bold uppercase text-[11px] tracking-wider" style="font-family:'Oswald',sans-serif;">${b.label}</p>
              <p class="text-[9px] uppercase tracking-widest opacity-50 mt-0.5">${b.desc}</p>
            </div>
          </button>
        `).join('')}
      </section>

      <!-- MAIN GRID: Jitsi + sidebar -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-4">

        <!-- Jitsi iframe container -->
        <section class="lg:col-span-9 bg-ink-black border-2 border-ink-black shadow-hard min-h-[65vh] relative" id="jitsi-meet-container">
          <div class="flex flex-col items-center justify-center h-[65vh] text-center p-6 gap-4 text-paper-base">
            <span class="material-symbols-outlined text-5xl animate-spin text-rust-accent">autorenew</span>
            <p class="font-label-lg uppercase">Connecting to live room…</p>
            <p class="text-xs opacity-50">If it doesn't load in 10s, your browser may be blocking iframes. Use "Open in tab" below.</p>
          </div>
        </section>

        <!-- Sidebar -->
        <aside class="lg:col-span-3 space-y-3 flex flex-col">
          <!-- Live info -->
          <div class="bg-paper-base border-2 border-ink-black p-4 shadow-hard">
            <p class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent mb-2 flex items-center gap-2">
              <span class="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse"></span>
              Now teaching
            </p>
            <p class="font-black text-lg leading-tight" style="font-family:'Oswald',sans-serif;">${escapeHTML(ctx.mentorName)}</p>
            ${ctx.isAudition ? `<p class="text-xs text-on-surface-variant mt-1 italic">Auditioning to become a verified mentor</p>` : ''}
          </div>

          <!-- Pro tips -->
          <div class="bg-paper-base border-2 border-ink-black p-4 shadow-hard">
            <p class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent mb-2">Quick tips</p>
            <ul class="space-y-2 text-xs text-on-surface-variant">
              <li class="flex gap-2"><span class="font-mono font-bold text-ink-black">⌘D</span> Mute/unmute audio</li>
              <li class="flex gap-2"><span class="font-mono font-bold text-ink-black">⌘E</span> Toggle camera</li>
              <li class="flex gap-2"><span class="font-mono font-bold text-ink-black">⌘S</span> Share screen</li>
              <li class="flex gap-2"><span class="font-mono font-bold text-ink-black">R</span> Raise hand</li>
              <li class="flex gap-2"><span class="font-mono font-bold text-ink-black">W</span> Whiteboard</li>
            </ul>
          </div>

          <!-- Audience -->
          <div class="bg-paper-base border-2 border-ink-black p-4 shadow-hard">
            <p class="font-mono uppercase text-[10px] tracking-[.25em] text-rust-accent mb-2">In the room</p>
            <p id="audience-count" class="font-black text-2xl leading-none" style="font-family:'Oswald',sans-serif;">—</p>
            <p class="text-[10px] uppercase tracking-widest text-on-surface-variant mt-1">attendees</p>
          </div>

          <!-- Fallback -->
          <a href="${escapeHTML(ctx.meetingUrl)}" target="_blank" rel="noopener" class="bg-paper-base text-ink-black border-2 border-ink-black px-4 py-3 font-label-md uppercase text-sm text-center hover:bg-surface-container transition-all inline-flex items-center justify-center gap-2 mt-auto" style="text-decoration:none;font-family:'Oswald',sans-serif;">
            <span class="material-symbols-outlined text-[16px]">open_in_new</span>
            Open in tab
          </a>
        </aside>

      </div>
    `);

    // ── Initialise Jitsi ──
    let jitsiApi = null;
    try {
      await loadJitsiScript(domain);
      const jitsiContainer = document.getElementById('jitsi-meet-container');
      if (!jitsiContainer) return;
      jitsiContainer.innerHTML = '';

      jitsiApi = new window.JitsiMeetExternalAPI(domain, {
        roomName,
        width: '100%',
        height: '100%',
        parentNode: jitsiContainer,
        userInfo: { displayName, email },
        configOverwrite: {
          prejoinPageEnabled: false,
          prejoinConfig: { enabled: false },
          startWithAudioMuted: true,
          startWithVideoMuted: false,
          disableModeratorIndicator: false,
          enableNoisyMicDetection: true,
          subject: ctx.title,
          requireDisplayName: false,
          enableInsecureRoomNameWarning: false,
          // Default to tile view (everyone equally visible)
          startTileView: true,
          // Toolbar — only show teaching essentials
          toolbarButtons: [
            'microphone', 'camera', 'desktop', 'whiteboard', 'chat',
            'raisehand', 'tileview', 'select-background', 'fullscreen',
            'settings', 'hangup'
          ]
        },
        interfaceConfigOverwrite: {
          MOBILE_APP_PROMO: false,
          SHOW_JITSI_WATERMARK: false,
          SHOW_WATERMARK_FOR_GUESTS: false,
          SHOW_BRAND_WATERMARK: false,
          DEFAULT_BACKGROUND: '#0f0d0a',
          DISABLE_PRESENCE_STATUS: true,
          DISABLE_FOCUS_INDICATOR: false,
          HIDE_INVITE_MORE_HEADER: true,
          TOOLBAR_ALWAYS_VISIBLE: true,
          DISABLE_VIDEO_BACKGROUND: false,
          INITIAL_TOOLBAR_TIMEOUT: 20000,
          TOOLBAR_TIMEOUT: 4000
        }
      });

      // Set subject after join (some Jitsi builds ignore the config option).
      jitsiApi.addListener('videoConferenceJoined', () => {
        try { jitsiApi.executeCommand('subject', ctx.title); } catch {}
      });

      // Track participants for the sidebar counter.
      const updateCount = () => {
        try {
          const count = jitsiApi.getNumberOfParticipants?.() || 1;
          const el = document.getElementById('audience-count');
          if (el) el.textContent = count;
        } catch {}
      };
      jitsiApi.addListener('participantJoined', updateCount);
      jitsiApi.addListener('participantLeft', updateCount);
      jitsiApi.addListener('videoConferenceJoined', updateCount);

      // Wire up quick-action toolbar buttons to Jitsi commands.
      const exec = (cmd, ...args) => { try { jitsiApi.executeCommand(cmd, ...args); } catch {} };
      document.getElementById('qa-screen')?.addEventListener('click',     () => exec('toggleShareScreen'));
      document.getElementById('qa-whiteboard')?.addEventListener('click', () => exec('toggleWhiteboard'));
      document.getElementById('qa-tile')?.addEventListener('click',       () => exec('toggleTileView'));
      document.getElementById('qa-chat')?.addEventListener('click',       () => exec('toggleChat'));
      document.getElementById('qa-blur')?.addEventListener('click',       () => {
        try {
          jitsiApi.executeCommand('setVideoQuality', 720);
          jitsiApi.executeCommand('toggleVirtualBackgroundDialog');
        } catch {}
      });

      // AUDITION FEEDBACK HOOK
      // When a learner leaves an audition, auto-open the rating modal.
      const isLearner = user?.role === 'user' && ctx.candidate && String(ctx.candidate._id || ctx.candidate) !== String(user._id);
      jitsiApi.addListener('readyToClose', () => {
        if (ctx.isAudition && isLearner) {
          try {
            openFeedbackModal({
              sessionId: ctx.sessionId,
              sessionTitle: ctx.title,
              candidate: ctx.candidate,
              onSubmit: () => { window.location.hash = '/dashboard'; }
            });
          } catch {
            window.location.hash = '/dashboard';
          }
        } else {
          window.location.hash = '/session';
        }
      });

    } catch (err) {
      console.error('Jitsi load error:', err);
      const jitsiContainer = document.getElementById('jitsi-meet-container');
      if (jitsiContainer) {
        jitsiContainer.innerHTML = `
          <div class="flex flex-col items-center justify-center h-full text-center p-6 gap-4 text-paper-base">
            <span class="material-symbols-outlined text-5xl text-rust-accent">warning</span>
            <p class="font-label-lg uppercase">Embedded room unavailable</p>
            <p class="text-on-surface-variant max-w-md text-sm">Some browsers / corporate networks block embedded iframes. Use "Open in tab" on the right to join the meeting directly.</p>
          </div>
        `;
      }
    }

    // Cleanup on navigation away.
    return () => {
      try { jitsiApi?.dispose?.(); } catch {}
    };

  } catch (err) {
    showToast(err.message || 'Unable to load meeting', 'error');
    renderError(container, {
      icon: 'error',
      title: 'Meeting could not load',
      message: err.message || 'Please try again from Your Sessions.'
    });
  }
}
