const mongoose = require('mongoose');

const partnerSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'اسم الشريك مطلوب'],
      trim: true
    },
    branchId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Branch',
      required: [true, 'الفرع مطلوب']
    },
    percentage: {
      type: Number,
      required: [true, 'نسبة الشراكة مطلوبة'],
      min: [0.01, 'النسبة يجب أن تكون أكبر من 0'],
      max: [100, 'النسبة لا يمكن أن تتجاوز 100%']
    },
    notes: {
      type: String,
      trim: true,
      default: ''
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Partner', partnerSchema);
