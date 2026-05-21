const router = require('express').Router();
const ctrl = require('../controllers/userController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);

router.get('/students', requireRole('admin', 'teacher'), ctrl.getAllStudents);
router.get('/teachers', requireRole('admin'), ctrl.getAllTeachers);
router.post('/promote/:userId', requireRole('admin'), ctrl.promoteToTeacher);
router.put('/students/:id/assign', requireRole('admin'), ctrl.assignStudent);
router.delete('/:id', requireRole('admin'), ctrl.deleteUser);
router.get('/dashboard-stats', requireRole('admin'), ctrl.getDashboardStats);

module.exports = router;