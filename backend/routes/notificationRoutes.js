const router = require('express').Router();
const ctrl = require('../controllers/notificationController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);
router.get('/me', ctrl.myInbox);
router.get('/me/unread-count', ctrl.unreadCount);
router.put('/read-all', ctrl.markAllRead);
router.put('/:id/read', ctrl.markRead);

router.post('/', requireRole('admin', 'teacher'), ctrl.send);
router.get('/', requireRole('admin'), ctrl.listAll);

module.exports = router;