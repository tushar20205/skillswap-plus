import { register, login, googleLogin, isAuthenticated } from '../services/auth.service.js';
import { getProfile } from '../services/user.service.js';
import { store } from '../state.js';
import { showToast } from '../components/toast.js';

function redirectByRole(user) {
  const role = user?.role;
  if (role === 'admin') window.location.hash = '/admin';
  else if (role === 'mentor') window.location.hash = '/teaching';
  else window.location.hash = '/dashboard'; // user + mentor_candidate
}

export function renderLanding(container) {
  if (isAuthenticated()) {
    const stored = store.getUserSafe();
    redirectByRole(stored);
    return;
  }

  // Load Font Awesome dynamically
  const fontAwesomeUrl = 'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.1/css/all.min.css';
  let faLink = document.querySelector(`link[href="${fontAwesomeUrl}"]`);
  if (!faLink) {
    faLink = document.createElement('link');
    faLink.rel = 'stylesheet';
    faLink.href = fontAwesomeUrl;
    document.head.appendChild(faLink);
  }

  // Set dark body background specifically for the landing page
  document.body.style.background = '#0a0907';

  container.innerHTML = `
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,400;12..96,500;12..96,700;12..96,800&family=JetBrains+Mono:ital,wght@0,400;0,500;0,700&family=Instrument+Serif:ital@0;1&display=swap');

      .landing-page {
        --bg: #0a0907;
        --bg-2: #0f0d0a;
        --surface-1: #141210;
        --surface-2: #1c1814;
        --surface-3: #261f17;
        --border: #2a2520;
        --border-bright: #3d362d;
        --ink: #ebe4d4;
        --ink-soft: #c9c0ad;
        --ink-dim: #8a8275;
        --ink-deep: #4a463f;
        --paper: #f1e5cc;
        --rust: #ff5a1f;
        --rust-deep: #d04412;
        --ember: #ffa05b;
        --phosphor: #7df0a5;
        --signal: #ffd166;

        --font-display: "Bricolage Grotesque", ui-sans-serif, system-ui;
        --font-mono: "JetBrains Mono", ui-monospace, monospace;
        --font-serif: "Instrument Serif", Georgia, serif;
        --font-body: "Bricolage Grotesque", ui-sans-serif, system-ui;

        --maxw: 95%;
        --pad: clamp(20px, 4vw, 56px);

        background: var(--bg);
        color: var(--ink);
        font-family: var(--font-body);
        -webkit-font-smoothing: antialiased;
        overflow-x: clip;
        line-height: 1.5;
        font-size: 15.5px;
        position: relative;
        min-height: 100vh;
      }

      .landing-page * { box-sizing: border-box; margin: 0; padding: 0; }
      .landing-page ::selection { background: var(--rust); color: #fff; }
      .landing-page a { color: inherit; text-decoration: none; }
      .landing-page button { font-family: inherit; cursor: pointer; border: none; background: none; color: inherit; }
      .landing-page input { font-family: inherit; outline: none; }
      .landing-page img { display: block; max-width: 100%; }

      .landing-page::before {
        content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 1;
        background:
          radial-gradient(900px 600px at 85% -5%, rgba(255,90,31,.08), transparent 60%),
          radial-gradient(700px 500px at -5% 90%, rgba(255,160,91,.05), transparent 60%);
      }
      .landing-page::after {
        content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 2; opacity: .3; mix-blend-mode: overlay;
        background-image: url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>");
      }

      .landing-page .wrap, .landing-page .landing-wrap { width: 100%; max-width: var(--maxw); margin: 0 auto; padding: 0 var(--pad); position: relative; z-index: 5; }

      /* ======== TYPE ======== */
      .landing-page h1, .landing-page h2, .landing-page h3, .landing-page h4 { font-family: var(--font-display); font-weight: 800; letter-spacing: -.02em; line-height: 1.08; color: var(--ink); }
      .landing-page h1 { font-size: clamp(40px, 5.2vw, 64px); letter-spacing: -.03em; line-height: 1.04; }
      .landing-page h2 { font-size: clamp(28px, 3.4vw, 44px); letter-spacing: -.025em; }
      .landing-page h3 { font-size: clamp(18px, 1.3vw, 21px); }
      .landing-page .serif { font-family: var(--font-serif); font-style: italic; font-weight: 400; letter-spacing: 0; }
      .landing-page .mono { font-family: var(--font-mono); }
      .landing-page .lead { font-size: clamp(15px, 1.1vw, 17.5px); color: var(--ink-soft); max-width: 60ch; line-height: 1.55; }

      /* ======== BUTTONS ======== */
      .landing-page .btn {
        display: inline-flex; align-items: center; justify-content: center; gap: 9px;
        padding: 13px 22px; font-family: var(--font-mono);
        font-size: 12px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600;
        transition: transform .2s ease, background .2s ease, color .2s ease, box-shadow .2s ease;
        white-space: nowrap;
      }
      .landing-page .btn-primary { background: var(--rust); color: #fff; box-shadow: 4px 4px 0 #000, inset 0 1px 0 rgba(255,255,255,.18); }
      .landing-page .btn-primary:hover { background: #ff6a32; transform: translate(-2px,-2px); box-shadow: 6px 6px 0 #000; }
      .landing-page .btn-primary:active { transform: translate(2px,2px); box-shadow: 2px 2px 0 #000; }
      .landing-page .btn-ghost { color: var(--ink); border: 1px solid var(--border-bright); background: transparent; }
      .landing-page .btn-ghost:hover { border-color: var(--ember); color: var(--ember); }
      .landing-page .btn-paper { background: var(--paper); color: #0a0907; box-shadow: 4px 4px 0 #000; }
      .landing-page .btn-paper:hover { transform: translate(-2px,-2px); box-shadow: 6px 6px 0 #000; }
      .landing-page .btn-sm { padding: 9px 14px; font-size: 11px; letter-spacing: .12em; }
      .landing-page .btn .arrow { display: inline-block; transition: transform .2s; }
      .landing-page .btn:hover .arrow { transform: translateX(3px); }

      /* ======== NAV ======== */
      .landing-page .nav {
        position: fixed; top: 0; left: 0; right: 0; z-index: 80;
        transition: background .3s, border-color .3s;
        border-bottom: 1px solid transparent;
      }
      .landing-page .nav.scrolled { background: rgba(10,9,7,.85); backdrop-filter: blur(14px) saturate(140%); border-color: var(--border); }
      .landing-page .nav-inner {
        display: flex; align-items: center; justify-content: space-between;
        padding: 34px 0;
        width: 100%;
        transition: padding 0.3s ease;
      }
      .landing-page .nav.scrolled .nav-inner {
        padding: 17px 0;
      }
      .landing-page .brand {
        display: inline-flex;
        align-items: center;
        color: var(--paper);
        font-family: var(--font-display);
        font-weight: 900;
        font-size: 29px;
        letter-spacing: -0.025em;
        text-transform: uppercase;
        transition: color 0.2s ease;
        background: transparent;
        border: none;
        box-shadow: none;
        -webkit-font-smoothing: antialiased;
        -moz-osx-font-smoothing: grayscale;
        line-height: 1;
      }
      .landing-page .brand:hover {
        color: #fff;
      }
      .landing-page .nav-links { display: flex; align-items: center; gap: 32px; font-family: var(--font-mono); font-size: 12.5px; letter-spacing: .12em; text-transform: uppercase; color: var(--ink-soft); }
      .landing-page .nav-links a { position: relative; padding: 6px 2px; transition: color .2s; }
      .landing-page .nav-links a::after { content: ""; position: absolute; left: 0; right: 100%; bottom: 0; height: 1px; background: var(--rust); transition: right .3s; }
      .landing-page .nav-links a:hover { color: var(--ink); }
      .landing-page .nav-links a:hover::after { right: 0; }
      .landing-page .nav-actions { display: flex; align-items: center; gap: 11px; }
      .landing-page .nav .btn-sm { padding: 10px 16px; font-size: 11.5px; }
      @media (max-width: 980px) { .landing-page .nav-links { display: none; } }

      /* ======== HERO ======== */
      .landing-page .hero { position: relative; padding: 150px 0 70px; overflow: hidden; }
      .landing-page .hero-grid {
        position: absolute; inset: 0; pointer-events: none; opacity: .4;
        background-image:
          linear-gradient(var(--border) 1px, transparent 1px),
          linear-gradient(90deg, var(--border) 1px, transparent 1px);
        background-size: 64px 64px;
        mask-image: radial-gradient(ellipse at 30% 40%, black 30%, transparent 75%);
        -webkit-mask-image: radial-gradient(ellipse at 30% 40%, black 30%, transparent 75%);
      }
      .landing-page .hero-inner { position: relative; z-index: 3; display: grid; grid-template-columns: 1.1fr 1fr; gap: 64px; align-items: center; }
      @media (max-width: 1080px) { .landing-page .hero-inner { grid-template-columns: 1fr; gap: 48px; } }

      .landing-page .hero-eyebrow {
        display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 11px;
        letter-spacing: .18em; text-transform: uppercase; color: var(--ink-dim);
        padding: 6px 12px; border: 1px solid var(--border-bright); background: rgba(20,18,16,.5);
      }
      .landing-page .hero-eyebrow .pulse { width: 7px; height: 7px; border-radius: 50%; background: var(--phosphor); box-shadow: 0 0 10px var(--phosphor); animation: pulse 1.6s infinite; }
      @keyframes pulse { 0%,100% { opacity: 1; transform: scale(1); } 50% { opacity: .5; transform: scale(.85); } }

      .landing-page .hero h1 { margin-top: 22px; }
      .landing-page .hero h1 .accent {
        background: linear-gradient(180deg, var(--ember), var(--rust));
        -webkit-background-clip: text; background-clip: text; color: transparent;
      }

      .landing-page .hero-sub { margin-top: 22px; max-width: 52ch; font-size: 17px; line-height: 1.55; color: var(--ink-soft); }
      .landing-page .hero-sub b { color: var(--ember); font-weight: 500; }

      .landing-page .hero-cta { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 30px; }

      .landing-page .hero-skills {
        display: flex; flex-wrap: wrap; gap: 8px; margin-top: 34px;
      }
      .landing-page .hero-skill {
        font-family: var(--font-mono); font-size: 11.5px; letter-spacing: .04em; padding: 6px 11px;
        border: 1px solid var(--border-bright); color: var(--ink-soft); background: rgba(20,18,16,.5);
        display: inline-flex; align-items: center; gap: 8px;
      }
      .landing-page .hero-skill .dot { width: 5px; height: 5px; border-radius: 50%; background: var(--rust); }
      .landing-page .hero-skill .cr { color: var(--ember); font-weight: 600; }

      /* hero mini-marketplace */
      .landing-page .hero-market {
        display: flex; flex-direction: column; gap: 14px; position: relative;
      }
      .landing-page .hero-market .head {
        display: flex; justify-content: space-between; align-items: center; font-family: var(--font-mono); font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 2px;
      }
      .landing-page .hero-market .head .live { color: var(--phosphor); display: flex; align-items: center; gap: 6px; }
      .landing-page .hero-market .head .live::before { content: "●"; animation: pulse 1.8s infinite; }

      .landing-page .mini-card {
        display: grid; grid-template-columns: 56px 1fr auto; gap: 14px; align-items: center;
        background: var(--surface-1); border: 1px solid var(--border); padding: 14px 16px;
        transition: border-color .25s, transform .25s;
      }
      .landing-page .mini-card:hover { border-color: var(--ember); transform: translateY(-2px); }
      .landing-page .mini-card .ic {
        width: 56px; height: 56px; background: var(--surface-2); display: grid; place-items: center;
        color: var(--ember); font-size: 22px; border: 1px solid var(--border-bright);
      }
      .landing-page .mini-card .info .title { font-family: var(--font-display); font-weight: 700; font-size: 15px; line-height: 1.2; }
      .landing-page .mini-card .info .meta { font-family: var(--font-mono); font-size: 10.5px; color: var(--ink-dim); letter-spacing: .04em; margin-top: 4px; display: flex; gap: 10px; align-items: center; }
      .landing-page .mini-card .info .meta .star { color: var(--signal); }
      .landing-page .mini-card .price { text-align: right; }
      .landing-page .mini-card .price .v { font-family: var(--font-display); font-size: 22px; font-weight: 800; color: var(--ember); letter-spacing: -.02em; }
      .landing-page .mini-card .price .u { font-family: var(--font-mono); font-size: 9.5px; color: var(--ink-dim); letter-spacing: .16em; }

      .landing-page .hero-market .foot {
        font-family: var(--font-mono); font-size: 11px; color: var(--ink-dim); letter-spacing: .06em;
        padding-top: 8px; display: flex; justify-content: space-between; align-items: center;
      }
      .landing-page .hero-market .foot a { color: var(--ember); }

      /* ======== TRUST STRIP ======== */
      .landing-page .trust {
        border-top: 1px solid var(--border); border-bottom: 1px solid var(--border);
        background: var(--bg-2);
      }
      .landing-page .trust-grid {
        display: grid; grid-template-columns: repeat(4, 1fr); gap: 0;
        padding: 30px 0;
      }
      @media (max-width: 880px) { .landing-page .trust-grid { grid-template-columns: 1fr 1fr; gap: 20px 0; } }
      .landing-page .trust-item {
        display: flex; flex-direction: column; gap: 6px; padding: 0 var(--pad);
        border-right: 1px solid var(--border);
      }
      .landing-page .trust-item:last-child { border-right: none; }
      @media (max-width: 880px) { .landing-page .trust-item:nth-child(2n) { border-right: none; } }
      .landing-page .trust-num { font-family: var(--font-display); font-size: clamp(26px, 2.6vw, 36px); font-weight: 800; color: var(--ink); letter-spacing: -.02em; }
      .landing-page .trust-num .u { color: var(--ember); }
      .landing-page .trust-lbl { font-family: var(--font-mono); font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-dim); }

      /* ======== SECTIONS ======== */
      .landing-page .section { padding: clamp(60px, 8vw, 110px) 0; position: relative; z-index: 5; }
      .landing-page .section-h { display: flex; justify-content: space-between; align-items: flex-end; gap: 30px; margin-bottom: 44px; flex-wrap: wrap; }
      .landing-page .section-h h2 .serif { color: var(--ember); }
      .landing-page .section-h .sub { color: var(--ink-soft); font-size: 15px; max-width: 42ch; }
      .landing-page .section-h .right { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; }
      .landing-page .kicker { font-family: var(--font-mono); font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: var(--rust); display: inline-block; margin-bottom: 14px; }
      .landing-page .kicker::before { content: "●"; margin-right: 8px; font-size: 8px; }

      /* ======== CATEGORIES ======== */
      .landing-page .cats-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
      @media (max-width: 980px) { .landing-page .cats-grid { grid-template-columns: repeat(2, 1fr); } }
      @media (max-width: 520px) { .landing-page .cats-grid { grid-template-columns: 1fr; } }
      .landing-page .cat-card {
        position: relative; padding: 22px; background: var(--surface-1); border: 1px solid var(--border);
        display: flex; flex-direction: column; gap: 14px; min-height: 200px;
        transition: transform .3s ease, border-color .3s ease, background .3s ease;
      }
      .landing-page .cat-card:hover { transform: translateY(-4px); border-color: var(--ember); background: var(--surface-2); }
      .landing-page .cat-card .ic {
        width: 48px; height: 48px; display: grid; place-items: center; font-size: 20px;
        background: var(--surface-2); color: var(--ember); border: 1px solid var(--border-bright);
        transition: background .3s, color .3s;
      }
      .landing-page .cat-card:hover .ic { background: var(--rust); color: #fff; }
      .landing-page .cat-card h3 { font-size: 19px; }
      .landing-page .cat-card .pop { font-family: var(--font-mono); font-size: 11px; color: var(--ink-dim); letter-spacing: .04em; line-height: 1.6; }
      .landing-page .cat-card .pop b { color: var(--ink-soft); font-weight: 400; }
      .landing-page .cat-card .foot {
        display: flex; justify-content: space-between; align-items: center; margin-top: auto; padding-top: 14px;
        border-top: 1px dashed var(--border-bright);
        font-family: var(--font-mono); font-size: 11px; letter-spacing: .06em;
      }
      .landing-page .cat-card .foot .ct { color: var(--ink-soft); }
      .landing-page .cat-card .foot .rt { color: var(--ember); }

      /* ======== MARKETPLACE ======== */
      .landing-page .market { background: var(--bg-2); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
      .landing-page .market-bar {
        display: flex; gap: 12px; align-items: center; padding: 12px; margin-bottom: 26px;
        background: var(--surface-1); border: 1px solid var(--border-bright); flex-wrap: wrap;
      }
      .landing-page .market-search {
        flex: 1; display: flex; align-items: center; gap: 10px; min-width: 220px;
        background: var(--bg); border: 1px solid var(--border); padding: 9px 12px;
        font-family: var(--font-mono); font-size: 13px;
      }
      .landing-page .market-search i { color: var(--ember); font-size: 13px; }
      .landing-page .market-search input { flex: 1; background: transparent; border: none; color: var(--ink); font-size: 13px; }
      .landing-page .market-search input::placeholder { color: var(--ink-dim); }
      .landing-page .filters { display: flex; gap: 6px; flex-wrap: wrap; }
      .landing-page .filter {
        font-family: var(--font-mono); font-size: 11px; letter-spacing: .1em; text-transform: uppercase;
        padding: 8px 12px; border: 1px solid var(--border-bright); color: var(--ink-soft);
        transition: all .2s;
      }
      .landing-page .filter:hover { color: var(--ember); border-color: var(--ember); }
      .landing-page .filter.active { background: var(--rust); color: #fff; border-color: var(--rust); box-shadow: 2px 2px 0 #000; }
      .landing-page .sort {
        font-family: var(--font-mono); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; color: var(--ink-soft);
        display: flex; align-items: center; gap: 8px; padding: 8px 12px; border: 1px solid var(--border-bright); cursor: pointer;
      }
      .landing-page .sort i { color: var(--ember); }

      .landing-page .market-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
      @media (max-width: 980px) { .landing-page .market-grid { grid-template-columns: 1fr 1fr; } }
      @media (max-width: 600px) { .landing-page .market-grid { grid-template-columns: 1fr; } }
      .landing-page .session {
        position: relative; background: var(--surface-1); border: 1px solid var(--border);
        display: flex; flex-direction: column;
        transition: transform .3s, border-color .3s;
        animation: fadein .4s both;
      }
      .landing-page .session:hover { transform: translateY(-4px); border-color: var(--ember); }
      @keyframes fadein { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
      .landing-page .session .cover {
        aspect-ratio: 16 / 10; width: 100%; position: relative; overflow: hidden; background: var(--surface-2);
        border-bottom: 1px solid var(--border);
      }
      .landing-page .session .cover img { width: 100%; height: 100%; object-fit: cover; opacity: .92; filter: saturate(.78) brightness(.72) contrast(1.06); transition: opacity .3s, transform .6s ease, filter .4s; }
      .landing-page .session:hover .cover img { opacity: 1; transform: scale(1.04); filter: saturate(.95) brightness(.84) contrast(1.06); }
      .landing-page .session .cover::after {
        content: ""; position: absolute; inset: 0;
        background:
          linear-gradient(180deg, rgba(10,9,7,0) 30%, rgba(10,9,7,.55) 75%, var(--surface-1) 100%),
          linear-gradient(135deg, rgba(255,90,31,.10), rgba(10,9,7,0) 60%);
        pointer-events: none;
      }
      .landing-page .session .cat-chip {
        position: absolute; top: 12px; left: 12px;
        font-family: var(--font-mono); font-size: 10px; padding: 4px 8px; letter-spacing: .18em; text-transform: uppercase;
        background: rgba(10,9,7,.75); border: 1px solid var(--border-bright); color: var(--ember); backdrop-filter: blur(8px);
        z-index: 2;
      }
      .landing-page .session .avail {
        position: absolute; top: 12px; right: 12px; z-index: 2;
        font-family: var(--font-mono); font-size: 10px; padding: 4px 8px; letter-spacing: .18em; text-transform: uppercase;
        background: rgba(10,9,7,.75); backdrop-filter: blur(8px); border: 1px solid currentColor;
      }
      .landing-page .avail.live { color: var(--phosphor); }
      .landing-page .avail.open { color: var(--ember); }
      .landing-page .avail.next { color: var(--ink-soft); }
      .landing-page .session .body { padding: 18px; display: flex; flex-direction: column; gap: 10px; flex: 1; }
      .landing-page .session h3 { font-size: 18px; line-height: 1.25; }
      .landing-page .session .desc { font-size: 13.5px; color: var(--ink-soft); line-height: 1.5; flex: 1; }
      .landing-page .session .stats { display: flex; align-items: center; gap: 14px; font-family: var(--font-mono); font-size: 11px; color: var(--ink-dim); letter-spacing: .04em; }
      .landing-page .session .stats .star { color: var(--signal); }
      .landing-page .session .stats .star b { color: var(--ink); font-weight: 600; }
      .landing-page .session .stats .sep { width: 3px; height: 3px; border-radius: 50%; background: var(--border-bright); }
      .landing-page .session .foot {
        display: flex; align-items: center; justify-content: space-between; padding: 14px 18px;
        border-top: 1px dashed var(--border-bright);
      }
      .landing-page .session .host { display: flex; align-items: center; gap: 9px; min-width: 0; flex: 1; }
      .landing-page .session .host img { width: 30px; height: 30px; border-radius: 50%; object-fit: cover; }
      .landing-page .session .host .who { font-size: 12.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .landing-page .session .host .loc { font-family: var(--font-mono); font-size: 9.5px; color: var(--ink-dim); letter-spacing: .06em; white-space: nowrap; }
      .landing-page .session .price { text-align: right; flex-shrink: 0; margin-left: 12px; }
      .landing-page .session .price .v { font-family: var(--font-display); font-size: 21px; font-weight: 800; color: var(--ember); letter-spacing: -.02em; }
      .landing-page .session .price .u { font-family: var(--font-mono); font-size: 9.5px; color: var(--ink-dim); letter-spacing: .16em; display: block; margin-top: -2px; }

      .landing-page .market-foot {
        display: flex; justify-content: space-between; align-items: center; margin-top: 30px;
        padding: 14px 18px; border: 1px dashed var(--border-bright);
        font-family: var(--font-mono); font-size: 12px; color: var(--ink-soft); flex-wrap: wrap; gap: 10px;
      }
      .landing-page .market-foot a { color: var(--ember); font-weight: 600; }
      .landing-page .market-foot a::after { content: " →"; }

      /* ======== HOW IT WORKS ======== */
      .landing-page .how { border-bottom: 1px solid var(--border); }
      .landing-page #cats { border-bottom: 1px solid var(--border); }
      .landing-page .how-grid { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 20px; }
      @media (max-width: 880px) { .landing-page .how-grid { grid-template-columns: 1fr; } }
      .landing-page .how-card {
        position: relative; padding: 28px; background: var(--surface-1); border: 1px solid var(--border);
        display: flex; flex-direction: column; gap: 14px;
        transition: transform .3s, border-color .3s;
      }
      .landing-page .how-card:hover { transform: translateY(-4px); border-color: var(--ember); }
      .landing-page .how-card .num { font-family: var(--font-mono); font-size: 11px; letter-spacing: .22em; color: var(--ink-dim); }
      .landing-page .how-card .ic {
        width: 54px; height: 54px; background: var(--surface-2); display: grid; place-items: center;
        color: var(--ember); font-size: 22px; border: 1px solid var(--border-bright);
      }
      .landing-page .how-card h3 { font-size: 22px; }
      .landing-page .how-card p { color: var(--ink-soft); font-size: 14.5px; line-height: 1.55; }
      .landing-page .how-card .badge {
        display: inline-flex; align-items: center; gap: 6px; font-family: var(--font-mono); font-size: 11px;
        padding: 5px 10px; border: 1px solid currentColor; margin-top: 6px; width: fit-content;
      }
      .landing-page .how-card .badge.teach { color: var(--phosphor); }
      .landing-page .how-card .badge.earn { color: var(--ember); }
      .landing-page .how-card .badge.learn { color: var(--rust); }

      /* ======== FIRST SWAP WIDGET ======== */
      .landing-page .swap { background: linear-gradient(180deg, var(--bg-2) 0%, var(--bg) 100%); border-top: 1px solid var(--border); }
      .landing-page .swap-card {
        background: var(--surface-1); border: 1px solid var(--border-bright);
        padding: clamp(28px, 4vw, 48px);
        box-shadow: 10px 10px 0 #000;
        position: relative;
      }
      .landing-page .swap-card::before {
        content: ""; position: absolute; top: -1px; left: -1px; right: -1px; height: 3px;
        background: linear-gradient(90deg, var(--rust), var(--ember), var(--phosphor));
      }
      .landing-page .swap-head { display: flex; justify-content: space-between; align-items: flex-end; gap: 24px; margin-bottom: 24px; flex-wrap: wrap; }
      .landing-page .swap-head h2 { font-size: clamp(26px, 3vw, 38px); }
      .landing-page .swap-head .sub { color: var(--ink-soft); font-size: 15px; max-width: 42ch; }

      .landing-page .swap-input-row {
        display: flex; align-items: stretch; gap: 0; margin-bottom: 14px;
        border: 2px solid var(--border-bright); background: var(--bg);
        transition: border-color .25s;
      }
      .landing-page .swap-input-row:focus-within { border-color: var(--ember); }
      .landing-page .swap-input-row .pfx {
        display: flex; align-items: center; padding: 0 16px; font-family: var(--font-mono); font-size: 12.5px;
        color: var(--rust); letter-spacing: .1em; border-right: 1px solid var(--border);
      }
      .landing-page .swap-input {
        flex: 1; background: transparent; border: none; padding: 15px 14px; font-size: 17px;
        font-family: var(--font-display); font-weight: 500; color: var(--ink);
      }
      .landing-page .swap-input::placeholder { color: var(--ink-deep); }
      .landing-page .swap-suggest { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 28px; }
      .landing-page .swap-chip {
        font-family: var(--font-mono); font-size: 11px; letter-spacing: .1em; text-transform: uppercase;
        padding: 7px 12px; border: 1px solid var(--border-bright); color: var(--ink-soft);
        transition: all .2s;
      }
      .landing-page .swap-chip:hover { border-color: var(--ember); color: var(--ember); }
      .landing-page .swap-chip.active { background: var(--surface-3); color: var(--ember); border-color: var(--ember); }

      .landing-page .swap-result { display: grid; grid-template-columns: 1.4fr 1fr; gap: 24px; }
      @media (max-width: 880px) { .landing-page .swap-result { grid-template-columns: 1fr; } }
      .landing-page .swap-matches { display: flex; flex-direction: column; gap: 10px; }
      .landing-page .swap-matches .hd { font-family: var(--font-mono); font-size: 11px; letter-spacing: .16em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 4px; display: flex; align-items: center; gap: 8px; }
      .landing-page .swap-matches .hd::before { content: "◆"; color: var(--rust); }
      .landing-page .swap-match {
        display: flex; align-items: center; gap: 14px; padding: 13px 16px;
        background: var(--bg); border: 1px solid var(--border);
        transition: border-color .2s;
        animation: fadein .4s both;
      }
      .landing-page .swap-match:hover { border-color: var(--ember); }
      .landing-page .swap-match img { width: 40px; height: 40px; border-radius: 50%; object-fit: cover; }
      .landing-page .swap-match .info { flex: 1; min-width: 0; }
      .landing-page .swap-match .who { font-family: var(--font-display); font-weight: 600; font-size: 14.5px; }
      .landing-page .swap-match .want { font-family: var(--font-mono); font-size: 11px; color: var(--ink-dim); letter-spacing: .04em; margin-top: 2px; }
      .landing-page .swap-match .want b { color: var(--ember); font-weight: 500; }
      .landing-page .swap-match .cr { font-family: var(--font-display); font-weight: 800; color: var(--phosphor); font-size: 17px; letter-spacing: -.02em; }
      .landing-page .swap-match .cr .u { font-size: 10px; color: var(--ink-dim); font-family: var(--font-mono); font-weight: 400; margin-left: 3px; letter-spacing: .1em; }

      .landing-page .swap-projection {
        background: var(--bg); border: 1px solid var(--rust); padding: 22px;
        box-shadow: 4px 4px 0 #000; position: relative;
      }
      .landing-page .swap-projection .lbl { font-family: var(--font-mono); font-size: 10px; letter-spacing: .22em; text-transform: uppercase; color: var(--ink-dim); }
      .landing-page .swap-projection .v { font-family: var(--font-display); font-size: clamp(40px, 4vw, 52px); font-weight: 800; color: var(--ember); letter-spacing: -.03em; line-height: 1; margin-top: 10px; }
      .landing-page .swap-projection .v small { font-size: .3em; color: var(--ink-dim); font-family: var(--font-mono); font-weight: 400; margin-left: 8px; letter-spacing: .1em; }
      .landing-page .swap-projection .desc { margin-top: 10px; font-size: 13px; color: var(--ink-soft); line-height: 1.5; }
      .landing-page .swap-projection .desc b { color: var(--ember); }
      .landing-page .swap-projection .unlock {
        margin-top: 14px; padding-top: 14px; border-top: 1px dashed var(--border-bright);
      }
      .landing-page .swap-projection .unlock .ut { font-family: var(--font-mono); font-size: 10px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink-dim); margin-bottom: 8px; }
      .landing-page .swap-projection .unlock .row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 12.5px; font-family: var(--font-mono); }
      .landing-page .swap-projection .unlock .row span:first-child { color: var(--ink-soft); }
      .landing-page .swap-projection .unlock .row span:last-child { color: var(--ember); font-weight: 600; }
      .landing-page .swap-projection .next {
        display: block; margin-top: 16px; padding: 11px 14px; background: var(--rust); color: #fff;
        font-family: var(--font-mono); font-size: 11.5px; letter-spacing: .14em; text-transform: uppercase; text-align: center;
        font-weight: 600; box-shadow: 3px 3px 0 #000;
        transition: transform .2s, box-shadow .2s;
      }
      .landing-page .swap-projection .next:hover { transform: translate(-2px,-2px); box-shadow: 5px 5px 0 #000; }

      /* ======== FEATURED TEACHERS ======== */
      .landing-page .teachers-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 20px; }
      @media (max-width: 1080px) { .landing-page .teachers-grid { grid-template-columns: 1fr 1fr; } }
      @media (max-width: 600px) { .landing-page .teachers-grid { grid-template-columns: 1fr; } }
      .landing-page .teacher {
        background: var(--surface-1); border: 1px solid var(--border); padding: 20px;
        display: flex; flex-direction: column; gap: 14px;
        transition: transform .3s, border-color .3s;
      }
      .landing-page .teacher:hover { transform: translateY(-4px); border-color: var(--ember); }
      .landing-page .teacher .photo {
        width: 100%; aspect-ratio: 1/1; background: var(--surface-2); overflow: hidden;
        border: 1px solid var(--border-bright); position: relative;
      }
      .landing-page .teacher .photo img { width: 100%; height: 100%; object-fit: cover; filter: saturate(.85) brightness(.86) contrast(1.04); transition: transform .5s, filter .4s; }
      .landing-page .teacher:hover .photo img { transform: scale(1.05); filter: saturate(1) brightness(1) contrast(1.04); }
      .landing-page .teacher .photo .badge {
        position: absolute; top: 10px; right: 10px; font-family: var(--font-mono); font-size: 9.5px;
        padding: 4px 8px; background: rgba(10,9,7,.8); border: 1px solid currentColor; letter-spacing: .16em; backdrop-filter: blur(8px);
      }
      .landing-page .teacher .photo .badge.live { color: var(--phosphor); }
      .landing-page .teacher .photo .badge.open { color: var(--ember); }
      .landing-page .teacher .photo .badge.next { color: var(--ink-soft); }
      .landing-page .teacher .info .name { font-family: var(--font-display); font-weight: 700; font-size: 17px; letter-spacing: -.01em; }
      .landing-page .teacher .info .skill { font-family: var(--font-mono); font-size: 11px; color: var(--ember); letter-spacing: .08em; margin-top: 3px; text-transform: uppercase; }
      .landing-page .teacher .rating { display: flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 11.5px; color: var(--ink-soft); }
      .landing-page .teacher .rating .stars { color: var(--signal); }
      .landing-page .teacher .rating b { color: var(--ink); }
      .landing-page .teacher .price-row {
        display: flex; justify-content: space-between; align-items: center; padding-top: 12px; border-top: 1px dashed var(--border-bright);
      }
      .landing-page .teacher .price-row .pr { font-family: var(--font-display); font-size: 18px; font-weight: 800; color: var(--ember); letter-spacing: -.02em; }
      .landing-page .teacher .price-row .pr .u { font-family: var(--font-mono); font-size: 9.5px; color: var(--ink-dim); letter-spacing: .16em; }
      .landing-page .teacher .price-row a { font-family: var(--font-mono); font-size: 10.5px; letter-spacing: .14em; text-transform: uppercase; color: var(--ink); transition: color .2s; }
      .landing-page .teacher .price-row a:hover { color: var(--ember); }
      .landing-page .teacher .price-row a::after { content: " →"; }

      /* trust signals on teacher card */
      .landing-page .teacher .verified-row {
        display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
        font-family: var(--font-mono); font-size: 10.5px; color: var(--ink-dim); letter-spacing: .08em;
        padding-top: 2px;
      }
      .landing-page .teacher .vchip {
        display: inline-flex; align-items: center; gap: 5px;
        padding: 3px 7px; border: 1px solid var(--border-bright); color: var(--ink-soft); text-transform: uppercase; letter-spacing: .14em;
      }
      .landing-page .teacher .vchip.top { color: var(--ember); border-color: var(--ember); }
      .landing-page .teacher .vchip.fast { color: var(--phosphor); border-color: rgba(125,240,165,.4); }
      .landing-page .teacher .vchip i { font-size: 9px; }
      .landing-page .teacher .vmeta { color: var(--ink-dim); }
      .landing-page .teacher .vmeta b { color: var(--ink-soft); font-weight: 500; }

      /* photo verification dot */
      .landing-page .teacher .photo .verified {
        position: absolute; left: 10px; top: 10px;
        width: 24px; height: 24px; background: rgba(10,9,7,.85); backdrop-filter: blur(8px);
        border: 1px solid var(--phosphor); color: var(--phosphor);
        display: grid; place-items: center; font-size: 11px;
      }

      /* ======== DASHBOARD PREVIEW ======== */
      .landing-page .dashprev { background: linear-gradient(180deg, var(--bg) 0%, var(--bg-2) 100%); border-top: 1px solid var(--border); }
      .landing-page .dashprev .section-h { margin-bottom: 30px; }
      .landing-page .dash-card {
        background: var(--surface-1); border: 1px solid var(--border-bright);
        box-shadow: 10px 10px 0 #000;
        overflow: hidden; position: relative;
      }
      .landing-page .dash-frame {
        display: flex; align-items: center; gap: 8px;
        padding: 11px 14px; background: #100d0a; border-bottom: 1px solid var(--border);
        font-family: var(--font-mono); font-size: 11px; letter-spacing: .12em; color: var(--ink-dim); text-transform: uppercase;
      }
      .landing-page .dash-frame .lamp { width: 9px; height: 9px; border-radius: 50%; }
      .landing-page .dash-frame .lamp.r { background: #ff5a1f; } .landing-page .dash-frame .lamp.y { background: #ffd166; } .landing-page .dash-frame .lamp.g { background: #7df0a5; }
      .landing-page .dash-frame .url { margin-left: 10px; color: var(--ink-soft); }
      .landing-page .dash-frame .stamp { margin-left: auto; color: var(--phosphor); }
      .landing-page .dash-frame .stamp::before { content: "●"; margin-right: 5px; animation: pulse 1.6s infinite; }

      .landing-page .dash-body {
        display: grid;
        grid-template-columns: 280px 1fr 1fr;
        gap: 1px;
        background: var(--border);
      }
      @media (max-width: 980px) { .landing-page .dash-body { grid-template-columns: 1fr; } }
      .landing-page .dash-panel { background: var(--surface-1); padding: 22px; }
      .landing-page .dash-h {
        font-family: var(--font-mono); font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink-dim);
        display: flex; justify-content: space-between; align-items: center; margin-bottom: 14px;
      }
      .landing-page .dash-h .count { color: var(--ember); }

      /* credit balance pane */
      .landing-page .dash-bal {
        display: flex; flex-direction: column; gap: 14px;
      }
      .landing-page .dash-bal .big {
        font-family: var(--font-display); font-size: 54px; font-weight: 800; color: var(--ember); letter-spacing: -.03em; line-height: 1;
      }
      .landing-page .dash-bal .big small { font-family: var(--font-mono); font-size: 13px; color: var(--ink-dim); letter-spacing: .12em; margin-left: 6px; font-weight: 400; }
      .landing-page .dash-bal .delta {
        display: flex; gap: 14px; font-family: var(--font-mono); font-size: 11.5px;
      }
      .landing-page .dash-bal .delta .up { color: var(--phosphor); }
      .landing-page .dash-bal .delta .down { color: var(--rust); }
      .landing-page .dash-bal .delta .lbl { color: var(--ink-dim); display: block; font-size: 9.5px; letter-spacing: .18em; text-transform: uppercase; margin-bottom: 2px; }
      .landing-page .dash-bal .bar {
        height: 6px; background: var(--bg-2); border: 1px solid var(--border); position: relative; overflow: hidden;
      }
      .landing-page .dash-bal .bar::after {
        content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 62%;
        background: linear-gradient(90deg, var(--rust), var(--ember));
      }
      .landing-page .dash-bal .bar-meta { display: flex; justify-content: space-between; font-family: var(--font-mono); font-size: 10px; color: var(--ink-dim); letter-spacing: .12em; }
      .landing-page .dash-bal .quick {
        display: flex; gap: 8px; padding-top: 6px;
      }
      .landing-page .dash-bal .quick a {
        flex: 1; text-align: center; padding: 9px 8px; font-family: var(--font-mono); font-size: 10.5px; letter-spacing: .14em;
        border: 1px solid var(--border-bright); color: var(--ink-soft); text-transform: uppercase;
        transition: all .2s;
      }
      .landing-page .dash-bal .quick a:hover { border-color: var(--ember); color: var(--ember); }
      .landing-page .dash-bal .quick a.prim { background: var(--rust); color: #fff; border-color: var(--rust); box-shadow: 2px 2px 0 #000; }

      /* schedule items */
      .landing-page .dash-item {
        display: flex; gap: 12px; padding: 11px 12px;
        background: var(--bg); border: 1px solid var(--border);
        margin-bottom: 9px; align-items: center;
        transition: border-color .2s;
      }
      .landing-page .dash-item:hover { border-color: var(--ember); }
      .landing-page .dash-item:last-child { margin-bottom: 0; }
      .landing-page .dash-item .when {
        font-family: var(--font-mono); font-size: 10.5px; color: var(--ember); letter-spacing: .08em; text-align: center; min-width: 46px;
      }
      .landing-page .dash-item .when .d { font-family: var(--font-display); font-size: 18px; font-weight: 700; color: var(--ink); display: block; line-height: 1; }
      .landing-page .dash-item .when .m { font-size: 9.5px; color: var(--ink-dim); letter-spacing: .18em; text-transform: uppercase; }
      .landing-page .dash-item .info { flex: 1; min-width: 0; }
      .landing-page .dash-item .title { font-family: var(--font-display); font-size: 14px; font-weight: 600; line-height: 1.2; }
      .landing-page .dash-item .sub { font-family: var(--font-mono); font-size: 10.5px; color: var(--ink-dim); margin-top: 3px; letter-spacing: .04em; }
      .landing-page .dash-item .role {
        font-family: var(--font-mono); font-size: 9px; letter-spacing: .18em; text-transform: uppercase;
        padding: 3px 6px; border: 1px solid currentColor;
      }
      .landing-page .dash-item .role.host { color: var(--phosphor); }
      .landing-page .dash-item .role.learn { color: var(--ember); }

      /* requests */
      .landing-page .dash-req {
        display: grid; grid-template-columns: 36px 1fr auto; gap: 10px; padding: 11px 12px;
        background: var(--bg); border: 1px solid var(--border); margin-bottom: 9px; align-items: center;
        transition: border-color .2s;
      }
      .landing-page .dash-req:hover { border-color: var(--ember); }
      .landing-page .dash-req:last-child { margin-bottom: 0; }
      .landing-page .dash-req img { width: 36px; height: 36px; border-radius: 50%; object-fit: cover; }
      .landing-page .dash-req .who { font-family: var(--font-display); font-size: 13.5px; font-weight: 600; }
      .landing-page .dash-req .what { font-family: var(--font-mono); font-size: 10px; color: var(--ink-dim); letter-spacing: .04em; }
      .landing-page .dash-req .what b { color: var(--ember); font-weight: 500; }
      .landing-page .dash-req .actions { display: flex; gap: 5px; }
      .landing-page .dash-req button {
        width: 28px; height: 28px; display: grid; place-items: center; font-size: 10px;
        border: 1px solid var(--border-bright); color: var(--ink-soft);
        transition: all .2s;
      }
      .landing-page .dash-req button:hover { border-color: var(--ember); color: var(--ember); }
      .landing-page .dash-req button.ok { color: var(--phosphor); border-color: rgba(125,240,165,.4); }
      .landing-page .dash-req button.ok:hover { background: var(--phosphor); color: #0a0907; border-color: var(--phosphor); }

      /* recommended strip below */
      .landing-page .dash-rec {
        border-top: 1px solid var(--border); padding: 18px 22px; background: var(--bg-2);
      }
      .landing-page .dash-rec .hd {
        font-family: var(--font-mono); font-size: 10.5px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink-dim);
        margin-bottom: 12px; display: flex; justify-content: space-between;
      }
      .landing-page .dash-rec .hd a { color: var(--ember); }
      .landing-page .dash-rec-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
      @media (max-width: 880px) { .landing-page .dash-rec-grid { grid-template-columns: 1fr; } }
      .landing-page .dash-rec-card {
        display: flex; align-items: center; gap: 10px;
        padding: 10px 12px; background: var(--surface-1); border: 1px solid var(--border);
        transition: border-color .2s;
      }
      .landing-page .dash-rec-card:hover { border-color: var(--ember); }
      .landing-page .dash-rec-card .ic {
        width: 36px; height: 36px; display: grid; place-items: center; background: var(--surface-2); color: var(--ember);
        border: 1px solid var(--border-bright);
      }
      .landing-page .dash-rec-card .info { flex: 1; min-width: 0; }
      .landing-page .dash-rec-card .t { font-family: var(--font-display); font-size: 13.5px; font-weight: 600; line-height: 1.2; }
      .landing-page .dash-rec-card .m { font-family: var(--font-mono); font-size: 10px; color: var(--ink-dim); margin-top: 2px; letter-spacing: .04em; }
      .landing-page .dash-rec-card .p { font-family: var(--font-display); font-size: 15px; font-weight: 700; color: var(--ember); letter-spacing: -.02em; }
      .landing-page .dash-rec-card .p .u { font-size: 9px; color: var(--ink-dim); font-family: var(--font-mono); letter-spacing: .12em; }

      /* ======== TESTIMONIALS ======== */
      .landing-page .tests { background: var(--bg-2); border-top: 1px solid var(--border); border-bottom: 1px solid var(--border); }
      .landing-page .tests-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; }
      @media (max-width: 980px) { .landing-page .tests-grid { grid-template-columns: 1fr; } }
      .landing-page .test {
        background: var(--surface-1); border: 1px solid var(--border); padding: 24px;
        display: flex; flex-direction: column; gap: 16px;
        transition: border-color .3s;
      }
      .landing-page .test:hover { border-color: var(--ember); }
      .landing-page .test .swap-line {
        display: flex; align-items: center; gap: 10px; font-family: var(--font-mono); font-size: 11px;
        letter-spacing: .06em; padding: 10px 12px; border: 1px dashed var(--border-bright); background: var(--bg);
      }
      .landing-page .test .swap-line .lbl { color: var(--ink-dim); }
      .landing-page .test .swap-line .taught { color: var(--phosphor); font-weight: 600; }
      .landing-page .test .swap-line .learned { color: var(--rust); font-weight: 600; }
      .landing-page .test .swap-line i { color: var(--ember); }
      .landing-page .test blockquote {
        font-family: var(--font-display); font-weight: 500; font-size: 17px; line-height: 1.5; color: var(--ink);
      }
      .landing-page .test .by { display: flex; align-items: center; gap: 12px; margin-top: auto; padding-top: 14px; border-top: 1px dashed var(--border-bright); }
      .landing-page .test .by img { width: 38px; height: 38px; border-radius: 50%; object-fit: cover; }
      .landing-page .test .by .who { font-family: var(--font-display); font-weight: 600; font-size: 14px; }
      .landing-page .test .by .what { font-family: var(--font-mono); font-size: 10.5px; color: var(--ink-dim); letter-spacing: .08em; }

      /* ======== FINAL CTA ======== */
      .landing-page .final { background: var(--paper); color: #1a1410; position: relative; overflow: hidden; }
      .landing-page .final::before {
        content: ""; position: absolute; inset: 0;
        background-image:
          linear-gradient(rgba(0,0,0,.06) 1px, transparent 1px),
          linear-gradient(90deg, rgba(0,0,0,.06) 1px, transparent 1px);
        background-size: 60px 60px;
        mask-image: radial-gradient(ellipse at 70% 50%, black 30%, transparent 80%);
        -webkit-mask-image: radial-gradient(ellipse at 70% 50%, black 30%, transparent 80%);
        pointer-events: none;
      }
      .landing-page .final-inner { position: relative; z-index: 2; display: grid; grid-template-columns: 1.3fr .9fr; gap: 50px; align-items: center; }
      @media (max-width: 880px) { .landing-page .final-inner { grid-template-columns: 1fr; } }
      .landing-page .final h2 { color: #1a1410; font-size: clamp(34px, 4.4vw, 56px); }
      .landing-page .final h2 .accent { color: var(--rust); }
      .landing-page .final p.lead { color: #3a2e22; margin-top: 18px; max-width: 46ch; font-size: 16px; }
      .landing-page .final-cta { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 24px; }
      .landing-page .final .btn-primary { box-shadow: 4px 4px 0 #1a1410; }
      .landing-page .final .btn-primary:hover { box-shadow: 6px 6px 0 #1a1410; }
      .landing-page .final .btn-ghost { color: #1a1410; border-color: #1a1410; }
      .landing-page .final .btn-ghost:hover { background: #1a1410; color: var(--paper); }
      .landing-page .final-card {
        background: #1a1410; color: var(--paper); padding: 22px;
        border: 1px solid #1a1410; box-shadow: 8px 8px 0 var(--rust);
        font-family: var(--font-mono); font-size: 13px;
      }
      .landing-page .final-card .row { display: flex; justify-content: space-between; padding: 9px 0; border-bottom: 1px dashed #3a2e22; }
      .landing-page .final-card .row:last-child { border-bottom: none; }
      .landing-page .final-card .row .l { color: #8a8275; letter-spacing: .06em; }
      .landing-page .final-card .row .v { color: var(--paper); }
      .landing-page .final-card .row .v.pos { color: var(--phosphor); }
      .landing-page .final-card .row .v.h { color: var(--ember); font-size: 16px; font-family: var(--font-display); font-weight: 700; }

      /* ======== FOOTER ======== */
      .landing-page .footer { background: #06060a; color: var(--ink-soft); padding: 64px 0 26px; border-top: 1px solid var(--border); }
      .landing-page .footer-grid { display: grid; grid-template-columns: 1.6fr repeat(3, 1fr); gap: 40px; margin-bottom: 48px; }
      @media (max-width: 880px) { .landing-page .footer-grid { grid-template-columns: 1fr 1fr; gap: 32px; } }
      .landing-page .footer .brand { font-size: 30px; }
      .landing-page .footer p.tag { margin-top: 12px; max-width: 32ch; color: var(--ink-dim); font-size: 13.5px; line-height: 1.5; }
      .landing-page .footer-col h4 { font-family: var(--font-mono); font-size: 11px; letter-spacing: .18em; text-transform: uppercase; color: var(--ink); margin-bottom: 16px; font-weight: 500; }
      .landing-page .footer-col a { display: block; padding: 5px 0; color: var(--ink-soft); font-size: 13.5px; transition: color .2s; }
      .landing-page .footer-col a:hover { color: var(--ember); }
      .landing-page .footer-bot { display: flex; justify-content: space-between; padding-top: 22px; border-top: 1px solid var(--border); font-family: var(--font-mono); font-size: 11px; letter-spacing: .1em; color: var(--ink-dim); flex-wrap: wrap; gap: 10px; }

      /* ======== REVEAL ======== */
      .landing-page .reveal { opacity: 0; transform: translateY(20px); transition: opacity .7s cubic-bezier(.2,.8,.2,1), transform .7s cubic-bezier(.2,.8,.2,1); }
      .landing-page .reveal.in { opacity: 1; transform: translateY(0); }

      /* ======== AUTH MODAL STYLING ======== */
      .landing-page .auth-modal {
        position: fixed; inset: 0; z-index: 100;
        display: none; align-items: center; justify-content: center; padding: 20px;
      }
      .landing-page .auth-modal.flex { display: flex; }
      .landing-page .auth-modal-backdrop {
        position: absolute; inset: 0;
        background: rgba(10,9,7,0.85);
        backdrop-filter: blur(16px);
        animation: modalFadeIn 250ms ease forwards;
      }
      .landing-page .auth-modal-panel {
        position: relative; z-index: 1; width: min(440px, 100%);
        background: var(--bg-2); border: 1px solid var(--border-bright);
        padding: 38px; box-shadow: 10px 10px 0 #000;
        animation: pop 320ms cubic-bezier(0.16,1,0.3,1) both;
        animation-delay: 120ms;
      }
      .landing-page .auth-modal-panel h2 { text-align: center; margin-bottom: 6px; font-size: clamp(24px, 2.8vw, 32px); }
      .landing-page .auth-modal-panel .modal-sub { text-align: center; color: var(--ink-dim); margin-bottom: 24px; font-family: var(--font-mono); font-size: 12px; }
      .landing-page .auth-modal-close { position: absolute; right: 18px; top: 18px; color: var(--ink-dim); background: transparent; border: none; cursor: pointer; transition: color 200ms ease; font-size: 18px; }
      .landing-page .auth-modal-close:hover { color: var(--ink); }
      
      @keyframes modalFadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }
      @keyframes pop {
        from { opacity: 0; transform: translateY(14px) scale(0.98); }
        to { opacity: 1; transform: none; }
      }
      
      .landing-page .auth-tabs { display: flex; gap: 4px; padding: 4px; background: var(--surface-1); border: 1px solid var(--border); margin-bottom: 20px; }
      .landing-page .auth-tabs button { flex: 1; padding: 11px; color: var(--ink-soft); font-weight: 700; font-size: 12px; background: transparent; border: none; cursor: pointer; transition: background-color 220ms ease, color 220ms ease; font-family: var(--font-mono); letter-spacing: 0.04em; }
      .landing-page .auth-tabs button.active { background: var(--rust); color: #fff; }
      
      .landing-page .auth-form { display: grid; gap: 12px; }
      .landing-page .auth-form.hidden { display: none; }
      .landing-page .auth-form input { width: 100%; border: 1px solid var(--border); background: var(--bg); padding: 14px 16px; color: var(--ink); font-size: 14px; transition: border-color 200ms ease, box-shadow 200ms ease; font-family: var(--font-mono); }
      .landing-page .auth-form input:focus { outline: none; border-color: var(--ember); }
      .landing-page .auth-form .btn { margin-top: 4px; width: 100%; }

      /* Referral disclosure on register form */
      .landing-page .ref-toggle {
        display: flex; align-items: center; justify-content: space-between;
        background: var(--surface-1); border: 1px dashed var(--border);
        padding: 10px 14px; font-family: var(--font-mono); font-size: 11px;
        letter-spacing: .15em; text-transform: uppercase; color: var(--ink-dim);
        cursor: pointer; transition: all 200ms ease;
      }
      .landing-page .ref-toggle:hover { border-color: var(--rust); color: var(--ink); }
      .landing-page .ref-toggle .ref-toggle-icon { color: var(--rust); transition: transform 200ms ease; }
      .landing-page .ref-toggle.open .ref-toggle-icon { transform: rotate(45deg); }
      .landing-page .ref-toggle .ref-badge {
        background: var(--rust); color: #fff; padding: 2px 6px;
        font-size: 9px; letter-spacing: .15em; margin-left: 8px;
      }
      .landing-page .ref-input-wrap {
        max-height: 0; overflow: hidden;
        transition: max-height 250ms ease, margin 250ms ease;
      }
      .landing-page .ref-input-wrap.open { max-height: 140px; margin-top: 4px; }
      .landing-page .ref-input-wrap input {
        text-transform: uppercase; letter-spacing: .1em;
        border: 1px solid var(--rust) !important;
      }
      .landing-page .ref-hint {
        font-family: var(--font-mono); font-size: 10px;
        color: var(--ink-dim); margin-top: 6px; letter-spacing: .05em;
      }
      .landing-page .ref-hint strong { color: var(--ember); }
      
      .landing-page .auth-divider { display: flex; align-items: center; gap: 12px; color: var(--ink-dim); font-size: 11px; font-weight: 700; text-transform: uppercase; margin: 20px 0; font-family: var(--font-mono); letter-spacing: 0.1em; }
      .landing-page .auth-divider:before, .landing-page .auth-divider:after { content: ""; height: 1px; background: var(--border-bright); flex: 1; }
      
      .landing-page .google-btn { width: 100%; min-height: 46px; border: 1px solid var(--border-bright); background: #fff; color: #111; font-weight: 700; display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 10px; cursor: pointer; transition: transform 200ms ease, box-shadow 200ms ease; font-family: var(--font-mono); font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; }
      .landing-page .google-btn:hover { transform: translateY(-1px); box-shadow: 4px 4px 0 #000; }

      @media (max-width: 600px) {
        .landing-page .hero { padding-top: 120px; }
      }

      /* ======== MARQUEE ======== */
      .landing-page .marquee-bar {
        background: var(--rust-deep);
        border-top: 2px solid #0a0907;
        border-bottom: 2px solid #0a0907;
        padding: 14px 0;
        overflow: hidden;
        white-space: nowrap;
        display: flex;
        align-items: center;
        z-index: 10;
        position: relative;
      }
      .landing-page .marquee-inner {
        display: inline-flex;
        animation: landing-marquee 25s linear infinite;
        gap: 30px;
        padding-right: 30px;
      }
      .landing-page .marquee-inner span {
        font-family: var(--font-mono);
        font-size: 13px;
        font-weight: 700;
        letter-spacing: 0.15em;
        color: var(--paper);
        text-transform: uppercase;
        display: inline-flex;
        align-items: center;
        gap: 30px;
      }
      @keyframes landing-marquee {
        0% { transform: translate3d(0, 0, 0); }
        100% { transform: translate3d(-50%, 0, 0); }
      }
    </style>

    <div class="landing-page">
      <!-- ============ NAV ============ -->
      <nav class="nav" id="nav">
        <div class="wrap nav-inner">
          <a href="#" class="brand">SKILLSWAP+</a>
          <div class="nav-links">
            <a href="#market">Browse skills</a>
            <a href="#teachers">Teachers</a>
            <a href="#how">How it works</a>
            <a href="#swap">Try it</a>
          </div>
          <div class="nav-actions">
            <button class="btn btn-ghost btn-sm" id="nav-signin-btn">Sign in</button>
            <button class="btn btn-primary btn-sm" id="nav-signup-btn">Join free</button>
          </div>
        </div>
      </nav>

      <!-- ============ HERO ============ -->
      <header class="hero">
        <div class="hero-grid"></div>
        <div class="wrap">
          <div class="hero-inner">
            <div>
              <span class="hero-eyebrow reveal"><span class="pulse"></span>2,847 courses open this week</span>
              <h1 class="reveal" style="transition-delay:.05s">Your knowledge<br>pays for your <span class="serif accent">learning.</span></h1>
              <p class="hero-sub reveal" style="transition-delay:.1s">Teach a skill you already have. Earn credits. Spend them learning anything else on the platform — <b>guitar, Spanish, React, sourdough</b>. No subscriptions. No money required.</p>

              <div class="hero-cta reveal" style="transition-delay:.15s">
                <a href="#market" class="btn btn-primary">Browse skills <span class="arrow">→</span></a>
                <button class="btn btn-ghost" id="hero-teach-btn">Teach a skill</button>
              </div>

              <div class="hero-skills reveal" style="transition-delay:.2s">
                <span class="hero-skill"><span class="dot"></span>Photography <span class="cr">12cr</span></span>
                <span class="hero-skill"><span class="dot"></span>Guitar <span class="cr">14cr</span></span>
                <span class="hero-skill"><span class="dot"></span>React <span class="cr">18cr</span></span>
                <span class="hero-skill"><span class="dot"></span>Spanish <span class="cr">15cr</span></span>
                <span class="hero-skill"><span class="dot"></span>Cooking <span class="cr">10cr</span></span>
              </div>
            </div>

            <!-- Hero Mini-Marketplace -->
            <div class="hero-market reveal" style="transition-delay:.15s">
              <div class="head">
                <span>Available right now</span>
                <span class="live">LIVE</span>
              </div>

              <a href="#market" class="mini-card">
                <div class="ic"><i class="fa-solid fa-camera"></i></div>
                <div class="info">
                  <div class="title">Photography Fundamentals</div>
                  <div class="meta"><span class="star"><i class="fa-solid fa-star"></i> 4.9</span> · Jess K. · Kyoto</div>
                </div>
                <div class="price"><div class="v">12</div><div class="u">CR</div></div>
              </a>

              <a href="#market" class="mini-card">
                <div class="ic"><i class="fa-solid fa-guitar"></i></div>
                <div class="info">
                  <div class="title">Guitar From Zero</div>
                  <div class="meta"><span class="star"><i class="fa-solid fa-star"></i> 4.8</span> · Sofía C. · Buenos Aires</div>
                </div>
                <div class="price"><div class="v">14</div><div class="u">CR</div></div>
              </a>

              <a href="#market" class="mini-card">
                <div class="ic"><i class="fa-solid fa-code"></i></div>
                <div class="info">
                  <div class="title">React Hooks Deep Dive</div>
                  <div class="meta"><span class="star"><i class="fa-solid fa-star"></i> 5.0</span> · Amara O. · Lagos</div>
                </div>
                <div class="price"><div class="v">18</div><div class="u">CR</div></div>
              </a>

              <a href="#market" class="mini-card">
                <div class="ic"><i class="fa-solid fa-utensils"></i></div>
                <div class="info">
                  <div class="title">South Indian Cooking</div>
                  <div class="meta"><span class="star"><i class="fa-solid fa-star"></i> 4.9</span> · Priya R. · Chennai</div>
                </div>
                <div class="price"><div class="v">10</div><div class="u">CR</div></div>
              </a>

              <div class="foot">
                <span>Showing 4 of 2,847 open courses</span>
                <a href="#market">Browse all</a>
              </div>
            </div>
          </div>
        </div>
      </header>

      <!-- ============ TRUST STRIP ============ -->
      <section class="trust">
        <div class="wrap">
          <div class="trust-grid">
            <div class="trust-item">
              <div class="trust-num">140k<span class="u">+</span></div>
              <div class="trust-lbl">Members</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">2,847</div>
              <div class="trust-lbl">Skills available</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">1.2M<span class="u">hrs</span></div>
              <div class="trust-lbl">Taught & learned</div>
            </div>
            <div class="trust-item">
              <div class="trust-num">4.9<span class="u">★</span></div>
              <div class="trust-lbl">Avg session rating</div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ HOW IT WORKS ============ -->
      <section class="section how" id="how">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">How it works</span>
              <h2>Three steps. <span class="serif">No money.</span></h2>
              <p class="sub" style="margin-top:10px;">Understand the loop before you browse — teach to earn, earn to learn. The same balance flows both ways.</p>
            </div>
          </div>

          <div class="how-grid">
            <div class="how-card reveal">
              <span class="num">01</span>
              <div class="ic"><i class="fa-solid fa-chalkboard-user"></i></div>
              <h3>Teach what you know</h3>
              <p>Package a skill into a short course — Programming, cooking, calligraphy, anything. A few classes learners can enrol in.</p>
              <span class="badge teach"><i class="fa-solid fa-circle" style="font-size:6px"></i> You teach</span>
            </div>
            <div class="how-card reveal" style="transition-delay:.06s">
              <span class="num">02</span>
              <div class="ic"><i class="fa-solid fa-coins"></i></div>
              <h3>Earn credits when learners enrol</h3>
              <p>Every learner who enrols in your course pays you credits — held in escrow and released when you complete the course. New members start with free credits on day one.</p>
              <span class="badge earn"><i class="fa-solid fa-circle" style="font-size:6px"></i> +credits</span>
            </div>
            <div class="how-card reveal" style="transition-delay:.12s">
              <span class="num">03</span>
              <div class="ic"><i class="fa-solid fa-graduation-cap"></i></div>
              <h3>Learn anything you want</h3>
              <p>Spend your credits on any mentor on the platform. Switch from teacher to learner with the same balance — no money, ever.</p>
              <span class="badge learn"><i class="fa-solid fa-circle" style="font-size:6px"></i> You learn</span>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ CATEGORIES ============ -->
      <section class="section" id="cats">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">Browse by category</span>
              <h2>What do you want to <span class="serif">learn</span> today?</h2>
            </div>
            <div class="right">
              <a href="#market" class="btn btn-ghost btn-sm">View all skills <span class="arrow">→</span></a>
            </div>
          </div>

          <div class="cats-grid">
            <a href="#market" class="cat-card reveal">
              <div class="ic"><i class="fa-solid fa-code"></i></div>
              <h3>Programming</h3>
              <p class="pop"><b>React, Python, Rust, Go,</b> SQL, system design, mobile</p>
              <div class="foot"><span class="ct">820 mentors</span><span class="rt">from 14cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.04s">
              <div class="ic"><i class="fa-solid fa-palette"></i></div>
              <h3>Design</h3>
              <p class="pop"><b>Figma, UI/UX,</b> branding, illustration, motion</p>
              <div class="foot"><span class="ct">540 mentors</span><span class="rt">from 12cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.08s">
              <div class="ic"><i class="fa-solid fa-camera"></i></div>
              <h3>Photography</h3>
              <p class="pop"><b>Portrait, street,</b> film, Lightroom, lighting</p>
              <div class="foot"><span class="ct">412 mentors</span><span class="rt">from 10cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.12s">
              <div class="ic"><i class="fa-solid fa-language"></i></div>
              <h3>Languages</h3>
              <p class="pop"><b>Spanish, French,</b> Mandarin, Japanese, +38 more</p>
              <div class="foot"><span class="ct">1,840 mentors</span><span class="rt">from 9cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.16s">
              <div class="ic"><i class="fa-solid fa-guitar"></i></div>
              <h3>Music</h3>
              <p class="pop"><b>Guitar, piano,</b> singing, production, theory</p>
              <div class="foot"><span class="ct">680 mentors</span><span class="rt">from 11cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.2s">
              <div class="ic"><i class="fa-solid fa-utensils"></i></div>
              <h3>Cooking</h3>
              <p class="pop"><b>Italian, Indian, Thai,</b> baking, knife skills</p>
              <div class="foot"><span class="ct">390 mentors</span><span class="rt">from 8cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.24s">
              <div class="ic"><i class="fa-solid fa-dumbbell"></i></div>
              <h3>Fitness</h3>
              <p class="pop"><b>Strength, yoga,</b> mobility, running form, breath</p>
              <div class="foot"><span class="ct">510 mentors</span><span class="rt">from 10cr</span></div>
            </a>
            <a href="#market" class="cat-card reveal" style="transition-delay:.28s">
              <div class="ic"><i class="fa-solid fa-microphone-lines"></i></div>
              <h3>Public Speaking</h3>
              <p class="pop"><b>Stage craft, pitch,</b> storytelling, interview prep</p>
              <div class="foot"><span class="ct">220 mentors</span><span class="rt">from 13cr</span></div>
            </a>
          </div>
        </div>
      </section>

      <!-- ============ MARKETPLACE ============ -->
      <section class="section market" id="market">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">Marketplace</span>
              <h2>Real courses, <span class="serif">priced in skill.</span></h2>
              <p class="sub" style="margin-top:10px;">Browse courses across every category. Enrol once with credits you earned teaching — the classes inside are free.</p>
            </div>
            <div class="right">
              <button class="sort"><i class="fa-solid fa-sliders"></i> Sort: most popular</button>
            </div>
          </div>

          <div class="market-bar reveal">
            <div class="market-search">
              <i class="fa-solid fa-magnifying-glass"></i>
              <input type="text" id="marketSearch" placeholder="Search a skill — guitar, react, sourdough…" />
            </div>
            <div class="filters" id="filters">
              <button class="filter active" data-cat="all">All</button>
              <button class="filter" data-cat="tech">Tech</button>
              <button class="filter" data-cat="creative">Creative</button>
              <button class="filter" data-cat="language">Languages</button>
              <button class="filter" data-cat="music">Music</button>
              <button class="filter" data-cat="cooking">Cooking</button>
              <button class="filter" data-cat="body">Fitness</button>
              <button class="filter" data-cat="business">Business</button>
            </div>
          </div>

          <div class="market-grid" id="marketGrid"></div>

          <div class="market-foot reveal">
            <span>Showing <b id="shownCount">9</b> of 2,847 courses · Updated <span style="color:var(--ember)" id="updatedAgo">12s ago</span></span>
            <button class="btn btn-ghost btn-sm" id="market-join-btn" style="color:var(--ember); border-color:var(--ember); background:transparent;">Join to enrol in a course</button>
          </div>
        </div>
      </section>

      <!-- ============ FEATURED TEACHERS ============ -->
      <section class="section" id="teachers">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">Featured teachers</span>
              <h2>Open for sessions <span class="serif">this week.</span></h2>
            </div>
            <div class="right">
              <a href="#market" class="btn btn-ghost btn-sm">See all teachers <span class="arrow">→</span></a>
            </div>
          </div>

          <div class="teachers-grid">
            <div class="teacher reveal">
              <div class="photo">
                <img src="https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=400&q=80" alt="">
                <span class="badge live">● LIVE</span>
              </div>
              <div class="info">
                <div class="name">Jess Kobayashi</div>
                <div class="skill">Photography</div>
              </div>
              <div class="rating"><span class="stars"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span> <b>4.9</b> · 218 sessions</div>
              <div class="verified-row">
                <span class="vchip top"><i class="fa-solid fa-award"></i> Top teacher</span>
                <span class="vmeta">Replies <b>~12min</b> · <b>JP/EN</b></span>
              </div>
              <div class="price-row">
                <div class="pr">12<span class="u"> CR</span></div>
                <button class="teacher-book-btn">Book</button>
              </div>
            </div>

            <div class="teacher reveal" style="transition-delay:.06s">
              <div class="photo">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=400&q=80" alt="">
                <span class="badge open">◐ 2 SLOTS</span>
              </div>
              <div class="info">
                <div class="name">Diego Marín</div>
                <div class="skill">Public Speaking</div>
              </div>
              <div class="rating"><span class="stars"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star-half-stroke"></i></span> <b>4.7</b> · 142 sessions</div>
              <div class="verified-row">
                <span class="vchip fast"><i class="fa-solid fa-bolt"></i> Quick reply</span>
                <span class="vmeta">Replies <b>~5min</b> · <b>PT/EN/ES</b></span>
              </div>
              <div class="price-row">
                <div class="pr">16<span class="u"> CR</span></div>
                <button class="teacher-book-btn">Book</button>
              </div>
            </div>

            <div class="teacher reveal" style="transition-delay:.12s">
              <div class="photo">
                <img src="https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=400&q=80" alt="">
                <span class="badge next">○ NEXT: 22:00</span>
              </div>
              <div class="info">
                <div class="name">Amara Okonkwo</div>
                <div class="skill">React Engineering</div>
              </div>
              <div class="rating"><span class="stars"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span> <b>5.0</b> · 89 sessions</div>
              <div class="verified-row">
                <span class="vchip top"><i class="fa-solid fa-award"></i> Top teacher</span>
                <span class="vmeta">Replies <b>~20min</b> · <b>EN</b></span>
              </div>
              <div class="price-row">
                <div class="pr">18<span class="u"> CR</span></div>
                <button class="teacher-book-btn">Book</button>
              </div>
            </div>

            <div class="teacher reveal" style="transition-delay:.18s">
              <div class="photo">
                <img src="https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=400&q=80" alt="">
                <span class="badge open">◐ 4 SLOTS</span>
              </div>
              <div class="info">
                <div class="name">Sofía Castellanos</div>
                <div class="skill">Guitar</div>
              </div>
              <div class="rating"><span class="stars"><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i><i class="fa-solid fa-star"></i></span> <b>4.8</b> · 312 sessions</div>
              <div class="verified-row">
                <span class="vchip top"><i class="fa-solid fa-award"></i> Top teacher</span>
                <span class="vmeta">Replies <b>~8min</b> · <b>ES/EN</b></span>
              </div>
              <div class="price-row">
                <div class="pr">14<span class="u"> CR</span></div>
                <button class="teacher-book-btn">Book</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ FIRST SWAP WIDGET ============ -->
      <section class="section swap" id="swap">
        <div class="wrap">
          <div class="swap-card reveal">
            <div class="swap-head">
              <div>
                <span class="kicker">Try it now</span>
                <h2>What can <span class="serif">you</span> teach?</h2>
              </div>
              <p class="sub">Pick a skill below. See who's waiting to learn it from you, what you'd earn in a week, and what those credits unlock.</p>
            </div>

            <div class="swap-input-row">
              <span class="pfx">SKILL ▸</span>
              <input class="swap-input" id="swapInput" placeholder="photography" value="photography" autocomplete="off" />
            </div>

            <div class="swap-suggest" id="swapSuggest">
              <button class="swap-chip active" data-skill="photography">Photography</button>
              <button class="swap-chip" data-skill="guitar">Guitar</button>
              <button class="swap-chip" data-skill="react">React</button>
              <button class="swap-chip" data-skill="cooking">Cooking</button>
              <button class="swap-chip" data-skill="spanish">Spanish</button>
              <button class="swap-chip" data-skill="public-speaking">Public Speaking</button>
              <button class="swap-chip" data-skill="excel">Excel</button>
              <button class="swap-chip" data-skill="yoga">Yoga</button>
            </div>

            <div class="swap-result">
              <div class="swap-matches" id="swapMatches"></div>
              <div class="swap-projection">
                <div class="lbl">▸ FIRST-WEEK EARNINGS</div>
                <div class="v" id="swapEarn">36<small>CREDITS</small></div>
                <p class="desc">If <b id="swapDesc">3 learners enrol in your Photography course</b> this week.</p>
                <div class="unlock">
                  <div class="ut">UNLOCKS</div>
                  <div class="row" id="unlock1"><span>· A Cooking course</span><span>30cr</span></div>
                  <div class="row" id="unlock2"><span>· A Guitar course</span><span>28cr</span></div>
                  <div class="row" id="unlock3"><span>· A Spanish course</span><span>30cr</span></div>
                </div>
                <button class="next" id="projection-join-btn" style="width:100%;">Start with these matches →</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ TESTIMONIALS ============ -->
      <section class="section tests" id="testimonials">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">Real exchanges</span>
              <h2>Members <span class="serif">trade their skills</span> here.</h2>
            </div>
          </div>

          <div class="tests-grid">
            <div class="test reveal">
              <div class="swap-line">
                <span class="lbl">Taught</span><span class="taught">React</span>
                <i class="fa-solid fa-right-left"></i>
                <span class="lbl">Learned</span><span class="learned">Photography</span>
              </div>
              <blockquote>"I taught React on Tuesdays, learned street photography on Sundays. Six months in I've never paid for a class — and I have two new skills I actually use weekly."</blockquote>
              <div class="by">
                <img src="https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80" alt="">
                <div>
                  <div class="who">Theo Mendes</div>
                  <div class="what">Backend engineer · São Paulo</div>
                </div>
              </div>
            </div>

            <div class="test reveal" style="transition-delay:.08s">
              <div class="swap-line">
                <span class="lbl">Taught</span><span class="taught">Knitting</span>
                <i class="fa-solid fa-right-left"></i>
                <span class="lbl">Learned</span><span class="learned">Italian + Lightroom</span>
              </div>
              <blockquote>"I'm 64 and I teach knitting. My ledger is +312 credits. I've spent them on Italian, Lightroom, and how to actually use my iPhone. The kids call it the future. I just call it fair."</blockquote>
              <div class="by">
                <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&q=80" alt="">
                <div>
                  <div class="who">Margaret Hollis</div>
                  <div class="what">Retired nurse · Cornwall</div>
                </div>
              </div>
            </div>

            <div class="test reveal" style="transition-delay:.16s">
              <div class="swap-line">
                <span class="lbl">Taught</span><span class="taught">Design</span>
                <i class="fa-solid fa-right-left"></i>
                <span class="lbl">Learned</span><span class="learned">Cooking + React</span>
              </div>
              <blockquote>"I came to learn React. I stayed because someone in Tehran taught me to make tahdig. SkillSwap+ is the only product that actually got me to meet people who know things I'd never Google for."</blockquote>
              <div class="by">
                <img src="https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=200&q=80" alt="">
                <div>
                  <div class="who">Hana Yıldırım</div>
                  <div class="what">Product designer · Istanbul</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ DASHBOARD PREVIEW ============ -->
      <section class="section dashprev" id="dashprev">
        <div class="wrap">
          <div class="section-h reveal">
            <div>
              <span class="kicker">A peek inside</span>
              <h2>What your <span class="serif">dashboard</span> looks like.</h2>
              <p class="sub" style="margin-top:8px;">Live credit balance, upcoming sessions, pending teaching requests — all in one screen after you join.</p>
            </div>
          </div>

          <div class="dash-card reveal">
            <div class="dash-frame">
              <span class="lamp r"></span><span class="lamp y"></span><span class="lamp g"></span>
              <span class="url">app.skillswap.plus/dashboard</span>
              <span class="stamp">LIVE</span>
            </div>

            <div class="dash-body">
              <!-- Credit balance pane -->
              <div class="dash-panel">
                <div class="dash-h"><span>Credit balance</span><span class="count">+18 this week</span></div>
                <div class="dash-bal">
                  <div class="big">108<small>CR</small></div>
                  <div class="delta">
                    <div><span class="lbl">Earned</span><span class="up">+42 cr</span></div>
                    <div><span class="lbl">Spent</span><span class="down">−24 cr</span></div>
                  </div>
                  <div class="bar"></div>
                  <div class="bar-meta"><span>62% toward goal</span><span>180 cr</span></div>
                  <div class="quick">
                    <a class="prim" href="#market">Spend</a>
                    <button class="dash-teach-btn" style="flex:1; text-align:center; padding:9px 8px; font-family:var(--font-mono); font-size:10.5px; letter-spacing:.14em; border:1px solid var(--border-bright); color:var(--ink-soft); text-transform:uppercase; transition:all .2s;">Teach</button>
                    <button class="dash-invite-btn" style="flex:1; text-align:center; padding:9px 8px; font-family:var(--font-mono); font-size:10.5px; letter-spacing:.14em; border:1px solid var(--border-bright); color:var(--ink-soft); text-transform:uppercase; transition:all .2s;">Invite</button>
                  </div>
                </div>
              </div>

              <!-- Upcoming sessions -->
              <div class="dash-panel">
                <div class="dash-h"><span>Upcoming sessions</span><span class="count">2 this week</span></div>
                <div class="dash-item">
                  <div class="when"><span class="d">11</span><span class="m">JUN</span></div>
                  <div class="info">
                    <div class="title">Advanced Prompt Engineering</div>
                    <div class="sub">15:00 · with Ren T. · 90 min</div>
                  </div>
                  <span class="role learn">LEARNER</span>
                </div>
                <div class="dash-item">
                  <div class="when"><span class="d">17</span><span class="m">JUN</span></div>
                  <div class="info">
                    <div class="title">React Performance — your session</div>
                    <div class="sub">10:00 · 3 learners booked · 90 min</div>
                  </div>
                  <span class="role host">HOSTING</span>
                </div>
                <div class="dash-item">
                  <div class="when"><span class="d">21</span><span class="m">JUN</span></div>
                  <div class="info">
                    <div class="title">Spanish · Conversational</div>
                    <div class="sub">18:30 · with Luca R. · 60 min</div>
                  </div>
                  <span class="role learn">LEARNER</span>
                </div>
              </div>

              <!-- Teaching requests -->
              <div class="dash-panel">
                <div class="dash-h"><span>Teaching requests</span><span class="count">3 pending</span></div>
                <div class="dash-req">
                  <img src="https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80" alt="">
                  <div>
                    <div class="who">Mei Lin</div>
                    <div class="what">Wants <b>React Hooks Deep Dive</b> · 90 min</div>
                  </div>
                  <div class="actions">
                    <button title="Decline"><i class="fa-solid fa-xmark"></i></button>
                    <button class="ok" title="Accept"><i class="fa-solid fa-check"></i></button>
                  </div>
                </div>
                <div class="dash-req">
                  <img src="https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80" alt="">
                  <div>
                    <div class="who">Daniel Okafor</div>
                    <div class="what">Wants <b>React State Patterns</b> · 60 min</div>
                  </div>
                  <div class="actions">
                    <button title="Decline"><i class="fa-solid fa-xmark"></i></button>
                    <button class="ok" title="Accept"><i class="fa-solid fa-check"></i></button>
                  </div>
                </div>
                <div class="dash-req">
                  <img src="https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80" alt="">
                  <div>
                    <div class="who">Eva Rossi</div>
                    <div class="what">Wants <b>useEffect debugging</b> · 60 min</div>
                  </div>
                  <div class="actions">
                    <button title="Decline"><i class="fa-solid fa-xmark"></i></button>
                    <button class="ok" title="Accept"><i class="fa-solid fa-check"></i></button>
                  </div>
                </div>
              </div>
            </div>

            <!-- Recommended strip -->
            <div class="dash-rec">
              <div class="hd"><span>Recommended for you</span><a href="#market">View all</a></div>
              <div class="dash-rec-grid">
                <a href="#market" class="dash-rec-card">
                  <div class="ic"><i class="fa-solid fa-camera"></i></div>
                  <div class="info">
                    <div class="t">Portrait lighting · 4 sessions</div>
                    <div class="m">★ 4.9 · Jess K. · Kyoto</div>
                  </div>
                  <div class="p">12<span class="u">CR</span></div>
                </a>
                <a href="#market" class="dash-rec-card">
                  <div class="ic"><i class="fa-solid fa-guitar"></i></div>
                  <div class="info">
                    <div class="t">Fingerpicking from zero</div>
                    <div class="m">★ 4.8 · Sofía C. · Buenos Aires</div>
                  </div>
                  <div class="p">14<span class="u">CR</span></div>
                </a>
                <a href="#market" class="dash-rec-card">
                  <div class="ic"><i class="fa-solid fa-language"></i></div>
                  <div class="info">
                    <div class="t">Spanish · travel survival</div>
                    <div class="m">★ 4.8 · Luca R. · Madrid</div>
                  </div>
                  <div class="p">15<span class="u">CR</span></div>
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ FINAL CTA ============ -->
      <section class="section final" id="cta">
        <div class="wrap">
          <div class="final-inner">
            <div class="reveal">
              <h2>Your knowledge<br>pays for your <span class="accent">learning.</span></h2>
              <p class="lead">Join 140,000+ members trading skills today. Get 10 free credits when you sign up — a head start toward enrolling in your first course.</p>
              <div class="final-cta">
                <button class="btn btn-primary" id="final-join-btn">Join free — 10 credits inside <span class="arrow">→</span></button>
                <a href="#market" class="btn btn-ghost">Browse the marketplace</a>
              </div>
            </div>

            <div class="final-card reveal" style="transition-delay:.08s">
              <div class="row"><span class="l">▸ STARTER CREDITS</span><span class="v h">+10 cr</span></div>
              <div class="row"><span class="l">▸ COVERS</span><span class="v">free demos + a head start</span></div>
              <div class="row"><span class="l">▸ SUBSCRIPTION</span><span class="v pos">$0.00</span></div>
              <div class="row"><span class="l">▸ PLATFORM FEE</span><span class="v pos">0%</span></div>
              <div class="row"><span class="l">▸ COMMITMENT</span><span class="v pos">none</span></div>
              <div class="row"><span class="l">▸ LEAVE ANYTIME</span><span class="v pos">✓</span></div>
            </div>
          </div>
        </div>
      </section>

      <!-- ============ MARQUEE BANNER ============ -->
      <div class="marquee-bar">
        <div class="marquee-inner">
          <span>
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○
          </span>
          <span>
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○&nbsp;
            BUILD THE FUTURE &nbsp;○&nbsp; BOOK A SESSION &nbsp;○&nbsp; SHARE YOUR CRAFT &nbsp;○&nbsp; EARN CREDITS &nbsp;○
          </span>
        </div>
      </div>

      <!-- ============ FOOTER ============ -->
      <footer class="footer">
        <div class="wrap">
          <div class="footer-grid">
            <div>
              <a href="#" class="brand">SKILLSWAP+</a>
              <p class="tag">A peer-to-peer marketplace where your knowledge pays for your learning. Owned by the people who use it.</p>
            </div>
            <div class="footer-col">
              <h4>Explore</h4>
              <a href="#market">Browse skills</a>
              <a href="#teachers">Featured teachers</a>
              <a href="#cats">Categories</a>
              <a href="#how">How it works</a>
            </div>
            <div class="footer-col">
              <h4>For members</h4>
              <button style="display:block; padding:5px 0; color:var(--ink-soft); font-size:13.5px; transition:color .2s; text-align:left;" id="footer-signin-btn">Sign in</button>
              <button style="display:block; padding:5px 0; color:var(--ink-soft); font-size:13.5px; transition:color .2s; text-align:left;" id="footer-signup-btn">Join free</button>
              <button style="display:block; padding:5px 0; color:var(--ink-soft); font-size:13.5px; transition:color .2s; text-align:left;" id="footer-teach-btn">Become a teacher</button>
              <a href="#" onclick="showToast('Handbook coming soon!', 'info'); return false;">Member handbook</a>
            </div>
            <div class="footer-col">
              <h4>Company</h4>
              <a href="#" onclick="showToast('SkillSwap+ version 3.0', 'info'); return false;">About</a>
              <a href="#" onclick="showToast('Contact us: support@skillswap.plus', 'info'); return false;">Contact</a>
              <a href="#" onclick="showToast('Trust & Safety guidelines operational', 'info'); return false;">Trust & safety</a>
            </div>
          </div>
          <div class="footer-bot">
            <div>© 2026 SKILLSWAP+ · MADE FOR PEOPLE WHO TEACH</div>
            <div>VERSION 3.0</div>
          </div>
        </div>
      </footer>

      <!-- Auth Modal -->
      <div class="auth-modal" id="auth-modal">
        <div class="auth-modal-backdrop" id="auth-modal-backdrop"></div>
        <div class="auth-modal-panel">
          <button class="auth-modal-close" id="auth-modal-close" aria-label="Close modal">
            <i class="fa-solid fa-xmark"></i>
          </button>
          <h2>Welcome to SkillSwap<span class="plus">+</span></h2>
          <p class="modal-sub">Learn without money. Teach to earn.</p>
          <div class="auth-tabs">
            <button class="auth-tab active" id="tab-register-btn" data-tab="register">Sign Up</button>
            <button class="auth-tab" id="tab-login-btn" data-tab="login">Sign In</button>
          </div>
          <form class="auth-form" id="register-form">
            <input placeholder="Full name" type="text" id="reg-name" required />
            <input placeholder="Email address" type="email" id="reg-email" required />
            <input placeholder="Password (min 6 chars)" type="password" id="reg-password" required minlength="6" />

            <!-- Referral disclosure -->
            <div class="ref-toggle" id="ref-toggle">
              <span>
                <i class="fa-solid fa-gift" style="margin-right:8px;color:var(--rust);"></i>
                Have a referral code?
                <span class="ref-badge">+25 CR</span>
              </span>
              <span class="ref-toggle-icon"><i class="fa-solid fa-plus"></i></span>
            </div>
            <div class="ref-input-wrap" id="ref-input-wrap">
              <input placeholder="e.g. AARAV-A4F9C2" type="text" id="reg-referral" maxlength="40" autocapitalize="characters" />
              <p class="ref-hint">Both of you win — <strong>+50 credits</strong> for them, <strong>+25 credits</strong> for you.</p>
            </div>

            <button type="submit" class="btn btn-primary" id="register-btn">Create Account</button>
          </form>
          <form class="auth-form hidden" id="login-form">
            <input placeholder="Email address" type="email" id="login-email" required />
            <input placeholder="Password" type="password" id="login-password" required />
            <button type="submit" class="btn btn-primary" id="login-btn">Sign In</button>
          </form>
          <div class="auth-divider">or</div>
          <button id="google-btn" class="google-btn">
            <svg style="width: 18px; height: 18px;" viewBox="0 0 24 24" aria-hidden="true"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"></path><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"></path><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"></path><path d="M12 5.38c1.62 0 3.06.56 4.21 1.66l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"></path></svg>
            Continue with Google
          </button>
        </div>
      </div>
    </div>
  `;

  /* ============ JAVASCRIPT LOGIC ============ */

  // Nav scrolled background toggle
  const navEl = document.getElementById('nav');
  const handleScroll = () => {
    if (navEl) {
      navEl.classList.toggle('scrolled', window.scrollY > 30);
    }
  };
  window.addEventListener('scroll', handleScroll, { passive: true });

  // Intersection Observer for Reveal elements
  const io = new IntersectionObserver((entries) => {
    entries.forEach(e => {
      if (e.isIntersecting) {
        e.target.classList.add('in');
        io.unobserve(e.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
  document.querySelectorAll('.landing-page .reveal').forEach(el => io.observe(el));

  // Smooth anchors
  const anchorListeners = [];
  document.querySelectorAll('.landing-page a[href^="#"]').forEach(a => {
    const listener = (e) => {
      const id = a.getAttribute('href');
      if (id.length > 1) {
        const el = document.querySelector(id);
        if (el) {
          e.preventDefault();
          el.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }
    };
    a.addEventListener('click', listener);
    anchorListeners.push({ element: a, listener });
  });

  // ============ MARKETPLACE DATA & RENDER ============
  const listings = [
    { cat:"creative", title:"Photography Fundamentals",    desc:"Light, composition, your first 100 frames.",        cr:12, host:"Jess K.",   loc:"KYOTO, JP",     hostImg:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80", img:"https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=900&q=80", rating:4.9, sessions:218, avail:"live", catLabel:"Photography" },
    { cat:"music",    title:"Guitar From Zero",            desc:"Four chords, one song you'll want to play.",         cr:14, host:"Sofía C.",  loc:"BUENOS AIRES",  hostImg:"https://images.unsplash.com/photo-1531123897727-8f129e1688ce?w=120&q=80", img:"https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=900&q=80", rating:4.8, sessions:312, avail:"next", catLabel:"Music" },
    { cat:"tech",     title:"React Hooks Deep Dive",        desc:"Why useEffect lies and how to keep state honest.",   cr:18, host:"Amara O.",  loc:"LAGOS, NG",     hostImg:"https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=120&q=80", img:"https://images.unsplash.com/photo-1517694712202-14dd9538aa97?w=900&q=80", rating:5.0, sessions:89,  avail:"open", catLabel:"Programming" },
    { cat:"creative", title:"Photoshop Retouching",         desc:"Skin, light, and never crossing the uncanny line.",  cr:12, host:"Hana Y.",   loc:"ISTANBUL, TR",  hostImg:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80", img:"https://images.unsplash.com/photo-1609921212029-bb5a28e60960?w=900&q=80", rating:4.7, sessions:64,  avail:"live", catLabel:"Design" },
    { cat:"business", title:"Public Speaking — Stage Calm", desc:"What to do with your hands. And the silence.",       cr:16, host:"Diego M.",  loc:"LISBON, PT",    hostImg:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80", img:"https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=900&q=80", rating:4.7, sessions:142, avail:"open", catLabel:"Public Speaking" },
    { cat:"cooking",  title:"South Indian Cooking",         desc:"Dosa, sambar, the spice grammar nobody writes.",     cr:10, host:"Priya R.",  loc:"CHENNAI, IN",   hostImg:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80", img:"https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=900&q=80", rating:4.9, sessions:178, avail:"live", catLabel:"Cooking" },
    { cat:"language", title:"Spanish · B1 Conversation",    desc:"You'll order food and argue politics by week 3.",    cr:15, host:"Luca R.",   loc:"MADRID, ES",    hostImg:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80", img:"https://images.unsplash.com/photo-1583422409516-2895a77efded?w=900&q=80", rating:4.8, sessions:201, avail:"next", catLabel:"Languages" },
    { cat:"body",     title:"Bodyweight Strength",           desc:"No gym. No app. 20 minutes that actually work.",     cr:11, host:"Noor F.",   loc:"DUBAI, AE",     hostImg:"https://images.unsplash.com/photo-1758600587730-a11917c13b85?w=120&q=80", img:"https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=900&q=80", rating:4.6, sessions:96,  avail:"open", catLabel:"Fitness" },
    { cat:"tech",     title:"AI Prompt Engineering",         desc:"Stop fighting the model. Start designing the question.", cr:20, host:"Ren T.", loc:"TOKYO, JP",   hostImg:"https://images.unsplash.com/photo-1765776830139-72b2184dae5a?w=120&q=80", img:"https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=900&q=80", rating:4.9, sessions:54,  avail:"next", catLabel:"Programming" }
  ];

  const grid = document.getElementById('marketGrid');
  const shownCount = document.getElementById('shownCount');
  let activeCat = 'all';
  let searchQuery = '';

  const availMap = { live: '● LIVE NOW', open: '◐ OPEN SLOTS', next: '○ NEXT WEEK' };

  function renderMarket() {
    if (!grid) return;
    const q = searchQuery.toLowerCase();
    const filtered = listings.filter(l => {
      const catOk = activeCat === 'all' || l.cat === activeCat;
      const searchOk = !q || l.title.toLowerCase().includes(q) || l.host.toLowerCase().includes(q) || l.catLabel.toLowerCase().includes(q);
      return catOk && searchOk;
    });

    if (shownCount) shownCount.textContent = filtered.length;

    grid.innerHTML = filtered.map((l, i) => {
      return `
        <article class="session" style="animation-delay:${i * 0.04}s">
          <div class="cover">
            <img src="${l.img}" alt="" loading="lazy">
            <span class="cat-chip">${l.catLabel}</span>
            <span class="avail ${l.avail}">${availMap[l.avail]}</span>
          </div>
          <div class="body">
            <h3>${l.title}</h3>
            <p class="desc">${l.desc}</p>
            <div class="stats">
              <span class="star"><i class="fa-solid fa-star"></i> <b>${l.rating}</b></span>
              <span class="sep"></span>
              <span>${l.sessions} sessions</span>
            </div>
          </div>
          <div class="foot">
            <div class="host">
              <img src="${l.hostImg}" alt="">
              <div>
                <div class="who">${l.host}</div>
                <div class="loc">${l.loc}</div>
              </div>
            </div>
            <div class="price">
              <div class="v">${l.cr}</div>
              <div class="u">CR</div>
            </div>
          </div>
        </article>`;
    }).join('') || '<div style="grid-column:1/-1; padding:60px; text-align:center; color:var(--ink-dim); font-family:var(--font-mono); font-size:13px; border:1px dashed var(--border-bright)">No sessions match. Try another search.</div>';
  }

  // Filter Buttons Click (cache the list once; avoid re-querying the DOM on every click)
  const filterBtns = document.querySelectorAll('#filters .filter');
  filterBtns.forEach(b => {
    b.addEventListener('click', () => {
      if (b.dataset.cat === activeCat) return; // no-op: same filter, skip the re-render
      filterBtns.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      activeCat = b.dataset.cat;
      renderMarket();
    });
  });

  // Search Input (debounced so each keystroke doesn't trigger a full grid re-render)
  const searchInput = document.getElementById('marketSearch');
  let searchDebounce;
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value.trim();
      clearTimeout(searchDebounce);
      searchDebounce = setTimeout(renderMarket, 180);
    });
  }

  renderMarket();

  // Updated Ago counter
  let agoSec = 12;
  const agoInterval = setInterval(() => {
    agoSec++;
    const el = document.getElementById('updatedAgo');
    if (el) {
      el.textContent = agoSec < 60 ? `${agoSec}s ago` : `${Math.floor(agoSec / 60)}m ago`;
    }
  }, 1000);

  // ============ FIRST-SWAP PROJECTOR WIDGET ============
  const swapInput = document.getElementById('swapInput');
  const swapMatches = document.getElementById('swapMatches');
  const swapEarn = document.getElementById('swapEarn');
  const swapDesc = document.getElementById('swapDesc');

  const swapData = {
    "photography":     { rate:12, learners:[
      {name:"Sarah Chen",    loc:"Brooklyn, NY",    img:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80", want:"portrait basics" },
      {name:"Alex Müller",   loc:"Berlin, DE",      img:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80", want:"film cameras" },
      {name:"Marcus Thorne", loc:"Toronto, CA",     img:"https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=120&q=80", want:"street photography" }
    ]},
    "guitar":          { rate:14, learners:[
      {name:"Mei Lin",       loc:"Singapore",       img:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80", want:"first three chords" },
      {name:"Daniel Okafor", loc:"Lagos, NG",       img:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80", want:"fingerpicking" },
      {name:"Eva Rossi",     loc:"Milan, IT",       img:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80", want:"jazz comping" }
    ]},
    "react":           { rate:18, learners:[
      {name:"Hiro Tanaka",   loc:"Osaka, JP",       img:"https://images.unsplash.com/photo-1765776830139-72b2184dae5a?w=120&q=80", want:"hooks deep dive" },
      {name:"Lena Vogel",    loc:"Vienna, AT",      img:"https://images.unsplash.com/photo-1758600587730-a11917c13b85?w=120&q=80", want:"server components" },
      {name:"Kwame Mensah",  loc:"Accra, GH",       img:"https://images.unsplash.com/photo-1764545973653-94c40d993495?w=120&q=80", want:"app router migration" }
    ]},
    "cooking":         { rate:10, learners:[
      {name:"Olivia Park",   loc:"Seoul, KR",       img:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80", want:"weeknight meals" },
      {name:"Theo Mendes",   loc:"São Paulo, BR",   img:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80", want:"knife skills" },
      {name:"Ada Bello",     loc:"Cape Town, ZA",   img:"https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=120&q=80", want:"pantry meals" }
    ]},
    "spanish":         { rate:15, learners:[
      {name:"Jamal Carter",  loc:"Atlanta, US",     img:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80", want:"conversational B1" },
      {name:"Bea Knaack",    loc:"Hamburg, DE",     img:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80", want:"travel survival" },
      {name:"Ren Watanabe",  loc:"Kyoto, JP",       img:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80", want:"reading Borges" }
    ]},
    "public-speaking": { rate:16, learners:[
      {name:"Claire Dubois", loc:"Paris, FR",       img:"https://images.unsplash.com/photo-1765776830139-72b2184dae5a?w=120&q=80", want:"wedding speech" },
      {name:"Ravi Shah",     loc:"Mumbai, IN",      img:"https://images.unsplash.com/photo-1758600587730-a11917c13b85?w=120&q=80", want:"keynote prep" },
      {name:"Sofia Ortiz",   loc:"Mexico City, MX", img:"https://images.unsplash.com/photo-1764545973653-94c40d993495?w=120&q=80", want:"investor pitch" }
    ]},
    "excel":           { rate:13, learners:[
      {name:"Pat Murphy",    loc:"Dublin, IE",      img:"https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=120&q=80", want:"pivot tables" },
      {name:"Yara Habib",    loc:"Beirut, LB",      img:"https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=120&q=80", want:"index/match" },
      {name:"Noah Black",    loc:"Auckland, NZ",    img:"https://images.unsplash.com/photo-1573497019940-1c28c88b4f3e?w=120&q=80", want:"data cleaning" }
    ]},
    "yoga":            { rate:12, learners:[
      {name:"Iris Andersen", loc:"Copenhagen, DK",  img:"https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=120&q=80", want:"morning flow" },
      {name:"Adesh Kumar",   loc:"Bangalore, IN",   img:"https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=120&q=80", want:"hip mobility" },
      {name:"Maya Reyes",    loc:"Manila, PH",      img:"https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=120&q=80", want:"breathwork" }
    ]}
  };

  const unlockOptions = {
    "photography":     [["Cooking",3,30],["Guitar",2,28],["Spanish",2,30]],
    "guitar":          [["Cooking",4,40],["Photography",3,36],["Yoga",3,36]],
    "react":           [["Photography",4,48],["Guitar",3,42],["Cooking",5,50]],
    "cooking":         [["Photography",2,24],["Yoga",2,24],["Spanish",2,30]],
    "spanish":         [["Cooking",4,40],["Yoga",3,36],["Photography",3,36]],
    "public-speaking": [["React",2,36],["Spanish",3,45],["Photography",4,48]],
    "excel":           [["Cooking",3,30],["Yoga",3,36],["Photography",3,36]],
    "yoga":            [["Cooking",3,30],["Photography",3,36],["Public Speaking",2,32]]
  };

  function renderSwap(skillKey) {
    if (!swapMatches) return;
    const data = swapData[skillKey] || swapData["photography"];
    const skillLabel = skillKey.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    
    swapMatches.innerHTML = '<div class="hd">Learners waiting for this skill</div>' + data.learners.map((l, i) =>
      `<div class="swap-match" style="animation-delay:${i*0.06}s">
        <img src="${l.img}" alt="">
        <div class="info">
          <div class="who">${l.name}</div>
          <div class="want">${l.loc} · wants <b>${l.want}</b></div>
        </div>
        <div class="cr">+${data.rate}<span class="u">CR</span></div>
      </div>`
    ).join('');

    const earn = data.rate * 3;
    if (swapEarn) {
      animateNum(swapEarn, earn, 'CREDITS');
    }
    if (swapDesc) {
      swapDesc.innerHTML = `3 learners enrol in your ${skillLabel} course`;
    }

    const opts = unlockOptions[skillKey] || unlockOptions["photography"];
    const u1 = document.getElementById('unlock1');
    const u2 = document.getElementById('unlock2');
    const u3 = document.getElementById('unlock3');
    if (u1) u1.innerHTML = `<span>· A ${opts[0][0]} course</span><span>${opts[0][2]}cr</span>`;
    if (u2) u2.innerHTML = `<span>· A ${opts[1][0]} course</span><span>${opts[1][2]}cr</span>`;
    if (u3) u3.innerHTML = `<span>· A ${opts[2][0]} course</span><span>${opts[2][2]}cr</span>`;
  }

  function animateNum(el, target, suffix) {
    let t0 = performance.now(), dur = 600;
    function step(t) {
      const p = Math.min(1, (t - t0) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      const v = Math.floor(target * eased);
      el.innerHTML = `${v}<small>${suffix}</small>`;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  // Swap Suggest Buttons click (cache chip list once)
  const swapChips = document.querySelectorAll('#swapSuggest .swap-chip');
  swapChips.forEach(b => {
    b.addEventListener('click', () => {
      swapChips.forEach(x => x.classList.remove('active'));
      b.classList.add('active');
      const skill = b.dataset.skill;
      if (swapInput) {
        swapInput.value = skill.replace(/-/g, ' ');
      }
      renderSwap(skill);
    });
  });

  // Swap Input field (debounced — avoid re-rendering matches on every keystroke)
  if (swapInput) {
    let swapDebounce;
    swapInput.addEventListener('input', (e) => {
      const v = e.target.value.toLowerCase().trim().replace(/\s+/g, '-');
      if (swapData[v]) {
        clearTimeout(swapDebounce);
        swapDebounce = setTimeout(() => {
          swapChips.forEach(x => x.classList.toggle('active', x.dataset.skill === v));
          renderSwap(v);
        }, 180);
      }
    });
  }

  renderSwap('photography');

  // ============ AUTH MODAL & LOGIC ============
  const modal = document.getElementById('auth-modal');
  
  const openModal = (tab = 'register') => {
    if (!modal) return;
    modal.classList.add('flex');
    document.body.classList.add('modal-open');
    
    // Set active tab
    const regTab = document.getElementById('tab-register-btn');
    const loginTab = document.getElementById('tab-login-btn');
    const regForm = document.getElementById('register-form');
    const loginForm = document.getElementById('login-form');
    
    if (tab === 'register') {
      regTab?.classList.add('active');
      loginTab?.classList.remove('active');
      regForm?.classList.remove('hidden');
      loginForm?.classList.add('hidden');
    } else {
      regTab?.classList.remove('active');
      loginTab?.classList.add('active');
      regForm?.classList.add('hidden');
      loginForm?.classList.remove('hidden');
    }
  };

  const closeModal = () => {
    if (!modal) return;
    modal.classList.remove('flex');
    document.body.classList.remove('modal-open');
  };

  // Open modal buttons
  document.getElementById('nav-signin-btn')?.addEventListener('click', () => openModal('login'));
  document.getElementById('nav-signup-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('hero-teach-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('market-join-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('projection-join-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('final-join-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('footer-signin-btn')?.addEventListener('click', () => openModal('login'));
  document.getElementById('footer-signup-btn')?.addEventListener('click', () => openModal('register'));
  document.getElementById('footer-teach-btn')?.addEventListener('click', () => openModal('register'));
  
  document.querySelectorAll('.landing-page .teacher-book-btn').forEach(btn => {
    btn.addEventListener('click', () => openModal('register'));
  });
  document.querySelectorAll('.landing-page .dash-teach-btn, .landing-page .dash-invite-btn').forEach(btn => {
    btn.addEventListener('click', () => openModal('register'));
  });

  // Close modal bindings
  document.getElementById('auth-modal-close')?.addEventListener('click', closeModal);
  document.getElementById('auth-modal-backdrop')?.addEventListener('click', closeModal);

  // Tab switcher
  document.querySelectorAll('#auth-modal .auth-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      document.querySelectorAll('#auth-modal .auth-tab').forEach(btn => btn.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById('register-form')?.classList.toggle('hidden', target !== 'register');
      document.getElementById('login-form')?.classList.toggle('hidden', target !== 'login');
    });
  });

  // Profile initializations
  async function initProfile() {
    try {
      const profile = await getProfile();
      if (profile && !profile.error) {
        store.set('user', profile);
        store.set('credits', profile.credits || 0);
      }
    } catch {
      // Token exists, dashboard will refetch profile.
    }
  }

  // ─── Referral disclosure: click to expand/collapse ───
  const refToggle = document.getElementById('ref-toggle');
  const refWrap = document.getElementById('ref-input-wrap');
  const refInput = document.getElementById('reg-referral');
  refToggle?.addEventListener('click', () => {
    const open = refToggle.classList.toggle('open');
    refWrap?.classList.toggle('open', open);
    if (open) setTimeout(() => refInput?.focus(), 200);
  });

  // Auto-expand if URL has ?ref=XXX and pre-fill it
  try {
    const refFromUrl = new URLSearchParams(window.location.search).get('ref');
    if (refFromUrl && refInput) {
      refInput.value = refFromUrl.toUpperCase();
      refToggle?.classList.add('open');
      refWrap?.classList.add('open');
    }
  } catch {}

  // Register form submit
  document.getElementById('register-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('register-btn');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = 'Creating...';
    try {
      const res = await register(
        document.getElementById('reg-name').value.trim(),
        document.getElementById('reg-email').value.trim(),
        document.getElementById('reg-password').value,
        document.getElementById('reg-referral')?.value.trim().toUpperCase() || ''
      );
      if (res.accessToken) {
        showToast('Account created. Welcome to SkillSwap+', 'success');
        closeModal();
        await initProfile();
        redirectByRole(res.user);
      } else {
        showToast(res.error || 'Registration failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Network error', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Create Account';
    }
  });

  // Login form submit
  document.getElementById('login-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('login-btn');
    if (!btn) return;
    btn.disabled = true;
    btn.textContent = 'Signing in...';
    try {
      const res = await login(
        document.getElementById('login-email').value.trim(),
        document.getElementById('login-password').value
      );
      if (res.accessToken) {
        showToast('Welcome back!', 'success');
        closeModal();
        await initProfile();
        redirectByRole(res.user);
      } else {
        showToast(res.error || 'Login failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Network error', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Sign In';
    }
  });

  // Google Sign In handler
  document.getElementById('google-btn')?.addEventListener('click', () => {
    const clientId = window.__GOOGLE_CLIENT_ID;
    if (!clientId || !window.google?.accounts?.id) {
      showToast('Google Sign-In is not available. Please sign in with email.', 'error');
      return;
    }

    window.google.accounts.id.initialize({
      client_id: clientId,
      callback: async (response) => {
        try {
          const res = await googleLogin(response.credential);
          if (res.accessToken) {
            showToast('Welcome!', 'success');
            closeModal();
            await initProfile();
            redirectByRole(res.user);
          } else {
            showToast(res.error || 'Google sign-in failed', 'error');
          }
        } catch (err) {
          showToast(err.message || 'Google sign-in failed', 'error');
        }
      }
    });
    window.google.accounts.id.prompt();
  });

  // Cleanup function
  return () => {
    document.body.style.background = '';
    window.removeEventListener('scroll', handleScroll);
    clearInterval(agoInterval);
    io.disconnect();
    anchorListeners.forEach(({ element, listener }) => {
      element.removeEventListener('click', listener);
    });
    document.body.classList.remove('modal-open');
  };
}
