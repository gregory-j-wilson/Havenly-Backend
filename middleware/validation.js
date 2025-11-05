const validateRegistration = (req, res, next) => {
  const { username, email, password, full_name } = req.body;
  
  if (!username || username.length < 3) {
    return res.status(400).json({ error: 'Username must be at least 3 characters' });
  }
  
  if (!email || !email.includes('@')) {
    return res.status(400).json({ error: 'Valid email is required' });
  }
  
  if (!password || password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters' });
  }
  
  if (!full_name || full_name.length < 2) {
    return res.status(400).json({ error: 'Full name is required' });
  }
  
  next();
};

const validateLogin = (req, res, next) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }
  
  next();
};

const validateGroup = (req, res, next) => {
  const { name, description } = req.body;
  
  if (!name || name.length < 3) {
    return res.status(400).json({ error: 'Group name must be at least 3 characters' });
  }
  
  if (!description || description.length < 10) {
    return res.status(400).json({ error: 'Group description must be at least 10 characters' });
  }
  
  next();
};

const validatePost = (req, res, next) => {
  const { content, group_id } = req.body;
  
  if (!content || content.length < 1) {
    return res.status(400).json({ error: 'Post content is required' });
  }
  
  if (!group_id) {
    return res.status(400).json({ error: 'Group ID is required' });
  }
  
  next();
};

module.exports = {
  validateRegistration,
  validateLogin,
  validateGroup,
  validatePost,
};