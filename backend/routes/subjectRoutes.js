const router = require('express').Router();
const ctrl = require('../controllers/subjectController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', ctrl.getAll);
router.get('/my', requireRole('teacher'), ctrl.mySubjects);
router.get('/student', requireRole('student'), ctrl.studentSubjects);
router.post('/', requireRole('admin'), ctrl.create);
router.put('/:id', requireRole('admin'), ctrl.update);
router.delete('/:id', requireRole('admin'), ctrl.remove);
router.post('/assign-teacher', requireRole('admin'), ctrl.assignTeacher);
router.delete('/assign-teacher', requireRole('admin'), ctrl.unassignTeacher);

module.exports = router;