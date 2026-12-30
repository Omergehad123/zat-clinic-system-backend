const express = require('express');
const router = express.Router();
const { getPartners, createPartner, updatePartner, deletePartner } = require('../controllers/partner.controller');
const { protect } = require('../middleware/auth.middleware');
const { authorize } = require('../middleware/role.middleware');

router.use(protect);

router.get('/', authorize('super_admin', 'branch_manager', 'accountant'), getPartners);
router.post('/', authorize('super_admin'), createPartner);
router.put('/:id', authorize('super_admin'), updatePartner);
router.delete('/:id', authorize('super_admin'), deletePartner);

module.exports = router;
