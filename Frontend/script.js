/* ═══════════════════ NexusHub Frontend ═══════════════════ */
const API = '/api';
let currentUser = null;
let currentView = 'feed';
let profileUserId = null;
let searchTimeout = null;

/* ─── INIT ─── */
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  if (token) {
    fetchMe();
  } else {
    showAuth();
  }
  document.getElementById('post-text').addEventListener('input', e => {
    const len = e.target.value.length;
    document.getElementById('char-count').textContent = `${len}/500`;
  });
  document.addEventListener('click', e => {
    if (!e.target.closest('#user-menu-toggle')) {
      document.getElementById('user-dropdown').classList.add('hidden');
    }
    if (!e.target.closest('.nav-search')) {
      document.getElementById('search-results').classList.add('hidden');
    }
  });
});

/* ─── API HELPER ─── */
async function api(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  options.headers = headers;
  try {
    const res = await fetch(API + endpoint, options);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw data;
    return data;
  } catch (err) {
    if (err.error === 'Invalid or expired token' || err.error === 'Access token required') {
      logout();
    }
    throw err;
  }
}

/* ─── AUTH ─── */
async function fetchMe() {
  try {
    const user = await api('/auth/me');
    currentUser = user;
    localStorage.setItem('user', JSON.stringify(user));
    showApp();
    loadFeed();
    loadSuggestions();
  } catch {
    showAuth();
  }
}

function showAuth() {
  document.getElementById('auth-screen').classList.remove('hidden');
  document.getElementById('app-screen').classList.add('hidden');
}

function showApp() {
  document.getElementById('auth-screen').classList.add('hidden');
  document.getElementById('app-screen').classList.remove('hidden');
  updateNavUser();
}

function updateNavUser() {
  if (!currentUser) return;
  const initial = (currentUser.display_name || currentUser.username || 'U')[0].toUpperCase();
  document.getElementById('nav-avatar').textContent = initial;
  document.getElementById('compose-avatar').textContent = initial;
  document.getElementById('dropdown-username').textContent = currentUser.display_name || currentUser.username;
  document.getElementById('dropdown-email').textContent = currentUser.email || '';
  if (currentUser.avatar_url) {
    document.getElementById('nav-avatar').innerHTML = `<img src="${currentUser.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
    document.getElementById('compose-avatar').innerHTML = `<img src="${currentUser.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`;
  }
}

function toggleAuth(e) {
  e && e.preventDefault();
  document.getElementById('login-form').classList.toggle('hidden');
  document.getElementById('register-form').classList.toggle('hidden');
}

async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  if (!email || !password) return toast('Please fill all fields', 'error');
  try {
    const data = await api('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });
    localStorage.setItem('token', data.token);
    currentUser = data.user;
    localStorage.setItem('user', JSON.stringify(data.user));
    toast('Welcome back! 🎉', 'success');
    fetchMe();
  } catch (err) {
    toast(err.error || 'Login failed', 'error');
  }
}

async function register() {
  const username = document.getElementById('reg-username').value.trim();
  const display_name = document.getElementById('reg-displayname').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  if (!username || !email || !password) return toast('Please fill all fields', 'error');
  try {
    const data = await api('/auth/register', {
      method: 'POST', body: JSON.stringify({ username, email, password, display_name: display_name || username })
    });
    localStorage.setItem('token', data.token);
    currentUser = data.user;
    localStorage.setItem('user', JSON.stringify(data.user));
    toast('Account created! Welcome to NexusHub 🚀', 'success');
    fetchMe();
  } catch (err) {
    toast(err.error || err.errors?.[0]?.msg || 'Registration failed', 'error');
  }
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  showAuth();
  toast('Signed out', 'success');
}

/* ─── NAVIGATION ─── */
function navigate(view, userId) {
  currentView = view;
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active-view'));
  document.getElementById(`view-${view}`).classList.add('active-view');
  // Update active nav
  document.querySelectorAll('.nav-btn,.mobile-nav-btn').forEach(b => b.classList.remove('active'));
  const navId = view === 'settings' ? 'profile' : view;
  document.getElementById(`nav-${navId}`)?.classList.add('active');
  document.getElementById(`mob-${navId}`)?.classList.add('active');
  // Close dropdown
  document.getElementById('user-dropdown').classList.add('hidden');

  if (view === 'feed') loadFeed();
  else if (view === 'explore') loadExplore();
  else if (view === 'profile') loadProfile(userId || currentUser?.id);
  else if (view === 'settings') loadSettings();
}

function toggleUserMenu() {
  document.getElementById('user-dropdown').classList.toggle('hidden');
}

