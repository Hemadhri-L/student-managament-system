const router = require('express').Router();
const ctrl = require('../controllers/feesController');
const { verifyToken, requireRole } = require('../middleware/auth');

router.use(verifyToken);
router.get('/', requireRole('admin'), ctrl.getAllFees);
router.get('/me', requireRole('student'), ctrl.getMyFees);
router.post('/', requireRole('admin'), ctrl.createFee);
router.put('/:id', requireRole('admin'), ctrl.updateFee);
router.delete('/:id', requireRole('admin'), ctrl.deleteFee);

module.exports = router;