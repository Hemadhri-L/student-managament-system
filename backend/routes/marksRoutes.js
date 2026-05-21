const router = require('express').Router();
const ctrl = require('../controllers/marksController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);
router.post('/save', requireRole('teacher'), ctrl.saveMarks);
router.put('/publish', requireRole('teacher', 'admin'), ctrl.togglePublish);
router.get('/subject/:subjectId', requireRole('teacher', 'admin'), ctrl.getSubjectMarks);
router.get('/student/me', requireRole('student'), ctrl.getMyMarks);

module.exports = router;