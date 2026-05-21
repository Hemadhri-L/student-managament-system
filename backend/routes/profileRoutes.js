const router = require('express').Router();
const ctrl = require('../controllers/profileController');
const { verifyToken } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(verifyToken);
router.post('/avatar', upload.single('avatar'), ctrl.uploadAvatar);
router.put('/', ctrl.updateProfile);

module.exports = router;