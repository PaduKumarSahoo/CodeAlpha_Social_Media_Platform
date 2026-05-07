// Social Media Frontend
let currentUser = null;
let currentView = 'feed';

// DOM elements
const authSection = document.getElementById('auth-section');
const appSection = document.getElementById('app-section');
const currentUserSpan = document.getElementById('current-user');

// Init
document.addEventListener('DOMContentLoaded', () => {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  if (token && user) {
    currentUser = JSON.parse(user);
    showApp();
    document.getElementById('current-user').textContent = currentUser.username;
    loadFeed();
  } else {
    showAuth();
  }
  document.getElementById('toggle-auth').onclick = toggleAuth;
});

// Auth toggle
function toggleAuth() {
  const loginForm = document.getElementById('login-form');
  const registerForm = document.getElementById('register-form');
  loginForm.classList.toggle('hidden');
  registerForm.classList.toggle('hidden');
  document.getElementById('toggle-auth').textContent = loginForm.classList.contains('hidden') ? 'Switch to Login' : 'Switch to Register';
}

// API helper
async function api(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  options.headers = {
    'Content-Type': 'application/json',
    ...(token && { Authorization: `Bearer ${token}` })
  };
  const response = await fetch(endpoint, options);
  if (!response.ok) {
    const error = await response.json().catch(() => ({ error: 'Unknown error' }));
    throw error;
  }
  return response.json();
}

// Register
async function register() {
  const username = document.getElementById('reg-username').value.trim();
  const email = document.getElementById('reg-email').value.trim();
  const password = document.getElementById('reg-password').value;
  
  if (!username || !email || !password) return alert('Fill all fields');

  try {
    const data = await api('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({ username, email, password })
    });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    currentUser = data.user;
    showApp();
    document.getElementById('current-user').textContent = currentUser.username;
    loadFeed();
  } catch (error) {
    alert(error.error || 'Registration failed');
  }
}

// Login
async function login() {
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  
  if (!email || !password) return alert('Fill all fields');

  try {
    const data = await api('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password })
    });
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    currentUser = data.user;
    showApp();
    document.getElementById('current-user').textContent = currentUser.username;
    loadFeed();
  } catch (error) {
    alert(error.error || 'Login failed');
  }
}

// Logout
function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  currentUser = null;
  showAuth();
}

// Show/Hide sections
function showApp() {
  authSection.classList.add('hidden');
  appSection.classList.remove('hidden');
}

function showAuth() {
  appSection.classList.add('hidden');
  authSection.classList.remove('hidden');
}

// Navigation
function showFeed() {
  document.getElementById('feed-view').classList.remove('hidden');
  document.getElementById('profile-view').classList.add('hidden');
  loadFeed();
}

function showProfile() {
  document.getElementById('feed-view').classList.add('hidden');
  document.getElementById('profile-view').classList.remove('hidden');
  loadProfile();
}

// Load Feed
async function loadFeed() {
  try {
    const posts = await api('/api/users/feed');
    renderPosts(posts, 'feed-posts');
  } catch (error) {
    alert('Failed to load feed: ' + (error.error || error.message));
  }
}

// Load Profile
async function loadProfile() {
  try {
    const profile = await api(`/api/users/profile/${currentUser.id}`);
    renderProfile(profile);
    const posts = await api('/api/posts'); // Own/recent posts
    renderPosts(posts, 'profile-posts');
  } catch (error) {
    alert('Failed to load profile');
  }
}

// Render Posts
function renderPosts(posts, containerId) {
  const container = document.getElementById(containerId);
  container.innerHTML = posts.map(post => `
    <div class="post" data-post-id="${post.id}">
      <div class="post-header">
        <span class="post-user">${post.username}</span>
        <span class="post-time">${new Date(post.created_at).toLocaleString()}</span>
      </div>
      <p>${post.text}</p>
      <div class="post-actions">
        <button class="action-btn" onclick="toggleLike(${post.id})">
          ❤️ ${post.likes_count} Likes
        </button>
        <button class="action-btn" onclick="loadComments(${post.id})">
          💬 ${post.comments_count} Comments
        </button>
      </div>
      <div class="comment-section" id="comments-${post.id}" style="display:none;">
        <div class="comment-form">
          <input type="text" class="comment-input" placeholder="Write a comment..." onkeypress="handleCommentKey(${post.id}, event)">
          <button class="small comment-send" onclick="addComment(${post.id})">Send</button>
        </div>
        <div id="comment-list-${post.id}"></div>
      </div>
    </div>
  `).join('');
}

// Toggle Like
async function toggleLike(postId) {
  try {
    await api(`/api/posts/${postId}/like`, { method: 'POST' });
    loadFeed(); // Reload
  } catch (error) {
    alert(error.error || 'Like failed');
  }
}

// Add Comment
async function addComment(postId) {
  const input = document.querySelector(`#comments-${postId} .comment-input`);
  const text = input.value.trim();
  if (!text) return;
  try {
    await api(`/api/posts/${postId}/comment`, {
      method: 'POST',
      body: JSON.stringify({ text })
    });
    input.value = '';
    loadFeed(); // Reload
  } catch (error) {
    alert(error.error || 'Comment failed');
  }
}

// Handle comment enter key
function handleCommentKey(postId, event) {
  if (event.key === 'Enter') {
    addComment(postId);
  }
}

// Load Comments (simple toggle)
function loadComments(postId) {
  const section = document.getElementById(`comments-${postId}`);
  section.style.display = section.style.display === 'none' ? 'block' : 'none';
}

// Render Profile
function renderProfile(profile) {
  document.getElementById('profile-stats').innerHTML = `
    <div class="stats-grid">
      <div class="stat">
        <div>${profile.posts_count}</div>
        <div>Posts</div>
      </div>
      <div class="stat">
        <div>${profile.followers_count}</div>
        <div>Followers</div>
      </div>
      <div class="stat">
        <div>${profile.following_count}</div>
        <div>Following</div>
      </div>
    </div>
  `;
}

// Create Post
async function createPost() {
  const text = document.getElementById('post-text').value.trim();
  if (!text) return alert('Write something');
  try {
    await api('/api/posts', {
      method: 'POST',
      body: JSON.stringify({ text })
    });
    document.getElementById('post-text').value = '';
    loadFeed();
  } catch (error) {
    alert(error.error || 'Post failed');
  }
}

