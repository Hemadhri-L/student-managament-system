const router = require('express').Router();
const ctrl = require('../controllers/attendanceController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

router.post('/mark', requireRole('teacher'), ctrl.markAttendance);
router.get('/subject/:subjectId', requireRole('teacher', 'admin'), ctrl.getSubjectAttendance);

// Student endpoints
router.get('/student/me', requireRole('student'), ctrl.getMyAttendance);
router.get('/student/me/full', requireRole('student'), ctrl.getMyFullAttendance);

// Admin
router.get('/admin/overview', requireRole('admin'), ctrl.getAdminOverview);

module.exports = router;