const express = require('express');
const router = express.Router();
const pool = require('../db');
const { verifyToken, optionalAuth } = require('../middleware/auth');

// POST /api/posts - Create post
router.post('/', verifyToken, async (req, res) => {
  try {
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Post text is required' });
    }
    const userId = req.user.userId;
    const [result] = await pool.execute(
      'INSERT INTO posts (user_id, text) VALUES (?, ?)',
      [userId, text.trim()]
    );

    // Return the full post with user info
    const [posts] = await pool.execute(
      `SELECT p.id, p.user_id, u.username, u.display_name, u.avatar_url, p.text, p.created_at,
       0 AS likes_count, 0 AS comments_count, 0 AS is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [result.insertId]
    );

    res.status(201).json(posts[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts - Get all recent posts (explore/public timeline)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userId = req.user ? req.user.userId : 0;
    const [posts] = await pool.execute(
      `SELECT p.id, p.user_id, u.username, u.display_name, u.avatar_url, p.text, p.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
       (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       ORDER BY p.created_at DESC
       LIMIT 50`,
      [userId]
    );
    posts.forEach(p => { p.is_liked = p.is_liked > 0; });
    res.json(posts);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/:id - Get single post
router.get('/:id', optionalAuth, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user ? req.user.userId : 0;
    const [posts] = await pool.execute(
      `SELECT p.id, p.user_id, u.username, u.display_name, u.avatar_url, p.text, p.created_at,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id) AS likes_count,
       (SELECT COUNT(*) FROM comments c WHERE c.post_id = p.id) AS comments_count,
       (SELECT COUNT(*) FROM likes l WHERE l.post_id = p.id AND l.user_id = ?) AS is_liked
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = ?`,
      [userId, postId]
    );
    if (posts.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    posts[0].is_liked = posts[0].is_liked > 0;
    res.json(posts[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/posts/:id - Delete own post
router.delete('/:id', verifyToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.userId;
    const [result] = await pool.execute(
      'DELETE FROM posts WHERE id = ? AND user_id = ?',
      [postId, userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Post not found or not authorized' });
    }
    res.json({ message: 'Post deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts/:id/like - Toggle like
router.post('/:id/like', verifyToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const userId = req.user.userId;
    const [existing] = await pool.execute(
      'SELECT 1 FROM likes WHERE post_id = ? AND user_id = ?',
      [postId, userId]
    );
    if (existing.length > 0) {
      await pool.execute('DELETE FROM likes WHERE post_id = ? AND user_id = ?', [postId, userId]);
      const [countResult] = await pool.execute('SELECT COUNT(*) as count FROM likes WHERE post_id = ?', [postId]);
      return res.json({ action: 'unliked', likes_count: countResult[0].count });
    } else {
      await pool.execute('INSERT INTO likes (post_id, user_id) VALUES (?, ?)', [postId, userId]);
      const [countResult] = await pool.execute('SELECT COUNT(*) as count FROM likes WHERE post_id = ?', [postId]);
      res.status(201).json({ action: 'liked', likes_count: countResult[0].count });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// POST /api/posts/:id/comment - Add comment
router.post('/:id/comment', verifyToken, async (req, res) => {
  try {
    const postId = req.params.id;
    const { text } = req.body;
    if (!text || !text.trim()) {
      return res.status(400).json({ error: 'Comment text is required' });
    }
    const userId = req.user.userId;
    const [result] = await pool.execute(
      'INSERT INTO comments (post_id, user_id, text) VALUES (?, ?, ?)',
      [postId, userId, text.trim()]
    );

    // Return full comment with user info
    const [comments] = await pool.execute(
      `SELECT c.id, c.text, c.created_at, c.user_id, u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.id = ?`,
      [result.insertId]
    );

    res.status(201).json(comments[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// GET /api/posts/:id/comments - Get comments for a post
router.get('/:id/comments', async (req, res) => {
  try {
    const postId = req.params.id;
    const [comments] = await pool.execute(
      `SELECT c.id, c.text, c.created_at, c.user_id, u.username, u.display_name, u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`,
      [postId]
    );
    res.json(comments);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

// DELETE /api/posts/:id/comment/:commentId - Delete own comment
router.delete('/:id/comment/:commentId', verifyToken, async (req, res) => {
  try {
    const { commentId } = req.params;
    const userId = req.user.userId;
    const [result] = await pool.execute(
      'DELETE FROM comments WHERE id = ? AND user_id = ?',
      [commentId, userId]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Comment not found or not authorized' });
    }
    res.json({ message: 'Comment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
