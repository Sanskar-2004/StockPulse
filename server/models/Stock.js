const mongoose = require('mongoose');

const stockSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    companyName: {
      type: String,
      required: true,
      trim: true,
    },
    sector: {
      type: String,
      required: true,
      trim: true,
    },
    industry: {
      type: String,
      required: true,
      trim: true,
    },
    currentPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    previousClose: {
      type: Number,
      required: true,
      min: 0,
    },
    open: {
      type: Number,
      required: true,
      min: 0,
    },
    high: {
      type: Number,
      required: true,
      min: 0,
    },
    low: {
      type: Number,
      required: true,
      min: 0,
    },
    close: {
      type: Number,
      min: 0,
    },
    marketCap: {
      type: Number,
      required: true,
    },
    volume: {
      type: Number,
      required: true,
      default: 0,
    },
    logo: {
      type: String,
      default: '',
    },
    change: {
      type: Number,
      default: 0,
    },
    changePercent: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

// Virtual for calculating price change dynamically
stockSchema.pre('save', function () {
  this.change = parseFloat((this.currentPrice - this.previousClose).toFixed(2));
  this.changePercent = parseFloat(((this.change / this.previousClose) * 100).toFixed(2));
  
  // Track high and low bounds for the current trading session
  if (this.currentPrice > this.high) {
    this.high = this.currentPrice;
  }
  if (this.currentPrice < this.low) {
    this.low = this.currentPrice;
  }
});

// Indexes for fast searching and discovery
stockSchema.index({ sector: 1 });
stockSchema.index({ changePercent: -1 }); // Top Gainers
stockSchema.index({ changePercent: 1 });  // Top Losers
stockSchema.index({ volume: -1 });         // Most Active

module.exports = mongoose.model('Stock', stockSchema);
