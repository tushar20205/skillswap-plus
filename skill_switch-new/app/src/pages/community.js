/* ═══════════════════════════════════════════
   SkillSwap+ — Community Page
   ═══════════════════════════════════════════ */

import { getFooterHTML } from '../components/footer.js';
import { getCommunityPosts, createCommunityPost, togglePostVote, getPostComments, createPostComment, toggleCommentVote, deleteCommunityPost, getTopPerformers } from '../services/community.service.js';
import { showToast } from '../components/toast.js';
import { store } from '../state.js';

let activeCategory = '';
let currentPosts = [];
let currentPage = 1;
let totalPages = 1;
const POSTS_PER_PAGE = 5;

function escapeHTML(value = '') {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function timeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMins < 60) {
    return `${diffMins || 1}m ago`;
  } else if (diffHours < 24) {
    return `${diffHours}h ago`;
  } else {
    return `${diffDays}d ago`;
  }
}

function renderResponderAvatars(commentCount) {
  if (!commentCount) return '';
  const mocks = [
    { initials: 'SC', bg: 'bg-primary-fixed' },
    { initials: 'AR', bg: 'bg-secondary-fixed' },
    { initials: 'PS', bg: 'bg-tertiary-fixed' },
    { initials: 'MT', bg: 'bg-surface-variant' }
  ];
  const displayCount = Math.min(commentCount, 3);
  let html = '<div class="flex -space-x-2 overflow-hidden items-center">';
  for (let i = 0; i < displayCount; i++) {
    const mock = mocks[i % mocks.length];
    html += `<div class="w-7 h-7 rounded-full border border-ink-black ${mock.bg} flex items-center justify-center text-[9px] font-bold" style="font-family:'Oswald',sans-serif;">${mock.initials}</div>`;
  }
  if (commentCount > 3) {
    html += `<span class="text-[11px] font-bold pl-2 text-on-surface-variant">+${commentCount - 3}</span>`;
  }
  html += '</div>';
  return html;
}

const categoryDetails = {
  '': { title: 'All Communities', subtitle: 'Global practitioners network' },
  'General Discussion': { title: 'General Discussion', subtitle: 'General Q&A and networking' },
  'UI/UX Craft': { title: 'UI/UX Craft', subtitle: 'Design systems, Figma & user research' },
  'Frontend Masters': { title: 'Frontend Masters', subtitle: 'React, Vue, CSS & performance' },
  'Product Strategy': { title: 'Product Strategy', subtitle: 'Roadmapping, key metrics & business' },
  'Soft Skills': { title: 'Soft Skills', subtitle: 'Leadership, public speaking & teamwork' },
  'Career': { title: 'Career Growth', subtitle: 'Resume reviews & mock interviews' }
};

const PERFORMER_BG = ['bg-primary-fixed', 'bg-secondary-fixed', 'bg-tertiary-fixed', 'bg-surface-variant'];

