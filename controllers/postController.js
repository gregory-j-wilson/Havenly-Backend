const db = require('../config/database');

exports.createPost = async (req, res) => {
  try {
    const { group_id, title, content } = req.body;
    const user_id = req.user.userId;
    
    // Check if user is member of group
    const memberCheck = await db.query(
      'SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2',
      [group_id, user_id]
    );
    
    if (memberCheck.rows.length === 0) {
      return res.status(403).json({ error: 'Must be a group member to post' });
    }
    
    // Create post
    const result = await db.query(
      'INSERT INTO posts (user_id, group_id, title, content) VALUES ($1, $2, $3, $4) RETURNING *',
      [user_id, group_id, title, content]
    );
    
    res.status(201).json({
      message: 'Post created successfully',
      post: result.rows[0]
    });
  } catch (error) {
    console.error('Create post error:', error);
    res.status(500).json({ error: 'Failed to create post' });
  }
};

exports.getPostsByGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.userId;
    
    // Check if user can access group
    const accessCheck = await db.query(
      `SELECT g.is_private, gm.user_id 
       FROM groups g
       LEFT JOIN group_members gm ON g.id = gm.group_id AND gm.user_id = $1
       WHERE g.id = $2`,
      [userId, groupId]
    );
    
    if (accessCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    const group = accessCheck.rows[0];
    if (group.is_private && !group.user_id) {
      return res.status(403).json({ error: 'Access denied to private group' });
    }
    
    // Get posts
    const result = await db.query(
      `SELECT 
        p.*,
        u.username,
        u.full_name,
        u.avatar_url,
        COUNT(DISTINCT c.id) as comment_count
       FROM posts p
       JOIN users u ON p.user_id = u.id
       LEFT JOIN comments c ON p.id = c.post_id
       WHERE p.group_id = $1
       GROUP BY p.id, u.username, u.full_name, u.avatar_url
       ORDER BY p.created_at DESC`,
      [groupId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get posts error:', error);
    res.status(500).json({ error: 'Failed to get posts' });
  }
};

exports.getPostById = async (req, res) => {
  try {
    const { postId } = req.params;
    
    const result = await db.query(
      `SELECT 
        p.*,
        u.username,
        u.full_name,
        u.avatar_url
       FROM posts p
       JOIN users u ON p.user_id = u.id
       WHERE p.id = $1`,
      [postId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Get post error:', error);
    res.status(500).json({ error: 'Failed to get post' });
  }
};

exports.addComment = async (req, res) => {
  try {
    const { postId } = req.params;
    const { content } = req.body;
    const user_id = req.user.userId;
    
    if (!content || content.length < 1) {
      return res.status(400).json({ error: 'Comment content is required' });
    }
    
    // Check if post exists and user has access
    const postCheck = await db.query(
      `SELECT p.id, p.group_id, gm.user_id as is_member
       FROM posts p
       LEFT JOIN group_members gm ON p.group_id = gm.group_id AND gm.user_id = $1
       WHERE p.id = $2`,
      [user_id, postId]
    );
    
    if (postCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Post not found' });
    }
    
    if (!postCheck.rows[0].is_member) {
      return res.status(403).json({ error: 'Must be a group member to comment' });
    }
    
    // Create comment
    const result = await db.query(
      'INSERT INTO comments (post_id, user_id, content) VALUES ($1, $2, $3) RETURNING *',
      [postId, user_id, content]
    );
    
    res.status(201).json({
      message: 'Comment added successfully',
      comment: result.rows[0]
    });
  } catch (error) {
    console.error('Add comment error:', error);
    res.status(500).json({ error: 'Failed to add comment' });
  }
};

exports.getCommentsByPost = async (req, res) => {
  try {
    const { postId } = req.params;
    
    const result = await db.query(
      `SELECT 
        c.*,
        u.username,
        u.full_name,
        u.avatar_url
       FROM comments c
       JOIN users u ON c.user_id = u.id
       WHERE c.post_id = $1
       ORDER BY c.created_at ASC`,
      [postId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get comments error:', error);
    res.status(500).json({ error: 'Failed to get comments' });
  }
};