/* ─── FEED ─── */
async function loadFeed() {
  const container = document.getElementById('feed-posts');
  container.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  try {
    const posts = await api('/users/feed');
    renderPosts(posts, container);
  } catch {
    container.innerHTML = '<div class="empty-state"><p>Could not load feed</p></div>';
  }
}

/* ─── EXPLORE ─── */
async function loadExplore() {
  const container = document.getElementById('explore-posts');
  container.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  try {
    const posts = await api('/posts');
    renderPosts(posts, container);
  } catch {
    container.innerHTML = '<div class="empty-state"><p>Could not load posts</p></div>';
  }
}

/* ─── RENDER POSTS ─── */
function renderPosts(posts, container) {
  if (!posts || posts.length === 0) {
    container.innerHTML = `<div class="empty-state">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 20H5a2 2 0 01-2-2V6a2 2 0 012-2h10a2 2 0 012 2v1m2 13a2 2 0 01-2-2V7m2 13a2 2 0 002-2V9a2 2 0 00-2-2h-2m-4-3H9M7 16h6M7 8h6v4H7V8z"/></svg>
      <p>No posts yet. Be the first to share!</p></div>`;
    return;
  }
  container.innerHTML = posts.map((p, i) => {
    const initial = (p.display_name || p.username || 'U')[0].toUpperCase();
    const avatarContent = p.avatar_url
      ? `<img src="${p.avatar_url}" alt="">`
      : initial;
    const likedClass = p.is_liked ? 'liked' : '';
    const heartFill = p.is_liked ? 'fill="currentColor"' : '';
    const isOwn = currentUser && p.user_id === currentUser.id;
    const deleteBtn = isOwn ? `<button class="post-action-btn post-delete-btn" onclick="deletePost(${p.id})" title="Delete">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
    </button>` : '';
    return `<div class="post-card" style="animation-delay:${i * 0.05}s">
      <div class="post-header">
        <div class="post-avatar" onclick="navigate('profile',${p.user_id})">${avatarContent}</div>
        <div class="post-user-info">
          <div class="post-displayname" onclick="navigate('profile',${p.user_id})">${esc(p.display_name || p.username)}</div>
          <div class="post-username">@${esc(p.username)} · ${timeAgo(p.created_at)}</div>
        </div>
      </div>
      <div class="post-text">${esc(p.text)}</div>
      <div class="post-actions-bar">
        <button class="post-action-btn ${likedClass}" onclick="toggleLike(${p.id},this)">
          <svg viewBox="0 0 24 24" ${heartFill} stroke="currentColor" stroke-width="2"><path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/></svg>
          <span>${p.likes_count}</span>
        </button>
        <button class="post-action-btn" onclick="toggleComments(${p.id})">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          <span>${p.comments_count}</span>
        </button>
        ${deleteBtn}
      </div>
      <div class="comments-section hidden" id="comments-${p.id}">
        <div id="comment-list-${p.id}"></div>
        <div class="comment-form">
          <input type="text" placeholder="Write a comment..." onkeypress="if(event.key==='Enter')addComment(${p.id},this)">
          <button onclick="addComment(${p.id},this.previousElementSibling)">Send</button>
        </div>
      </div>
    </div>`;
  }).join('');
}

/* ─── POST ACTIONS ─── */
async function createPost() {
  const textarea = document.getElementById('post-text');
  const text = textarea.value.trim();
  if (!text) return toast('Write something first', 'error');
  if (text.length > 500) return toast('Post is too long (max 500)', 'error');
  try {
    await api('/posts', { method: 'POST', body: JSON.stringify({ text }) });
    textarea.value = '';
    document.getElementById('char-count').textContent = '0/500';
    toast('Post published! ✨', 'success');
    loadFeed();
  } catch (err) {
    toast(err.error || 'Failed to post', 'error');
  }
}

async function toggleLike(postId, btn) {
  try {
    const data = await api(`/posts/${postId}/like`, { method: 'POST' });
    const isLiked = data.action === 'liked';
    btn.classList.toggle('liked', isLiked);
    const svg = btn.querySelector('svg');
    if (isLiked) svg.setAttribute('fill', 'currentColor');
    else svg.removeAttribute('fill');
    btn.querySelector('span').textContent = data.likes_count;
  } catch (err) {
    toast(err.error || 'Like failed', 'error');
  }
}

