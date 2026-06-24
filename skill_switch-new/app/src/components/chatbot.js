/* ═══════════════════════════════════════════
   SkillSwap+ — AI Chatbot Widget
   Gemini API integration with pattern fallback
   ═══════════════════════════════════════════ */

import { store } from '../state.js';

const BOT_NAME = 'SkillBot';
const BOT_AVATAR = '🤖';
const GEMINI_MODEL = 'gemini-2.0-flash';
const API_KEY_STORAGE = 'skillswap_gemini_key';

// ─── Gemini API Key Management ──────────────
function getApiKey() {
  return localStorage.getItem(API_KEY_STORAGE) || import.meta.env.VITE_GEMINI_API_KEY || '';
}

function setApiKey(key) {
  localStorage.setItem(API_KEY_STORAGE, key);
}

function clearApiKey() {
  localStorage.removeItem(API_KEY_STORAGE);
}

function hasApiKey() {
  return !!getApiKey();
}

// ─── Gemini API Integration ─────────────────
const SYSTEM_PROMPT = `You are SkillBot, the AI assistant for SkillSwap+, a peer-to-peer skill exchange platform.

Platform context:
- Users earn credits by teaching and spend credits to learn
- Sessions are live 1-on-1 video calls via Google Meet
- Users have profiles with skills, badges, XP levels
- The marketplace lets users browse and book mentors
- Assignments are given after sessions for practice

Your role:
- Help users navigate the platform
- Answer questions about credits, sessions, badges, etc.
- Be concise, friendly, and helpful
- Use markdown formatting (bold, lists) when useful
- Keep responses under 150 words unless the user needs detail`;

let conversationHistory = [];

async function callGemini(userMessage) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  // Build conversation with system context
  const contents = [];
  
  // Add system prompt as first user turn
  if (conversationHistory.length === 0) {
    contents.push({
      role: 'user',
      parts: [{ text: SYSTEM_PROMPT + '\n\nUser context: ' + getUserContext() }]
    });
    contents.push({
      role: 'model', 
      parts: [{ text: 'Understood! I\'m SkillBot, ready to help with SkillSwap+. How can I assist you?' }]
    });
  }

  // Add conversation history
  for (const msg of conversationHistory) {
    contents.push({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.text }]
    });
  }

  // Add current message
  contents.push({
    role: 'user',
    parts: [{ text: userMessage }]
  });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents,
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 500,
        topP: 0.9
      }
    })
  });

  if (!response.ok) {
    const errData = await response.json().catch(() => ({}));
    if (response.status === 400 || response.status === 403) {
      throw new Error('INVALID_KEY');
    }
    throw new Error(errData?.error?.message || `API error (${response.status})`);
  }

  const data = await response.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) throw new Error('Empty response from Gemini');

  // Update conversation history
  conversationHistory.push({ role: 'user', text: userMessage });
  conversationHistory.push({ role: 'model', text });

  return text;
}

function getUserContext() {
  const user = store.getUserSafe();
  const credits = store.get('credits') || 0;
  return `Name: ${user.name}, Credits: ${credits}, Level: ${user.level}, Tier: ${user.tier}`;
}

// ─── Pattern-Matching Fallback ──────────────
const responses = {
  greet: [
    `Hey there! 👋 I'm ${BOT_NAME}. How can I help you today?`,
    `Welcome! I'm here to help you navigate SkillSwap+. What would you like to know?`,
  ],
  credits: [
    `💰 **Credits** are the currency of SkillSwap+!\n\n• Start with **10 free credits** on signup\n• **Earn** by teaching sessions\n• **Spend** to book sessions\n\nYour current balance: **{credits} credits**`,
  ],
  booking: [
    `📅 **How to book a session:**\n\n1. Go to **Marketplace**\n2. Pick a mentor\n3. Click **"Book Now"**\n4. Select a time slot\n5. Confirm — credits are deducted\n\nYou'll see it in your **Dashboard** with a Google Meet link!`,
  ],
  badges: [
    `🏅 **Badge System:**\n\n• **Quick Learner** — 5 sessions in a week\n• **Community Contributor** — Help 10+ users\n• **Teaching Pro** — Host 25+ sessions\n• **Top Rated** — 4.8+ rating\n\nCheck your **Profile** to see progress!`,
  ],
  help: [
    `Here's what I can help with:\n\n• 💰 **"credits"** — How credits work\n• 📅 **"booking"** — How to book sessions\n• 🏅 **"badges"** — Badge system\n• 📚 **"sessions"** — About sessions\n• 🎓 **"teach"** — Start teaching\n\nOr just ask me anything!`,
  ],
  unknown: [
    `I'm not sure about that. Try asking about **credits**, **booking**, **badges**, or type **"help"** to see all topics!`,
  ]
};

