const express = require('express');
const router = express.Router();
const { upload, uploadController } = require('../controllers/upload.controller');
const { authenticate } = require('../middlewares/auth.middleware');

router.post('/comprovantes', authenticate, upload.array('files', 10), (req, res) => {
  uploadController.uploadComprovantes(req, res);
});

module.exports = router;