async function deletePost(postId) {
  if (!confirm('Delete this post?')) return;
  try {
    await api(`/posts/${postId}`, { method: 'DELETE' });
    toast('Post deleted', 'success');
    if (currentView === 'feed') loadFeed();
    else if (currentView === 'explore') loadExplore();
    else if (currentView === 'profile') loadProfile(profileUserId);
  } catch (err) {
    toast(err.error || 'Delete failed', 'error');
  }
}

/* ─── COMMENTS ─── */
async function toggleComments(postId) {
  const section = document.getElementById(`comments-${postId}`);
  const isHidden = section.classList.contains('hidden');
  section.classList.toggle('hidden');
  if (isHidden) {
    const listEl = document.getElementById(`comment-list-${postId}`);
    listEl.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
    try {
      const comments = await api(`/posts/${postId}/comments`);
      renderComments(comments, listEl);
    } catch {
      listEl.innerHTML = '<p style="color:var(--text2);font-size:13px;padding:8px">Could not load comments</p>';
    }
  }
}

function renderComments(comments, container) {
  if (!comments.length) {
    container.innerHTML = '<p style="color:var(--text2);font-size:13px;padding:8px">No comments yet</p>';
    return;
  }
  container.innerHTML = comments.map(c => {
    const init = (c.display_name || c.username || 'U')[0].toUpperCase();
    const avatar = c.avatar_url ? `<img src="${c.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">` : init;
    return `<div class="comment-item">
      <div class="comment-avatar">${avatar}</div>
      <div class="comment-body">
        <span class="comment-author" onclick="navigate('profile',${c.user_id})">${esc(c.display_name || c.username)}</span>
        <div class="comment-text">${esc(c.text)}</div>
        <div class="comment-time">${timeAgo(c.created_at)}</div>
      </div>
    </div>`;
  }).join('');
}

async function addComment(postId, input) {
  const text = input.value.trim();
  if (!text) return;
  try {
    await api(`/posts/${postId}/comment`, { method: 'POST', body: JSON.stringify({ text }) });
    input.value = '';
    // Refresh comments
    const listEl = document.getElementById(`comment-list-${postId}`);
    const comments = await api(`/posts/${postId}/comments`);
    renderComments(comments, listEl);
    // Update count in button
    const card = document.getElementById(`comments-${postId}`).closest('.post-card');
    if (card) {
      const btns = card.querySelectorAll('.post-action-btn');
      if (btns[1]) btns[1].querySelector('span').textContent = comments.length;
    }
  } catch (err) {
    toast(err.error || 'Comment failed', 'error');
  }
}

/* ─── PROFILE ─── */
async function loadProfile(userId) {
  profileUserId = userId || currentUser?.id;
  const container = document.getElementById('profile-posts');
  container.innerHTML = '<div class="loading-spinner"><div class="spinner"></div></div>';
  try {
    const profile = await api(`/users/profile/${profileUserId}`);
    const initial = (profile.display_name || profile.username || 'U')[0].toUpperCase();
    document.getElementById('profile-avatar').innerHTML = profile.avatar_url
      ? `<img src="${profile.avatar_url}" alt="">` : initial;
    document.getElementById('profile-displayname').textContent = profile.display_name || profile.username;
    document.getElementById('profile-username').textContent = `@${profile.username}`;
    document.getElementById('profile-bio').textContent = profile.bio || '';
    document.getElementById('profile-joined').textContent = `Joined ${new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}`;
    document.getElementById('profile-stats').innerHTML = `
      <div class="stat-item"><div class="stat-value">${profile.posts_count}</div><div class="stat-label">Posts</div></div>
      <div class="stat-item"><div class="stat-value">${profile.followers_count}</div><div class="stat-label">Followers</div></div>
      <div class="stat-item"><div class="stat-value">${profile.following_count}</div><div class="stat-label">Following</div></div>`;
    const actionEl = document.getElementById('profile-action-btn');
    if (profile.is_self) {
      actionEl.innerHTML = `<button class="btn-edit-profile" onclick="navigate('settings')">Edit Profile</button>`;
    } else {
      const btnClass = profile.is_following ? 'btn-unfollow' : 'btn-follow';
      const btnText = profile.is_following ? 'Following' : 'Follow';
      actionEl.innerHTML = `<button class="${btnClass}" onclick="toggleFollow(${profile.id},this)">${btnText}</button>`;
    }
    const posts = await api(`/users/${profileUserId}/posts`);
    renderPosts(posts, container);
  } catch (err) {
    container.innerHTML = '<div class="empty-state"><p>Could not load profile</p></div>';
  }
}