function getPatternResponse(input) {
  const lower = input.toLowerCase().trim();
  const credits = store.get('credits') || 0;

  if (/^(hi|hello|hey|sup|yo)/i.test(lower)) return pick(responses.greet);
  if (/credit|balance|money|earn|spend/i.test(lower)) return pick(responses.credits).replace('{credits}', credits);
  if (/book|reserve|schedule|slot/i.test(lower)) return pick(responses.booking);
  if (/badge|achievement|reward/i.test(lower)) return pick(responses.badges);
  if (/help|what can|how to|guide/i.test(lower)) return pick(responses.help);
  return pick(responses.unknown);
}

function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }

function formatMessage(text) {
  return text
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// ─── State ──────────────────────────────────
let isOpen = false;

function hidePopup() {
  const popup = document.getElementById('chatbot-popup');
  if (popup) {
    popup.classList.remove('scale-100', 'opacity-100', 'pointer-events-auto', 'translate-y-0');
    popup.classList.add('scale-0', 'opacity-0', 'pointer-events-none', 'translate-y-2');
  }
}

// ─── Init ───────────────────────────────────
export function initChatbot() {
  if (document.getElementById('chatbot-widget')) return;

  const widget = document.createElement('div');
  widget.id = 'chatbot-widget';
  widget.innerHTML = `
    <!-- Floating Button & Popup Group -->
    <div class="fixed bottom-6 right-6 z-[9999] flex flex-col items-end">
      <!-- Inbox Message Popup -->
      <div id="chatbot-popup" class="mb-3 bg-surface border border-ink-black/10 p-3.5 rounded-xl shadow-xl shadow-ink-black/10 flex items-center gap-3 transition-all duration-300 scale-0 opacity-0 translate-y-2 pointer-events-none cursor-pointer">
        <div class="flex items-center gap-2.5">
          <span class="relative flex h-2 w-2">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-rust-accent opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2 w-2 bg-rust-accent"></span>
          </span>
          <span class="font-semibold text-xs text-ink-black font-body-md">Hi! Need help? 💬</span>
        </div>
        <button id="chatbot-popup-close" class="text-ink-black/40 hover:text-ink-black ml-1 text-xs font-bold pointer-events-auto transition-colors" aria-label="Dismiss">✕</button>
      </div>

      <!-- Floating Button -->
      <button id="chatbot-toggle" class="w-14 h-14 bg-rust-accent text-paper-base rounded-full shadow-lg shadow-rust-accent/20 flex items-center justify-center hover:scale-105 hover:bg-rust-accent/90 active:scale-95 transition-all duration-200" aria-label="Open AI Chat">
        <span class="material-symbols-outlined text-2xl" id="chatbot-icon">smart_toy</span>
      </button>
    </div>

    <!-- Chat Window -->
    <div id="chatbot-window" class="fixed bottom-24 right-6 w-[350px] h-[500px] bg-surface rounded-2xl shadow-2xl shadow-ink-black/15 z-[9999] flex flex-col overflow-hidden border border-ink-black/10 transition-all duration-300 scale-0 origin-bottom-right opacity-0">
      <!-- Header -->
      <div class="bg-rust-accent px-5 py-4 flex items-center gap-3 border-b border-ink-black/10">
        <div class="w-9 h-9 rounded-full bg-paper-base flex items-center justify-center text-base shadow-sm">${BOT_AVATAR}</div>
        <div class="flex-1">
          <h4 class="text-paper-base font-headline-sm text-base tracking-wide font-bold">${BOT_NAME}</h4>
          <div class="flex items-center gap-1.5 mt-0.5">
            <span class="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse"></span>
            <span class="text-paper-base/70 text-[9px] font-label-md tracking-wider uppercase" id="chatbot-mode-label">${hasApiKey() ? 'Gemini AI' : 'Pattern mode'}</span>
          </div>
        </div>
        <button id="chatbot-close" class="text-paper-base/70 hover:text-paper-base transition-colors p-1">
          <span class="material-symbols-outlined text-lg">close</span>
        </button>
      </div>

      <!-- Messages -->
      <div id="chatbot-messages" class="flex-1 overflow-y-auto p-5 space-y-4 bg-surface" style="scroll-behavior:smooth"></div>

      <!-- Quick Actions -->
      <div class="px-5 pb-4 flex flex-wrap gap-2 bg-surface" id="chatbot-quick-actions">
        <button class="quick-action-btn text-[10px] font-medium bg-paper-base border border-ink-black/10 text-ink-black px-3 py-1.5 rounded-full hover:bg-rust-accent hover:text-paper-base transition-all active:scale-95 shadow-sm" data-msg="How do credits work?">💰 Credits</button>
        <button class="quick-action-btn text-[10px] font-medium bg-paper-base border border-ink-black/10 text-ink-black px-3 py-1.5 rounded-full hover:bg-rust-accent hover:text-paper-base transition-all active:scale-95 shadow-sm" data-msg="How do I book a session?">📅 Booking</button>
        <button class="quick-action-btn text-[10px] font-medium bg-paper-base border border-ink-black/10 text-ink-black px-3 py-1.5 rounded-full hover:bg-rust-accent hover:text-paper-base transition-all active:scale-95 shadow-sm" data-msg="Tell me about badges">🏅 Badges</button>
      </div>

      <!-- Input -->
      <div class="p-4 border-t border-ink-black/10 bg-paper-base">
        <form id="chatbot-form" class="flex items-center gap-2">
          <input id="chatbot-input" class="flex-1 px-4 py-2.5 bg-white border border-ink-black/15 rounded-full text-sm focus:outline-none focus:ring-1 focus:ring-rust-accent placeholder:text-ink-black/30" placeholder="Ask me anything..." autocomplete="off" />
          <button type="submit" class="w-10 h-10 bg-rust-accent text-paper-base rounded-full flex items-center justify-center hover:bg-rust-accent/90 active:scale-95 transition-all shrink-0 shadow-md shadow-rust-accent/10">
            <span class="material-symbols-outlined text-sm">send</span>
          </button>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(widget);

  // Welcome message
  addBotMessage(pick(responses.greet));

  // Welcome popup delay
  setTimeout(() => {
    const popup = document.getElementById('chatbot-popup');
    const dismissed = sessionStorage.getItem('skillswap_chat_popup_dismissed') === 'true';
    if (popup && !isOpen && !dismissed) {
      popup.classList.remove('scale-0', 'opacity-0', 'pointer-events-none', 'translate-y-2');
      popup.classList.add('scale-100', 'opacity-100', 'pointer-events-auto', 'translate-y-0');
    }
  }, 1500);

  // ─── Event Listeners ────────────────────
  document.getElementById('chatbot-toggle').addEventListener('click', toggleChat);
  document.getElementById('chatbot-close').addEventListener('click', toggleChat);

  // Welcome popup interaction
  const popup = document.getElementById('chatbot-popup');
  if (popup) {
    popup.addEventListener('click', (e) => {
      if (e.target.id === 'chatbot-popup-close') return;
      toggleChat();
    });
  }

  const popupClose = document.getElementById('chatbot-popup-close');
  if (popupClose) {
    popupClose.addEventListener('click', (e) => {
      e.stopPropagation();
      hidePopup();
      sessionStorage.setItem('skillswap_chat_popup_dismissed', 'true');
    });
  }

  document.getElementById('chatbot-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = document.getElementById('chatbot-input');
    const msg = input.value.trim();
    if (!msg) return;
    input.value = '';
    handleUserMessage(msg);
  });

  document.querySelectorAll('.quick-action-btn').forEach(btn => {
    btn.addEventListener('click', () => handleUserMessage(btn.dataset.msg));
  });
}

function toggleChat() {
  const chatWindow = document.getElementById('chatbot-window');
  const icon = document.getElementById('chatbot-icon');
  isOpen = !isOpen;

  if (isOpen) {
    chatWindow.classList.remove('scale-0', 'opacity-0');
    chatWindow.classList.add('scale-100', 'opacity-100');
    icon.textContent = 'close';
    document.getElementById('chatbot-input')?.focus();
    hidePopup();
  } else {
    chatWindow.classList.remove('scale-100', 'opacity-100');
    chatWindow.classList.add('scale-0', 'opacity-0');
    icon.textContent = 'smart_toy';
  }
}

async function handleUserMessage(text) {
  addUserMessage(text);

  if (hasApiKey()) {
    // ─── Gemini AI Mode ───────────────────
    const typingEl = showTypingIndicator();

    try {
      const reply = await callGemini(text);
      typingEl?.remove();
      if (reply) {
        addBotMessage(reply);
      } else {
        addBotMessage(getPatternResponse(text));
      }
    } catch (err) {
      typingEl?.remove();
      // Silent graceful fallback to pattern matching on quota/rate-limit/network issues
      addBotMessage(getPatternResponse(text));
    }
  } else {
    // ─── Pattern Matching Fallback ────────
    const typingEl = showTypingIndicator();
    setTimeout(() => {
      typingEl?.remove();
      addBotMessage(getPatternResponse(text));
    }, 400 + Math.random() * 400);
  }
}

function addUserMessage(text) {
  const container = document.getElementById('chatbot-messages');
  if (!container) return;

  const msgEl = document.createElement('div');
  msgEl.className = 'flex justify-end';
  msgEl.innerHTML = `
    <div class="max-w-[85%] bg-rust-accent text-paper-base px-4 py-2.5 rounded-2xl rounded-tr-none shadow-md shadow-rust-accent/10">
      <p class="text-sm leading-relaxed font-body-md">${escapeHtml(text)}</p>
    </div>
  `;
  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
}

function addBotMessage(text) {
  const container = document.getElementById('chatbot-messages');
  if (!container) return;

  const msgEl = document.createElement('div');
  msgEl.className = 'flex gap-2.5';
  msgEl.innerHTML = `
    <div class="w-8 h-8 rounded-full bg-paper-base border border-ink-black/5 flex items-center justify-center shrink-0 text-sm shadow-sm">${BOT_AVATAR}</div>
    <div class="max-w-[85%] bg-surface-container-high text-ink-black px-4 py-2.5 rounded-2xl rounded-tl-none border border-ink-black/5 shadow-sm">
      <p class="text-sm text-ink-black leading-relaxed font-body-md">${formatMessage(text)}</p>
    </div>
  `;
  container.appendChild(msgEl);
  container.scrollTop = container.scrollHeight;
}

function showTypingIndicator() {
  const container = document.getElementById('chatbot-messages');
  if (!container) return null;

  const el = document.createElement('div');
  el.className = 'flex gap-2.5 chatbot-typing';
  el.innerHTML = `
    <div class="w-8 h-8 rounded-full bg-paper-base border border-ink-black/5 flex items-center justify-center shrink-0 text-sm shadow-sm">${BOT_AVATAR}</div>
    <div class="bg-surface-container-high px-4 py-3.5 rounded-2xl rounded-tl-none border border-ink-black/5 shadow-sm flex items-center gap-1.5">
      <span class="w-1.5 h-1.5 bg-ink-black/60 rounded-full animate-bounce" style="animation-delay:0ms"></span>
      <span class="w-1.5 h-1.5 bg-ink-black/60 rounded-full animate-bounce" style="animation-delay:150ms"></span>
      <span class="w-1.5 h-1.5 bg-ink-black/60 rounded-full animate-bounce" style="animation-delay:300ms"></span>
    </div>
  `;
  container.appendChild(el);
  container.scrollTop = container.scrollHeight;
  return el;
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}