export function renderCommunity(container) {
  const user = store.getUserSafe();

  container.innerHTML = `
    <style>
      @keyframes commRise { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: none; } }
      .discussion-card { animation: commRise .5s cubic-bezier(.16,1,.3,1) both; }
      #community-posts-feed .discussion-card:hover { transform: translateY(-3px); }
    </style>
    <div class="bg-surface text-ink-black font-body-md">
      <main class="w-full max-w-[1760px] mx-auto px-6 lg:px-10 py-10 flex flex-col gap-9">
        <!-- Page header -->
        <header class="flex flex-col md:flex-row md:items-end md:justify-between gap-5 border-b-2 border-ink-black pb-6">
          <div class="max-w-2xl">
            <p class="font-label-md text-label-md uppercase text-rust-accent font-bold mb-3 flex items-center gap-2"><span class="material-symbols-outlined text-[18px]">groups</span> The Commons</p>
            <h1 class="font-display-lg text-display-lg uppercase leading-[0.95]" style="font-family:'Oswald',sans-serif;">Connect with the<br class="hidden md:block"/> Community</h1>
            <p class="font-body-lg text-body-lg text-on-surface-variant mt-4 leading-relaxed">Share knowledge, showcase projects, and trade hard-won lessons with fellow practitioners across the SkillSwap+ network.</p>
          </div>
          <button class="bg-rust-accent text-paper-base border-2 border-ink-black px-7 py-4 font-headline-sm text-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all flex items-center justify-center gap-2 shrink-0" id="trigger-create-thread" style="font-family:'Oswald',sans-serif;">
            <span class="material-symbols-outlined text-2xl">edit_square</span>
            Start a Discussion
          </button>
        </header>

        <!-- 3-column reading layout -->
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">

          <!-- Left rail: categories -->
          <aside class="lg:col-span-3 lg:sticky lg:top-36 self-start flex flex-col gap-5">
            <div class="bg-paper-base border-2 border-ink-black shadow-hard">
              <div class="border-b-2 border-ink-black px-5 py-4">
                <p class="font-headline-sm text-headline-sm uppercase leading-none" style="font-family:'Oswald',sans-serif;">Channels</p>
              </div>
              <div class="p-3 flex flex-col gap-1.5" id="categories-list-container">
                ${[
                  { name: 'All', icon: 'tag' },
                  { name: 'General Discussion', icon: 'forum' },
                  { name: 'UI/UX Craft', icon: 'palette' },
                  { name: 'Frontend Masters', icon: 'code' },
                  { name: 'Product Strategy', icon: 'insights' },
                  { name: 'Soft Skills', icon: 'record_voice_over' },
                  { name: 'Career', icon: 'work' }
                ].map(cat => {
                  const isActive = (cat.name === 'All' && !activeCategory) || (activeCategory === cat.name);
                  return `
                    <button class="community-tab-btn w-full text-left font-label-lg text-label-lg uppercase border-2 px-4 py-3 flex items-center gap-3 transition-all ${isActive ? 'bg-ink-black text-paper-base border-ink-black' : 'bg-paper-base border-transparent hover:border-ink-black hover:bg-surface-variant'}" data-category="${cat.name === 'All' ? '' : cat.name}">
                      <span class="material-symbols-outlined text-[20px]">${cat.icon}</span>
                      <span class="leading-none">${cat.name}</span>
                    </button>
                  `;
                }).join('')}
              </div>
            </div>
          </aside>

          <!-- Center: feed -->
          <section class="lg:col-span-6 flex flex-col gap-6">
            <!-- Composer bar -->
            <button class="bg-paper-base border-2 border-ink-black shadow-hard-sm p-4 flex items-center gap-4 text-left hover:shadow-hard hover:-translate-y-0.5 transition-all w-full" id="quick-thread-bar">
              <span class="w-11 h-11 rounded-full border-2 border-ink-black bg-primary-fixed grid place-items-center font-bold shrink-0" style="font-family:'Oswald',sans-serif;">${(user?.name || 'You').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}</span>
              <span class="text-on-surface-variant font-body-md text-body-md flex-grow">Share something with the community…</span>
              <span class="hidden sm:flex items-center gap-1.5 bg-rust-accent text-paper-base border-2 border-ink-black px-4 py-2 font-label-md text-label-md uppercase font-bold shrink-0"><span class="material-symbols-outlined text-[18px]">add</span> Post</span>
            </button>

            <!-- Feed -->
            <div class="flex flex-col gap-6" id="community-posts-feed">
              <div class="text-center py-12 text-on-surface-variant font-label-lg bg-paper-base border-2 border-ink-black">Loading discussions…</div>
            </div>

            <div id="community-pagination" class="flex items-center justify-center gap-1.5 py-4"></div>
          </section>

          <!-- Right rail: channel info + leaderboard -->
          <aside class="lg:col-span-3 lg:sticky lg:top-36 self-start flex flex-col gap-5">
            <div class="bg-tertiary-fixed border-2 border-ink-black shadow-hard p-5">
              <p class="font-label-md text-[10px] uppercase font-bold text-rust-accent mb-2">You're viewing</p>
              <h3 class="font-headline-sm text-headline-sm uppercase leading-tight" style="font-family:'Oswald',sans-serif;" id="rs-category-title">All Communities</h3>
              <p class="text-body-md text-on-surface-variant mt-1.5 leading-relaxed" id="rs-category-subtitle">Global practitioners network</p>
            </div>

            <div class="bg-paper-base border-2 border-ink-black shadow-hard overflow-hidden">
              <div class="bg-ink-black text-paper-base px-5 py-4 flex items-center gap-2.5">
                <span class="material-symbols-outlined text-rust-accent text-[22px]" style="font-variation-settings:'FILL' 1;">emoji_events</span>
                <div>
                  <h3 class="font-headline-sm text-headline-sm uppercase leading-none" style="font-family:'Oswald',sans-serif;">Top Performers</h3>
                  <p class="text-[10px] uppercase font-bold text-paper-base/60 mt-1">By community upvotes</p>
                </div>
              </div>
              <div class="divide-y-2 divide-ink-black/5" id="rs-performers-list">
                <div class="p-5 text-center text-on-surface-variant font-label-md">Loading…</div>
              </div>
            </div>
          </aside>

        </div>
      </main>

      <!-- Create Thread Modal -->
      <div id="create-thread-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-ink-black/80 backdrop-blur-sm">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard w-full max-w-lg p-6 space-y-6">
          <div class="flex items-center justify-between border-b-2 border-ink-black pb-3">
            <h3 class="font-headline-sm text-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">Start a Discussion</h3>
            <button id="close-create-thread" class="w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-container grid place-items-center">
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>
          <form id="create-post-form" class="space-y-4">
            <div class="space-y-1">
              <label class="font-label-md text-ink-black uppercase block font-bold">Category</label>
              <select class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md" id="cp-category">
                <option value="General Discussion">General Discussion</option>
                <option value="UI/UX Craft">UI/UX Craft</option>
                <option value="Frontend Masters">Frontend Masters</option>
                <option value="Product Strategy">Product Strategy</option>
                <option value="Soft Skills">Soft Skills</option>
                <option value="Career">Career</option>
              </select>
            </div>
            <div class="space-y-1">
              <label class="font-label-md text-ink-black uppercase block font-bold">Title</label>
              <input class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="Keep it concise..." required type="text" id="cp-title" />
            </div>
            <div class="space-y-1">
              <label class="font-label-md text-ink-black uppercase block font-bold">Body Content</label>
              <textarea class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="Describe your topic..." required rows="4" id="cp-body"></textarea>
            </div>
            <div class="space-y-1">
              <label class="font-label-md text-ink-black uppercase block font-bold">Tags (comma separated)</label>
              <input class="w-full bg-paper-base border-2 border-ink-black p-3 font-body-md focus:border-rust-accent focus:outline-none" placeholder="figma, react, careers" type="text" id="cp-tags" />
            </div>
            <button type="submit" class="bg-rust-accent text-paper-base border-2 border-ink-black w-full py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">Publish Discussion</button>
          </form>
        </div>
      </div>

      <!-- Discussion Detail Modal -->
      <div id="community-detail-modal" class="fixed inset-0 z-50 hidden items-center justify-center p-4 bg-ink-black/80 backdrop-blur-sm">
        <div class="bg-paper-base border-2 border-ink-black shadow-hard w-full max-w-4xl max-h-[88vh] overflow-hidden flex flex-col">
          <div class="p-5 border-b-2 border-ink-black flex items-start justify-between gap-4">
            <div>
              <span id="detail-post-category" class="inline-flex bg-tertiary-fixed border border-ink-black px-2 py-0.5 font-label-md text-[10px] uppercase font-bold mb-2"></span>
              <h2 id="detail-post-title" class="font-headline-md text-headline-md uppercase leading-tight" style="font-family:'Oswald',sans-serif;"></h2>
            </div>
            <button id="community-detail-close" class="w-10 h-10 border-2 border-ink-black bg-paper-base hover:bg-surface-container grid place-items-center shrink-0" aria-label="Close discussion">
              <span class="material-symbols-outlined">close</span>
            </button>
          </div>
          <div class="overflow-y-auto p-6 space-y-6">
            <div class="space-y-4">
              <div class="flex items-center gap-3">
                <div id="detail-author-avatar" class="w-10 h-10 rounded-full border-2 border-ink-black bg-primary-fixed flex items-center justify-center text-label-md font-bold" style="font-family:'Oswald',sans-serif;"></div>
                <div>
                  <p id="detail-author-name" class="font-label-lg text-label-lg uppercase font-bold"></p>
                  <p id="detail-post-meta" class="text-body-sm text-on-surface-variant"></p>
                </div>
              </div>
              <p id="detail-post-body" class="text-body-lg text-ink-black leading-relaxed whitespace-pre-wrap"></p>
              <div id="detail-post-tags" class="flex flex-wrap gap-2"></div>
            </div>

            <div class="border-t-2 border-ink-black pt-6 space-y-4">
              <div class="flex items-center justify-between gap-4">
                <h3 class="font-headline-sm text-headline-sm uppercase" style="font-family:'Oswald',sans-serif;">Discussion Thread</h3>
                <span id="detail-comment-count" class="font-label-md text-label-md uppercase text-on-surface-variant"></span>
              </div>
              <div id="community-comments-list" class="space-y-3">
                <div class="text-on-surface-variant">Loading comments...</div>
              </div>
            </div>

            <form id="community-comment-form" class="border-t-2 border-ink-black pt-6 space-y-3">
              <label class="font-label-md text-ink-black uppercase block font-bold">Add a thoughtful reply</label>
              <textarea id="community-comment-body" class="w-full bg-paper-base border-2 border-ink-black p-4 font-body-md focus:border-rust-accent focus:outline-none" rows="4" placeholder="Share a useful answer, resource, or follow-up..." required></textarea>
              <div class="flex justify-end">
                <button type="submit" class="bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-3 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" style="font-family:'Oswald',sans-serif;">Post Reply</button>
              </div>
            </form>
          </div>
        </div>
      </div>
      ${getFooterHTML()}
    </div>
  `;

  let selectedPostId = null;
  const detailModal = document.getElementById('community-detail-modal');
  const createModal = document.getElementById('create-thread-modal');
  
  const closeDetail = () => {
    detailModal?.classList.add('hidden');
    detailModal?.classList.remove('flex');
    selectedPostId = null;
  };

  const openCreateModal = () => {
    createModal?.classList.remove('hidden');
    createModal?.classList.add('flex');
  };

  const closeCreateModal = () => {
    createModal?.classList.add('hidden');
    createModal?.classList.remove('flex');
  };

  document.getElementById('community-detail-close')?.addEventListener('click', closeDetail);
  detailModal?.addEventListener('click', (e) => {
    if (e.target === detailModal) closeDetail();
  });

  document.getElementById('trigger-create-thread')?.addEventListener('click', openCreateModal);
  document.getElementById('quick-thread-bar')?.addEventListener('click', openCreateModal);
  document.getElementById('close-create-thread')?.addEventListener('click', closeCreateModal);
  createModal?.addEventListener('click', (e) => {
    if (e.target === createModal) closeCreateModal();
  });

  // Bookmark functions
  function getBookmarks() {
    try {
      return JSON.parse(localStorage.getItem('community_bookmarks')) || [];
    } catch {
      return [];
    }
  }

  function toggleBookmark(postId) {
    let bookmarks = getBookmarks();
    if (bookmarks.includes(postId)) {
      bookmarks = bookmarks.filter(id => id !== postId);
      showToast('Discussion removed from bookmarks', 'success');
    } else {
      bookmarks.push(postId);
      showToast('Discussion added to bookmarks', 'success');
    }
    localStorage.setItem('community_bookmarks', JSON.stringify(bookmarks));
  }

  function renderComment(comment) {
    const initials = comment.author?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
    return `
      <article class="border-2 border-ink-black bg-surface-bright p-4 space-y-3">
        <div class="flex items-start justify-between gap-3">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-full border-2 border-ink-black bg-primary-fixed flex items-center justify-center text-[10px] font-bold" style="font-family:'Oswald',sans-serif;">${initials}</div>
            <div>
              <p class="font-label-lg text-label-lg uppercase font-bold">${escapeHTML(comment.author?.name || 'Community member')}</p>
              <p class="text-body-sm text-on-surface-variant">${new Date(comment.createdAt).toLocaleString()}</p>
            </div>
          </div>
          <button class="vote-comment-btn flex items-center gap-1 hover:text-rust-accent font-label-md" data-id="${comment._id}">
            <span class="material-symbols-outlined text-[18px]">thumb_up</span>
            <span>${comment.upvoteCount || 0}</span>
          </button>
        </div>
        <p class="text-body-md text-ink-black leading-relaxed whitespace-pre-wrap">${escapeHTML(comment.body)}</p>
        ${(comment.replies || []).length ? `
          <div class="pl-4 border-l-2 border-ink-black/20 space-y-2">
            ${comment.replies.map(reply => renderComment(reply)).join('')}
          </div>
        ` : ''}
      </article>
    `;
  }

  async function loadComments(postId) {
    const list = document.getElementById('community-comments-list');
    const count = document.getElementById('detail-comment-count');
    if (!list) return;
    list.innerHTML = '<div class="text-on-surface-variant">Loading comments...</div>';

    try {
      const res = await getPostComments(postId);
      const comments = res?.comments || [];
      if (count) count.textContent = `${res?.pagination?.total || comments.length} replies`;

      if (!comments.length) {
        list.innerHTML = `
          <div class="border-dashed border-2 border-ink-black p-8 text-center text-on-surface-variant bg-surface">
            No replies yet. Add the first useful answer.
          </div>
        `;
        return;
      }

      list.innerHTML = comments.map(renderComment).join('');
      list.querySelectorAll('.vote-comment-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
          try {
            await toggleCommentVote(btn.getAttribute('data-id'));
            loadComments(postId);
            loadTopPerformers();
          } catch (err) {
            showToast(err.message || 'Failed to vote on comment', 'error');
          }
        });
      });
    } catch (err) {
      list.innerHTML = `<div class="text-rust-accent">Failed to load comments: ${escapeHTML(err.message)}</div>`;
    }
  }

  async function openDiscussion(postId) {
    const post = currentPosts.find(item => String(item._id) === String(postId));
    if (!post || !detailModal) return;

    selectedPostId = postId;
    const initials = post.author?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';

    document.getElementById('detail-post-category').textContent = post.category || 'Discussion';
    document.getElementById('detail-post-title').textContent = post.title || 'Community Discussion';
    document.getElementById('detail-post-body').textContent = post.body || '';
    document.getElementById('detail-author-avatar').textContent = initials;
    document.getElementById('detail-author-name').textContent = post.author?.name || 'Practitioner';
    document.getElementById('detail-post-meta').textContent = `${new Date(post.createdAt).toLocaleString()} - ${post.upvoteCount || 0} upvotes`;
    document.getElementById('detail-post-tags').innerHTML = (post.tags || [])
      .map(tag => `<span class="bg-surface-variant/40 text-label-md font-label-md border border-ink-black/20 px-2 py-0.5 uppercase">${escapeHTML(tag)}</span>`)
      .join('');

    detailModal.classList.remove('hidden');
    detailModal.classList.add('flex');
    await loadComments(postId);
  }

  document.getElementById('community-comment-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!selectedPostId) return;

    const textarea = document.getElementById('community-comment-body');
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'POSTING...';

    try {
      await createPostComment(selectedPostId, { body: textarea.value });
      textarea.value = '';
      showToast('Reply posted successfully!', 'success');
      await loadComments(selectedPostId);
      loadPosts();
    } catch (err) {
      showToast(err.message || 'Failed to post reply', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Post Reply';
    }
  });

  // Render a single post card — readable, editorial style
  function renderPostCard(post, isFeatured = false, idx = 0) {
    const authorInitials = post.author?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'U';
    const upvotes = post.upvoteCount || 0;
    const commentsCount = post.commentCount || 0;
    const isBookmarked = getBookmarks().includes(post._id);
    const isOwner = user?._id && (String(post.author?._id) === String(user._id));
    const delay = `style="animation-delay:${Math.min(idx, 6) * 60}ms"`;

    const titleSize = isFeatured ? 'text-headline-md' : 'text-headline-sm';
    const bodyClamp = isFeatured ? 'line-clamp-3' : 'line-clamp-2';
    const avatarSize = isFeatured ? 'w-12 h-12' : 'w-11 h-11';

    return `
      <article class="discussion-card bg-paper-base border-2 border-ink-black shadow-hard p-6 md:p-7 flex flex-col gap-4 transition-transform ${isFeatured ? 'border-l-[6px] border-l-rust-accent' : ''}" ${delay}>
        <!-- Header -->
        <div class="flex items-start justify-between gap-4">
          <div class="flex items-center gap-3.5 min-w-0">
            <div class="${avatarSize} rounded-full border-2 border-ink-black bg-primary-fixed flex items-center justify-center text-label-lg font-bold shrink-0" style="font-family:'Oswald',sans-serif;">${authorInitials}</div>
            <div class="min-w-0">
              <h4 class="font-label-lg text-label-lg uppercase leading-tight font-bold truncate">${escapeHTML(post.author?.name || 'Practitioner')}</h4>
              <p class="text-body-sm text-on-surface-variant mt-0.5">${timeAgo(post.createdAt)}</p>
            </div>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${isFeatured ? `<span class="text-[10px] uppercase bg-rust-accent text-paper-base border border-ink-black px-2.5 py-1 font-bold tracking-wide">Featured</span>` : ''}
            <span class="text-[11px] uppercase bg-secondary-fixed border border-ink-black px-2.5 py-1 font-bold tracking-wide">${escapeHTML(post.category)}</span>
            ${isOwner ? `<button class="delete-post-btn w-9 h-9 border-2 border-ink-black bg-paper-base hover:bg-rust-accent hover:text-paper-base grid place-items-center shrink-0 transition-all" data-id="${post._id}" aria-label="Delete post" title="Delete post"><span class="material-symbols-outlined text-[18px]">delete</span></button>` : ''}
          </div>
        </div>

        <!-- Body -->
        <div class="cursor-pointer open-discussion-trigger group" data-id="${post._id}">
          <h3 class="font-headline-md ${titleSize} uppercase font-bold leading-tight mb-2 group-hover:text-rust-accent transition-colors" style="font-family:'Oswald',sans-serif;">${escapeHTML(post.title)}</h3>
          <p class="text-body-md text-on-surface-variant ${bodyClamp} leading-relaxed">${escapeHTML(post.body)}</p>
        </div>

        ${(post.tags || []).length ? `
          <div class="flex flex-wrap gap-2">
            ${post.tags.slice(0, 4).map(tag => `<span class="bg-surface-variant/50 text-[11px] font-bold border border-ink-black/20 px-2.5 py-1 uppercase tracking-wide">#${escapeHTML(tag)}</span>`).join('')}
          </div>
        ` : ''}

        <!-- Footer -->
        <div class="flex justify-between items-center pt-4 border-t-2 border-ink-black/10 gap-4">
          <div class="flex items-center gap-2.5">
            <button class="vote-post-btn flex items-center gap-2 bg-paper-base hover:bg-rust-accent hover:text-paper-base border-2 border-ink-black px-3.5 py-2 transition-all font-bold" data-id="${post._id}" aria-label="Upvote post">
              <span class="material-symbols-outlined text-[20px]">thumb_up</span>
              <span class="text-body-md tabular-nums">${upvotes}</span>
            </button>
            <button class="open-discussion-btn flex items-center gap-2 bg-paper-base hover:bg-surface-variant border-2 border-ink-black px-3.5 py-2 transition-all font-bold" data-id="${post._id}">
              <span class="material-symbols-outlined text-[20px]">chat_bubble</span>
              <span class="text-body-md tabular-nums">${commentsCount}</span>
              <span class="hidden sm:inline font-label-md text-label-md uppercase">${commentsCount === 1 ? 'Reply' : 'Replies'}</span>
            </button>
          </div>
          <button class="bookmark-btn w-10 h-10 border-2 border-ink-black bg-paper-base hover:bg-surface-variant grid place-items-center shrink-0 transition-all" data-id="${post._id}" aria-label="Bookmark post">
            <span class="material-symbols-outlined text-[20px] select-none ${isBookmarked ? 'text-rust-accent' : ''}">${isBookmarked ? 'bookmark' : 'bookmark_border'}</span>
          </button>
        </div>
      </article>
    `;
  }

  // Render Google-style pagination
  function renderPagination() {
    const paginationEl = document.getElementById('community-pagination');
    if (!paginationEl) return;

    if (totalPages <= 1) {
      paginationEl.innerHTML = '';
      return;
    }

    let html = '';

    // Previous button
    html += `<button class="pagination-btn w-8 h-8 border-2 border-ink-black grid place-items-center text-[12px] font-bold uppercase transition-all ${currentPage === 1 ? 'bg-surface-variant/50 text-on-surface-variant/40 cursor-not-allowed' : 'bg-paper-base hover:bg-surface-variant cursor-pointer'}" data-page="${currentPage - 1}" ${currentPage === 1 ? 'disabled' : ''} style="font-family:'Oswald',sans-serif;" aria-label="Previous page"><span class="material-symbols-outlined text-[16px]">chevron_left</span></button>`;

    // Page numbers (Google-style: show up to 10 pages with ellipsis)
    const maxVisible = 10;
    let startPage = Math.max(1, currentPage - Math.floor(maxVisible / 2));
    let endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage < maxVisible - 1) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    if (startPage > 1) {
      html += `<button class="pagination-btn w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-variant grid place-items-center text-[12px] font-bold cursor-pointer transition-all" data-page="1" style="font-family:'Oswald',sans-serif;">1</button>`;
      if (startPage > 2) {
        html += `<span class="w-6 text-center text-on-surface-variant font-bold text-[12px]">…</span>`;
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      const isActive = i === currentPage;
      html += `<button class="pagination-btn w-8 h-8 border-2 border-ink-black grid place-items-center text-[12px] font-bold transition-all ${isActive ? 'bg-ink-black text-paper-base shadow-hard cursor-default' : 'bg-paper-base hover:bg-surface-variant cursor-pointer'}" data-page="${i}" style="font-family:'Oswald',sans-serif;" ${isActive ? 'aria-current="page"' : ''}>${i}</button>`;
    }

    if (endPage < totalPages) {
      if (endPage < totalPages - 1) {
        html += `<span class="w-6 text-center text-on-surface-variant font-bold text-[12px]">…</span>`;
      }
      html += `<button class="pagination-btn w-8 h-8 border-2 border-ink-black bg-paper-base hover:bg-surface-variant grid place-items-center text-[12px] font-bold cursor-pointer transition-all" data-page="${totalPages}" style="font-family:'Oswald',sans-serif;">${totalPages}</button>`;
    }

    // Next button
    html += `<button class="pagination-btn w-8 h-8 border-2 border-ink-black grid place-items-center text-[12px] font-bold uppercase transition-all ${currentPage === totalPages ? 'bg-surface-variant/50 text-on-surface-variant/40 cursor-not-allowed' : 'bg-paper-base hover:bg-surface-variant cursor-pointer'}" data-page="${currentPage + 1}" ${currentPage === totalPages ? 'disabled' : ''} style="font-family:'Oswald',sans-serif;" aria-label="Next page"><span class="material-symbols-outlined text-[16px]">chevron_right</span></button>`;

    paginationEl.innerHTML = html;

    // Attach pagination click listeners
    paginationEl.querySelectorAll('.pagination-btn:not([disabled])').forEach(btn => {
      btn.addEventListener('click', () => {
        const page = parseInt(btn.getAttribute('data-page'));
        if (page >= 1 && page <= totalPages && page !== currentPage) {
          currentPage = page;
          loadPosts();
          // Scroll feed into view
          document.getElementById('community-posts-feed')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
    });
  }

  // Fetch and render community posts
  async function loadPosts() {
    const feed = document.getElementById('community-posts-feed');
    if (!feed) return;

    try {
      const res = await getCommunityPosts({
        category: activeCategory,
        page: currentPage,
        limit: POSTS_PER_PAGE
      });
      const posts = res?.posts || [];
      const pagination = res?.pagination || {};
      currentPosts = posts;
      totalPages = pagination.pages || 1;
      currentPage = pagination.page || currentPage;

      if (posts.length > 0) {
        feed.innerHTML = posts.map((post, index) => {
          // First post on page 1 is featured
          const isFeatured = (index === 0 && currentPage === 1);
          return renderPostCard(post, isFeatured, index);
        }).join('');

        // Attach vote listeners
        feed.querySelectorAll('.vote-post-btn').forEach(btn => {
          btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            try {
              await togglePostVote(id);
              loadPosts();
              loadTopPerformers();
            } catch (err) {
              showToast(err.message || 'Failed to toggle vote', 'error');
            }
          });
        });

        // Open discussion triggers (body & button)
        feed.querySelectorAll('.open-discussion-trigger, .open-discussion-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            openDiscussion(btn.getAttribute('data-id'));
          });
        });

        // Bookmark triggers
        feed.querySelectorAll('.bookmark-btn').forEach(btn => {
          btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            toggleBookmark(id);
            const icon = btn.querySelector('.material-symbols-outlined');
            if (icon) {
              const bookmarked = getBookmarks().includes(id);
              icon.textContent = bookmarked ? 'bookmark' : 'bookmark_border';
            }
          });
        });

        // Delete triggers (only visible on own posts)
        feed.querySelectorAll('.delete-post-btn').forEach(btn => {
          btn.addEventListener('click', async (e) => {
            e.stopPropagation();
            const id = btn.getAttribute('data-id');
            const post = currentPosts.find(p => String(p._id) === String(id));
            const title = post?.title || 'this discussion';
            if (!confirm(`Delete "${title}"? This action cannot be undone.`)) return;

            btn.disabled = true;
            const icon = btn.querySelector('.material-symbols-outlined');
            if (icon) icon.textContent = 'hourglass_empty';

            try {
              await deleteCommunityPost(id);
              showToast('Discussion deleted successfully', 'success');
              loadPosts();
            } catch (err) {
              showToast(err.message || 'Failed to delete discussion', 'error');
              btn.disabled = false;
              if (icon) icon.textContent = 'delete';
            }
          });
        });
      } else {
        feed.innerHTML = `
          <div class="bg-paper-base border-dashed border-2 border-ink-black p-10 flex flex-col items-center justify-center text-center">
            <span class="material-symbols-outlined text-5xl text-ink-black/20 mb-4">forum</span>
            <p class="text-body-lg font-bold text-ink-black mb-2 uppercase" style="font-family:'Oswald',sans-serif;">No discussions here yet</p>
            <p class="text-body-md text-on-surface-variant max-w-sm mb-4">Be the first to start a conversation in this category!</p>
            <button class="bg-rust-accent text-paper-base border-2 border-ink-black px-6 py-2.5 font-headline-sm uppercase shadow-hard hover:translate-x-0.5 hover:translate-y-0.5 hover:shadow-none transition-all" id="empty-state-start-btn" style="font-family:'Oswald',sans-serif;">Start Thread</button>
          </div>
        `;
        document.getElementById('empty-state-start-btn')?.addEventListener('click', openCreateModal);
      }

      // Render pagination
      renderPagination();
    } catch (e) {
      feed.innerHTML = `
        <div class="text-center py-8 text-rust-accent font-label-lg bg-paper-base border-2 border-ink-black">Failed to retrieve discussions: ${e.message}</div>
      `;
    }
  }

  function updateRightSidebar() {
    const details = categoryDetails[activeCategory] || categoryDetails[''];
    document.getElementById('rs-category-title').textContent = details.title;
    document.getElementById('rs-category-subtitle').textContent = details.subtitle;
  }

  // Real Top Performers — ranked by community upvotes (posts + comments).
  async function loadTopPerformers() {
    const listEl = document.getElementById('rs-performers-list');
    if (!listEl) return;

    try {
      const performers = await getTopPerformers(8);

      if (!performers.length) {
        listEl.innerHTML = `<div class="p-6 text-center text-on-surface-variant font-label-md">No upvotes yet — be the first to earn one.</div>`;
        return;
      }

      const medal = ['🥇', '🥈', '🥉'];
      listEl.innerHTML = performers.map((p, i) => {
        const init = (p.name || '?').split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
        const bg = PERFORMER_BG[i % PERFORMER_BG.length];
        const rank = medal[i] || `<span class="font-bold text-on-surface-variant">${i + 1}</span>`;
        const roleBadge = p.role === 'mentor'
          ? '<span class="text-[9px] uppercase font-bold bg-rust-accent text-paper-base px-1.5 py-0.5 border border-ink-black shrink-0">Mentor</span>'
          : p.role === 'admin'
          ? '<span class="text-[9px] uppercase font-bold bg-ink-black text-paper-base px-1.5 py-0.5 border border-ink-black shrink-0">Admin</span>'
          : '';
        const avatar = p.profilePicture
          ? `<img src="${escapeHTML(p.profilePicture)}" alt="" class="w-10 h-10 rounded-full border-2 border-ink-black object-cover shrink-0" />`
          : `<div class="w-10 h-10 rounded-full border-2 border-ink-black ${bg} flex items-center justify-center text-[12px] font-bold shrink-0" style="font-family:'Oswald',sans-serif;">${init}</div>`;
        return `
          <div class="px-4 py-3.5 flex items-center gap-3 hover:bg-surface-bright transition-colors">
            <div class="w-6 text-center text-[16px] shrink-0">${rank}</div>
            ${avatar}
            <div class="min-w-0 flex-grow">
              <div class="flex items-center gap-1.5">
                <p class="font-label-lg text-label-lg uppercase font-bold leading-none truncate">${escapeHTML(p.name)}</p>
                ${roleBadge}
              </div>
              <p class="text-body-sm text-on-surface-variant mt-1">${p.posts} posts · ${p.answers} replies</p>
            </div>
            <div class="flex items-center gap-1 text-rust-accent shrink-0">
              <span class="material-symbols-outlined text-[18px]">thumb_up</span>
              <span class="font-bold text-body-md tabular-nums">${p.upvotes}</span>
            </div>
          </div>`;
      }).join('');
    } catch (e) {
      listEl.innerHTML = `<div class="p-4 text-center text-rust-accent font-label-md">Failed to load leaderboard</div>`;
    }
  }

  // Handle post creation submission
  document.getElementById('create-post-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type="submit"]');
    btn.disabled = true;
    btn.textContent = 'PUBLISHING...';

    const tagsVal = document.getElementById('cp-tags').value;

    try {
      await createCommunityPost({
        title: document.getElementById('cp-title').value,
        body: document.getElementById('cp-body').value,
        category: document.getElementById('cp-category').value,
        tags: tagsVal ? tagsVal.split(',').map(t => t.trim().toLowerCase()).filter(Boolean) : []
      });

      showToast('Discussion published successfully!', 'success');
      document.getElementById('create-post-form').reset();
      closeCreateModal();
      loadPosts();
    } catch (err) {
      showToast(err.message || 'Failed to publish post', 'error');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Publish Discussion';
    }
  });

  // Handle tab filter clicks
  const ACTIVE_TAB = ['bg-ink-black', 'text-paper-base', 'border-ink-black'];
  const INACTIVE_TAB = ['bg-paper-base', 'border-transparent', 'hover:border-ink-black', 'hover:bg-surface-variant'];
  container.querySelectorAll('.community-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      container.querySelectorAll('.community-tab-btn').forEach(b => {
        b.classList.remove(...ACTIVE_TAB);
        b.classList.add(...INACTIVE_TAB);
      });
      btn.classList.remove(...INACTIVE_TAB);
      btn.classList.add(...ACTIVE_TAB);

      activeCategory = btn.getAttribute('data-category');
      currentPage = 1;
      loadPosts();
      updateRightSidebar();
    });
  });

  // Initial load
  loadPosts();
  updateRightSidebar();
  loadTopPerformers();
}