async function toggleFollow(userId, btn) {
  const isFollowing = btn.classList.contains('btn-unfollow');
  try {
    if (isFollowing) {
      await api(`/users/${userId}/follow`, { method: 'DELETE' });
      btn.className = 'btn-follow';
      btn.textContent = 'Follow';
      toast('Unfollowed', 'success');
    } else {
      await api(`/users/${userId}/follow`, { method: 'POST' });
      btn.className = 'btn-unfollow';
      btn.textContent = 'Following';
      toast('Following! 🎉', 'success');
    }
    // Refresh stats
    loadProfile(userId);
  } catch (err) {
    toast(err.error || 'Action failed', 'error');
  }
}

/* ─── SETTINGS ─── */
function loadSettings() {
  if (!currentUser) return;
  document.getElementById('edit-displayname').value = currentUser.display_name || '';
  document.getElementById('edit-bio').value = currentUser.bio || '';
  document.getElementById('edit-avatar').value = currentUser.avatar_url || '';
}

async function saveProfile() {
  const display_name = document.getElementById('edit-displayname').value.trim();
  const bio = document.getElementById('edit-bio').value.trim();
  const avatar_url = document.getElementById('edit-avatar').value.trim();
  try {
    await api('/users/profile', {
      method: 'PUT', body: JSON.stringify({ display_name, bio, avatar_url })
    });
    toast('Profile updated! ✨', 'success');
    await fetchMe();
    navigate('profile');
  } catch (err) {
    toast(err.error || 'Update failed', 'error');
  }
}

/* ─── SEARCH ─── */
function handleSearch(e) {
  const q = e.target.value.trim();
  clearTimeout(searchTimeout);
  if (q.length < 2) {
    document.getElementById('search-results').classList.add('hidden');
    return;
  }
  searchTimeout = setTimeout(async () => {
    try {
      const users = await api(`/users/search?q=${encodeURIComponent(q)}`);
      const container = document.getElementById('search-results');
      if (!users.length) {
        container.innerHTML = '<div style="padding:14px;color:var(--text2);font-size:14px">No users found</div>';
      } else {
        container.innerHTML = users.map(u => {
          const init = (u.display_name || u.username || 'U')[0].toUpperCase();
          const avatar = u.avatar_url
            ? `<img src="${u.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
            : init;
          return `<div class="search-item" onclick="document.getElementById('search-input').value='';document.getElementById('search-results').classList.add('hidden');navigate('profile',${u.id})">
            <div class="avatar">${avatar}</div>
            <div class="search-item-info">
              <div class="search-name">${esc(u.display_name || u.username)}</div>
              <div class="search-handle">@${esc(u.username)}</div>
            </div>
          </div>`;
        }).join('');
      }
      container.classList.remove('hidden');
    } catch { /* ignore */ }
  }, 300);
}

/* ─── SUGGESTIONS ─── */
async function loadSuggestions() {
  try {
    const users = await api('/users/discover/suggestions');
    const list = document.getElementById('suggestions-list');
    if (!users.length) {
      list.innerHTML = '<p style="color:var(--text2);font-size:13px">No suggestions</p>';
      return;
    }
    list.innerHTML = users.slice(0, 5).map(u => {
      const init = (u.display_name || u.username || 'U')[0].toUpperCase();
      const avatar = u.avatar_url
        ? `<img src="${u.avatar_url}" style="width:100%;height:100%;object-fit:cover;border-radius:50%">`
        : init;
      return `<div class="suggestion-item">
        <div class="post-avatar" onclick="navigate('profile',${u.id})">${avatar}</div>
        <div class="suggestion-info">
          <div class="suggestion-name" onclick="navigate('profile',${u.id})">${esc(u.display_name || u.username)}</div>
          <div class="suggestion-handle">@${esc(u.username)}</div>
        </div>
        <button class="btn-follow" onclick="quickFollow(${u.id},this)">Follow</button>
      </div>`;
    }).join('');
  } catch { /* ignore */ }
}

async function quickFollow(userId, btn) {
  try {
    await api(`/users/${userId}/follow`, { method: 'POST' });
    btn.textContent = '✓';
    btn.disabled = true;
    btn.style.opacity = '0.5';
    toast('Following! 🎉', 'success');
  } catch (err) {
    toast(err.error || 'Follow failed', 'error');
  }
}

/* ─── UTILITIES ─── */
function esc(str) {
  if (!str) return '';
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr).getTime()) / 1000;
  if (diff < 60) return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `${Math.floor(diff / 86400)}d`;
  return new Date(dateStr).toLocaleDateString();
}

function toast(msg, type = 'success') {
  const container = document.getElementById('toast-container');
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  container.appendChild(el);
  setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3000);
}
