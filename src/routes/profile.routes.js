const express = require('express');
const { uploadResume, getMatches, updateStatus, runNow } = require('../controllers/profile.controller');
const upload = require('../utils/upload.middleware');

const router = express.Router();

router.post('/upload',                              upload.single('resume'), uploadResume);
router.get('/:email/matches',                       getMatches);
router.patch('/:email/matches/:applicationId/status', updateStatus);
router.post('/:email/run-now',                      runNow);

module.exports = router;
