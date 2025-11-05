const db = require('../config/database');

exports.sendMessage = async (req, res) => {
  try {
    const { recipient_id, content } = req.body;
    const sender_id = req.user.userId;
    
    if (!content || content.length < 1) {
      return res.status(400).json({ error: 'Message content is required' });
    }
    
    if (sender_id === recipient_id) {
      return res.status(400).json({ error: 'Cannot send message to yourself' });
    }
    
    // Check if recipient exists
    const userCheck = await db.query('SELECT id FROM users WHERE id = $1', [recipient_id]);
    
    if (userCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Recipient not found' });
    }
    
    // Create message
    const result = await db.query(
      'INSERT INTO messages (sender_id, recipient_id, content) VALUES ($1, $2, $3) RETURNING *',
      [sender_id, recipient_id, content]
    );
    
    // Update or create conversation
    const user1 = Math.min(sender_id, recipient_id);
    const user2 = Math.max(sender_id, recipient_id);
    
    await db.query(
      `INSERT INTO conversations (user1_id, user2_id, last_message_at)
       VALUES ($1, $2, CURRENT_TIMESTAMP)
       ON CONFLICT (user1_id, user2_id)
       DO UPDATE SET last_message_at = CURRENT_TIMESTAMP`,
      [user1, user2]
    );
    
    res.status(201).json({
      message: 'Message sent successfully',
      data: result.rows[0]
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({ error: 'Failed to send message' });
  }
};

exports.getConversations = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const result = await db.query(
      `SELECT 
        c.*,
        u.id as other_user_id,
        u.username as other_username,
        u.full_name as other_full_name,
        u.avatar_url as other_avatar,
        m.content as last_message,
        m.created_at as last_message_time,
        m.sender_id as last_message_sender_id,
        (SELECT COUNT(*) 
         FROM messages 
         WHERE recipient_id = $1 
         AND sender_id = u.id 
         AND is_read = false) as unread_count
       FROM conversations c
       JOIN users u ON (
         CASE 
           WHEN c.user1_id = $1 THEN c.user2_id
           ELSE c.user1_id
         END = u.id
       )
       LEFT JOIN LATERAL (
         SELECT content, created_at, sender_id
         FROM messages
         WHERE (sender_id = $1 AND recipient_id = u.id)
            OR (sender_id = u.id AND recipient_id = $1)
         ORDER BY created_at DESC
         LIMIT 1
       ) m ON true
       WHERE c.user1_id = $1 OR c.user2_id = $1
       ORDER BY c.last_message_at DESC`,
      [userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get conversations error:', error);
    res.status(500).json({ error: 'Failed to get conversations' });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const { otherUserId } = req.params;
    const userId = req.user.userId;
    
    const result = await db.query(
      `SELECT 
        m.*,
        u.username as sender_username,
        u.full_name as sender_full_name,
        u.avatar_url as sender_avatar
       FROM messages m
       JOIN users u ON m.sender_id = u.id
       WHERE (m.sender_id = $1 AND m.recipient_id = $2)
          OR (m.sender_id = $2 AND m.recipient_id = $1)
       ORDER BY m.created_at ASC`,
      [userId, otherUserId]
    );
    
    // Mark messages as read
    await db.query(
      'UPDATE messages SET is_read = true WHERE sender_id = $1 AND recipient_id = $2 AND is_read = false',
      [otherUserId, userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get messages error:', error);
    res.status(500).json({ error: 'Failed to get messages' });
  }
};

exports.markAsRead = async (req, res) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.userId;
    
    const result = await db.query(
      'UPDATE messages SET is_read = true WHERE id = $1 AND recipient_id = $2 RETURNING *',
      [messageId, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Message not found or access denied' });
    }
    
    res.json({ message: 'Message marked as read' });
  } catch (error) {
    console.error('Mark as read error:', error);
    res.status(500).json({ error: 'Failed to mark message as read' });
  }
};