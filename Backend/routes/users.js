const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken } = require('../middleware/auth');

// GET /api/users/profile/:id - Get user profile
router.get('/profile/:id', verifyToken, async (req, res) => {
  try {
    const { id } = req.params;
    const currentUserId = req.user.userId;

    const [rows] = await pool.execute(
      `SELECT u.id, u.username, u.email, u.display_name, u.bio, u.avatar_url, u.created_at,
       (SELECT COUNT(*) FROM follows f WHERE f.following_id = u.id) AS followers_count,
       (SELECT COUNT(*) FROM follows f WHERE f.follower_id = u.id) AS following_count,
       (SELECT COUNT(*) FROM posts p WHERE p.user_id = u.id) AS posts_count,
       (SELECT COUNT(*) FROM follows f WHERE f.follower_id = ? AND f.following_id = u.id) AS is_following
       FROM users u WHERE u.id = ?`,
      [currentUserId, id]
    );
    if (rows.length === 0 || !rows[0].id) {
      return res.status(404).json({ error: 'User not found' });
    }

    const profile = rows[0];
    profile.is_following = profile.is_following > 0;
    profile.is_self = profile.id === currentUserId;

    res.json(profile);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// PUT /api/users/profile - Update own profile
router.put('/profile', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const { display_name, bio, avatar_url } = req.body;

    await pool.execute(
      'UPDATE users SET display_name = ?, bio = ?, avatar_url = ? WHERE id = ?',
      [display_name || null, bio || null, avatar_url || null, userId]
    );

    res.json({ message: 'Profile updated' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/feed - Newsfeed from followed users + own posts
router.get('/feed', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const [posts] = await pool.execute(
      `SELECT p.id, p.user_id, u.username, u.display_name, u.avatar_url, p.text, p.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
       (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id IN (
         SELECT following_id FROM follows WHERE follower_id = ?
       )
       OR p.user_id = ?
       ORDER BY p.created_at DESC
       LIMIT 50`,
      [userId, userId, userId]
    );

    posts.forEach(p => { p.is_liked = p.is_liked > 0; });
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/search?q=term - Search users
router.get('/search', verifyToken, async (req, res) => {
  try {
    const q = req.query.q;
    if (!q || q.length < 2) {
      return res.json([]);
    }
    const searchTerm = `%${q}%`;
    const [users] = await pool.execute(
      `SELECT id, username, display_name, avatar_url,
       (SELECT COUNT(*) FROM follows WHERE following_id = users.id) AS followers_count
       FROM users
       WHERE username LIKE ? OR display_name LIKE ?
       LIMIT 20`,
      [searchTerm, searchTerm]
    );
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/discover/suggestions - Suggest users to follow
router.get('/discover/suggestions', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const [users] = await pool.execute(
      `SELECT u.id, u.username, u.display_name, u.avatar_url, u.bio,
       (SELECT COUNT(*) FROM follows WHERE following_id = u.id) AS followers_count
       FROM users u
       WHERE u.id != ?
       AND u.id NOT IN (SELECT following_id FROM follows WHERE follower_id = ?)
       ORDER BY followers_count DESC
       LIMIT 10`,
      [userId, userId]
    );
    res.json(users);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/users/:id/follow - Follow user
router.post('/:id/follow', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const targetId = parseInt(req.params.id);
    if (userId === targetId) return res.status(400).json({ error: 'Cannot follow yourself' });

    const [existing] = await pool.execute(
      'SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?',
      [userId, targetId]
    );
    if (existing.length > 0) return res.status(400).json({ error: 'Already following' });

    await pool.execute(
      'INSERT INTO follows (follower_id, following_id) VALUES (?, ?)',
      [userId, targetId]
    );
    res.status(201).json({ message: 'Followed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/users/:id/follow - Unfollow
router.delete('/:id/follow', verifyToken, async (req, res) => {
  try {
    const userId = req.user.userId;
    const targetId = parseInt(req.params.id);
    await pool.execute(
      'DELETE FROM follows WHERE follower_id = ? AND following_id = ?',
      [userId, targetId]
    );
    res.json({ message: 'Unfollowed successfully' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:id/followers - Get followers list
router.get('/:id/followers', verifyToken, async (req, res) => {
  try {
    const targetId = req.params.id;
    const [followers] = await pool.execute(
      `SELECT u.id, u.username, u.display_name, u.avatar_url
       FROM follows f
       JOIN users u ON f.follower_id = u.id
       WHERE f.following_id = ?
       ORDER BY f.created_at DESC`,
      [targetId]
    );
    res.json(followers);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:id/following - Get following list
router.get('/:id/following', verifyToken, async (req, res) => {
  try {
    const targetId = req.params.id;
    const [following] = await pool.execute(
      `SELECT u.id, u.username, u.display_name, u.avatar_url
       FROM follows f
       JOIN users u ON f.following_id = u.id
       WHERE f.follower_id = ?
       ORDER BY f.created_at DESC`,
      [targetId]
    );
    res.json(following);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/users/:id/posts - Get user's posts
router.get('/:id/posts', verifyToken, async (req, res) => {
  try {
    const targetId = req.params.id;
    const userId = req.user.userId;
    const [posts] = await pool.execute(
      `SELECT p.id, p.user_id, u.username, u.display_name, u.avatar_url, p.text, p.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
       (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC
       LIMIT 50`,
      [userId, targetId]
    );
    posts.forEach(p => { p.is_liked = p.is_liked > 0; });
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
