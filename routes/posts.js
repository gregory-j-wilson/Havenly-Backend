const express = require('express');
const router = express.Router();
const postController = require('../controllers/postController');
const authMiddleware = require('../middleware/auth');
const { validatePost } = require('../middleware/validation');

// All routes require authentication
router.use(authMiddleware);

router.post('/', validatePost, postController.createPost);
router.get('/group/:groupId', postController.getPostsByGroup);
router.get('/:postId', postController.getPostById);
router.post('/:postId/comments', postController.addComment);
router.get('/:postId/comments', postController.getCommentsByPost);

module.exports = router;