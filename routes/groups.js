const express = require('express');
const router = express.Router();
const groupController = require('../controllers/groupController');
const authMiddleware = require('../middleware/auth');
const { validateGroup } = require('../middleware/validation');

// All routes require authentication
router.use(authMiddleware);

router.post('/', validateGroup, groupController.createGroup);
router.get('/', groupController.getGroups);
router.get('/:groupId', groupController.getGroupById);
router.post('/:groupId/join', groupController.joinGroup);
router.delete('/:groupId/leave', groupController.leaveGroup);
router.get('/:groupId/members', groupController.getGroupMembers);

module.exports = router;