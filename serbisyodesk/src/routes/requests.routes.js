const express = require('express');
const controller = require('../controllers/requests.controller');

const router = express.Router();

// /summary must come before /:id, otherwise Express would treat
// "summary" as an id and return a 400.
router.get('/summary', controller.getSummary);

router.get('/', controller.listRequests);
router.post('/', controller.createRequest);

router.get('/:id', controller.getRequest);
router.put('/:id', controller.replaceRequest);
router.patch('/:id', controller.patchRequest);
router.delete('/:id', controller.deleteRequest);

module.exports = router;
