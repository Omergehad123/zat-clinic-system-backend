const Partner = require('../models/Partner');
const Branch = require('../models/Branch');
const { logAudit } = require('../utils/audit.utils');

const formatPartner = (p) => ({
  id: p._id.toString(),
  _id: p._id.toString(),
  name: p.name,
  branchId: p.branchId?._id ? p.branchId._id.toString() : p.branchId?.toString(),
  branchName: p.branchId?.name || 'غير محدد',
  percentage: Number(p.percentage || 0),
  notes: p.notes || '',
  createdAt: p.createdAt,
  updatedAt: p.updatedAt
});

// GET /api/partners
const getPartners = async (req, res, next) => {
  try {
    const query = {};
    if (req.user.role !== 'super_admin') {
      query.branchId = req.user.branchId;
    } else if (req.query.branchId && req.query.branchId !== 'all') {
      query.branchId = req.query.branchId;
    }

    const partners = await Partner.find(query)
      .populate('branchId', 'name status')
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      count: partners.length,
      data: partners.map(formatPartner)
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/partners
const createPartner = async (req, res, next) => {
  try {
    const { name, branchId, percentage, notes } = req.body;
    const pct = Number(percentage);

    if (!name || !name.trim()) {
      return res.status(400).json({ success: false, message: 'اسم الشريك مطلوب' });
    }
    if (!branchId) {
      return res.status(400).json({ success: false, message: 'الفرع مطلوب' });
    }
    if (isNaN(pct) || pct <= 0 || pct > 100) {
      return res.status(400).json({ success: false, message: 'نسبة الشراكة يجب أن تكون بين 0.01% و 100%' });
    }

    const branch = await Branch.findById(branchId);
    if (!branch) {
      return res.status(404).json({ success: false, message: 'الفرع غير موجود' });
    }

    const existingPartners = await Partner.find({ branchId });
    const currentTotalPct = existingPartners.reduce((sum, p) => sum + Number(p.percentage || 0), 0);
    if (currentTotalPct + pct > 100.0001) {
      return res.status(400).json({
        success: false,
        message: `إجمالي نسب الشركاء في فرع "${branch.name}" لا يمكن أن يتجاوز 100% (المتاح حالياً: ${Number((100 - currentTotalPct).toFixed(2))}%)`
      });
    }

    const partner = await Partner.create({
      name: name.trim(),
      branchId,
      percentage: pct,
      notes: notes ? notes.trim() : ''
    });

    await partner.populate('branchId', 'name status');

    await logAudit({
      user: req.user,
      action: 'CREATE_PARTNER',
      entity: 'Partner',
      entityId: partner._id,
      metadata: { partnerName: partner.name, branchName: branch.name, percentage: pct }
    });

    res.status(201).json({
      success: true,
      data: formatPartner(partner)
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/partners/:id
const updatePartner = async (req, res, next) => {
  try {
    const { name, branchId, percentage, notes } = req.body;
    const partner = await Partner.findById(req.params.id);

    if (!partner) {
      return res.status(404).json({ success: false, message: 'الشريك غير موجود' });
    }

    const targetBranchId = branchId || partner.branchId.toString();
    const pct = percentage !== undefined ? Number(percentage) : Number(partner.percentage);

    if (isNaN(pct) || pct <= 0 || pct > 100) {
      return res.status(400).json({ success: false, message: 'نسبة الشراكة يجب أن تكون بين 0.01% و 100%' });
    }

    const branch = await Branch.findById(targetBranchId);
    if (!branch) {
      return res.status(404).json({ success: false, message: 'الفرع غير موجود' });
    }

    const otherPartners = await Partner.find({
      branchId: targetBranchId,
      _id: { $ne: partner._id }
    });
    const otherTotalPct = otherPartners.reduce((sum, p) => sum + Number(p.percentage || 0), 0);
    if (otherTotalPct + pct > 100.0001) {
      return res.status(400).json({
        success: false,
        message: `إجمالي نسب الشركاء في فرع "${branch.name}" لا يمكن أن يتجاوز 100% (المتاح حالياً: ${Number((100 - otherTotalPct).toFixed(2))}%)`
      });
    }

    if (name !== undefined && name.trim()) partner.name = name.trim();
    partner.branchId = targetBranchId;
    partner.percentage = pct;
    if (notes !== undefined) partner.notes = notes.trim();

    await partner.save();
    await partner.populate('branchId', 'name status');

    await logAudit({
      user: req.user,
      action: 'UPDATE_PARTNER',
      entity: 'Partner',
      entityId: partner._id,
      metadata: { partnerName: partner.name, branchName: branch.name, percentage: pct }
    });

    res.json({
      success: true,
      data: formatPartner(partner)
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/partners/:id
const deletePartner = async (req, res, next) => {
  try {
    const partner = await Partner.findById(req.params.id).populate('branchId', 'name');
    if (!partner) {
      return res.status(404).json({ success: false, message: 'الشريك غير موجود' });
    }

    await Partner.deleteOne({ _id: partner._id });

    await logAudit({
      user: req.user,
      action: 'DELETE_PARTNER',
      entity: 'Partner',
      entityId: partner._id,
      metadata: { partnerName: partner.name, branchName: partner.branchId?.name || '' }
    });

    res.json({
      success: true,
      message: 'تم حذف الشريك بنجاح'
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getPartners, createPartner, updatePartner, deletePartner };
