const express = require('express');
const router = express.Router();
const messageController = require('../controllers/messageController');
const authMiddleware = require('../middleware/auth');

// All routes require authentication
router.use(authMiddleware);

router.post('/', messageController.sendMessage);
router.get('/conversations', messageController.getConversations);
router.get('/:otherUserId', messageController.getMessages);
router.put('/:messageId/read', messageController.markAsRead);

module.exports = router;