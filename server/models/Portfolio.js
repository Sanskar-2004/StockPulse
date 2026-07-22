const mongoose = require('mongoose');

const holdingSchema = new mongoose.Schema({
  stock: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Stock',
    required: true,
  },
  symbol: { type: String, required: true, uppercase: true },
  companyName: { type: String, required: true },
  quantity: { type: Number, required: true, min: 0 },
  avgBuyPrice: { type: Number, required: true, min: 0 },
  totalInvested: { type: Number, required: true, min: 0 },
  sector: { type: String },
});

const portfolioSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    holdings: [holdingSchema],
    totalInvested: {
      type: Number,
      default: 0,
    },
    realizedPnL: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

portfolioSchema.pre('save', function () {
  this.totalInvested = Math.max(0, this.holdings.reduce((sum, h) => sum + (h.totalInvested || 0), 0));
});

module.exports = mongoose.model('Portfolio', portfolioSchema);
