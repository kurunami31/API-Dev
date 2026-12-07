const express = require('express');

const router = express.Router();

router.use(require('./lookups.routes'));
router.use('/requests', require('./requests.routes'));

module.exports = router;
