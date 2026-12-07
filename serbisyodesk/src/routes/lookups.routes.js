const express = require('express');
const controller = require('../controllers/lookups.controller');

const router = express.Router();

router.get('/health', controller.getHealth);
router.get('/categories', controller.listCategories);
router.get('/staff', controller.listStaff);

module.exports = router;
