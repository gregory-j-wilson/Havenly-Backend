const db = require('../config/database');

exports.createGroup = async (req, res) => {
  try {
    const { name, description, is_private } = req.body;
    const creator_id = req.user.userId;
    
    // Create group
    const result = await db.query(
      'INSERT INTO groups (name, description, creator_id, is_private) VALUES ($1, $2, $3, $4) RETURNING *',
      [name, description, creator_id, is_private || false]
    );
    
    const group = result.rows[0];
    
    // Add creator as admin member
    await db.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)',
      [group.id, creator_id, 'admin']
    );
    
    res.status(201).json({
      message: 'Group created successfully',
      group
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({ error: 'Failed to create group' });
  }
};

exports.getGroups = async (req, res) => {
  try {
    const userId = req.user.userId;
    
    const result = await db.query(
      `SELECT 
        g.*, 
        u.username as creator_name,
        u.full_name as creator_full_name,
        COUNT(DISTINCT gm.id) as member_count,
        CASE WHEN ugm.user_id IS NOT NULL THEN true ELSE false END as is_member
       FROM groups g
       JOIN users u ON g.creator_id = u.id
       LEFT JOIN group_members gm ON g.id = gm.group_id
       LEFT JOIN group_members ugm ON g.id = ugm.group_id AND ugm.user_id = $1
       WHERE g.is_private = false OR ugm.user_id IS NOT NULL
       GROUP BY g.id, u.username, u.full_name, ugm.user_id
       ORDER BY g.created_at DESC`,
      [userId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get groups error:', error);
    res.status(500).json({ error: 'Failed to get groups' });
  }
};

exports.getGroupById = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.userId;
    
    const result = await db.query(
      `SELECT 
        g.*,
        u.username as creator_name,
        u.full_name as creator_full_name,
        COUNT(DISTINCT gm.id) as member_count,
        CASE WHEN ugm.user_id IS NOT NULL THEN true ELSE false END as is_member,
        ugm.role as user_role
       FROM groups g
       JOIN users u ON g.creator_id = u.id
       LEFT JOIN group_members gm ON g.id = gm.group_id
       LEFT JOIN group_members ugm ON g.id = ugm.group_id AND ugm.user_id = $1
       WHERE g.id = $2
       GROUP BY g.id, u.username, u.full_name, ugm.user_id, ugm.role`,
      [userId, groupId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    const group = result.rows[0];
    
    // Check if user can access private group
    if (group.is_private && !group.is_member) {
      return res.status(403).json({ error: 'Access denied to private group' });
    }
    
    res.json(group);
  } catch (error) {
    console.error('Get group error:', error);
    res.status(500).json({ error: 'Failed to get group' });
  }
};

exports.joinGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.userId;
    
    // Check if group exists
    const groupCheck = await db.query('SELECT * FROM groups WHERE id = $1', [groupId]);
    
    if (groupCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    // Check if already a member
    const memberCheck = await db.query(
      'SELECT * FROM group_members WHERE group_id = $1 AND user_id = $2',
      [groupId, userId]
    );
    
    if (memberCheck.rows.length > 0) {
      return res.status(409).json({ error: 'Already a member of this group' });
    }
    
    // Add member
    await db.query(
      'INSERT INTO group_members (group_id, user_id, role) VALUES ($1, $2, $3)',
      [groupId, userId, 'member']
    );
    
    res.json({ message: 'Successfully joined group' });
  } catch (error) {
    console.error('Join group error:', error);
    res.status(500).json({ error: 'Failed to join group' });
  }
};

exports.leaveGroup = async (req, res) => {
  try {
    const { groupId } = req.params;
    const userId = req.user.userId;
    
    // Check if user is the creator
    const groupCheck = await db.query('SELECT creator_id FROM groups WHERE id = $1', [groupId]);
    
    if (groupCheck.rows.length === 0) {
      return res.status(404).json({ error: 'Group not found' });
    }
    
    if (groupCheck.rows[0].creator_id === userId) {
      return res.status(400).json({ error: 'Group creator cannot leave. Delete the group instead.' });
    }
    
    // Remove member
    const result = await db.query(
      'DELETE FROM group_members WHERE group_id = $1 AND user_id = $2 RETURNING *',
      [groupId, userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Not a member of this group' });
    }
    
    res.json({ message: 'Successfully left group' });
  } catch (error) {
    console.error('Leave group error:', error);
    res.status(500).json({ error: 'Failed to leave group' });
  }
};

exports.getGroupMembers = async (req, res) => {
  try {
    const { groupId } = req.params;
    
    const result = await db.query(
      `SELECT 
        u.id,
        u.username,
        u.full_name,
        u.avatar_url,
        gm.role,
        gm.joined_at
       FROM group_members gm
       JOIN users u ON gm.user_id = u.id
       WHERE gm.group_id = $1
       ORDER BY gm.joined_at ASC`,
      [groupId]
    );
    
    res.json(result.rows);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Failed to get group members' });
  }
};