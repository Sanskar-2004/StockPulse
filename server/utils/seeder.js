const Stock = require('../models/Stock');

const sampleStocks = [
  // ─── Tech ────────────────────────────────────────────────────────────────────
  { symbol: 'AAPL', companyName: 'Apple Inc.', sector: 'Technology', industry: 'Consumer Electronics', currentPrice: 175.50, previousClose: 174.20, open: 174.50, high: 176.00, low: 174.10, marketCap: 2750000000000, volume: 52000000 },
  { symbol: 'MSFT', companyName: 'Microsoft Corporation', sector: 'Technology', industry: 'Software—Infrastructure', currentPrice: 420.20, previousClose: 418.50, open: 419.00, high: 422.50, low: 418.00, marketCap: 3120000000000, volume: 22000000 },
  { symbol: 'GOOGL', companyName: 'Alphabet Inc.', sector: 'Technology', industry: 'Internet Content & Information', currentPrice: 151.60, previousClose: 152.40, open: 152.00, high: 153.10, low: 150.80, marketCap: 1890000000000, volume: 28000000 },
  { symbol: 'AMZN', companyName: 'Amazon.com, Inc.', sector: 'Technology', industry: 'Internet Retail', currentPrice: 178.40, previousClose: 176.10, open: 176.50, high: 179.20, low: 176.00, marketCap: 1850000000000, volume: 35000000 },
  { symbol: 'NVDA', companyName: 'NVIDIA Corporation', sector: 'Technology', industry: 'Semiconductors', currentPrice: 875.00, previousClose: 860.00, open: 865.00, high: 885.00, low: 862.00, marketCap: 2190000000000, volume: 48000000 },
  { symbol: 'TSLA', companyName: 'Tesla, Inc.', sector: 'Technology', industry: 'Auto Manufacturers', currentPrice: 171.05, previousClose: 175.40, open: 174.80, high: 176.00, low: 169.50, marketCap: 545000000000, volume: 85000000 },
  { symbol: 'TCS', companyName: 'Tata Consultancy Services', sector: 'Technology', industry: 'IT Services', currentPrice: 3850.00, previousClose: 3880.00, open: 3870.00, high: 3890.00, low: 3830.00, marketCap: 14000000000000, volume: 2100000 },
  { symbol: 'INFY', companyName: 'Infosys Limited', sector: 'Technology', industry: 'IT Services', currentPrice: 1480.00, previousClose: 1465.00, open: 1470.00, high: 1495.00, low: 1468.00, marketCap: 6100000000000, volume: 4500000 },
  { symbol: 'META', companyName: 'Meta Platforms, Inc.', sector: 'Technology', industry: 'Internet Content & Information', currentPrice: 505.30, previousClose: 498.20, open: 500.10, high: 509.00, low: 499.50, marketCap: 1280000000000, volume: 18000000 },
  
  // ─── Finance ─────────────────────────────────────────────────────────────────
  { symbol: 'JPM', companyName: 'JPMorgan Chase & Co.', sector: 'Finance', industry: 'Banks—Diversified', currentPrice: 195.80, previousClose: 194.50, open: 194.80, high: 196.40, low: 194.20, marketCap: 562000000000, volume: 10500000 },
  { symbol: 'BAC', companyName: 'Bank of America Corporation', sector: 'Finance', industry: 'Banks—Diversified', currentPrice: 37.20, previousClose: 36.85, open: 36.90, high: 37.45, low: 36.80, marketCap: 295000000000, volume: 38000000 },
  { symbol: 'HDFCBANK', companyName: 'HDFC Bank Limited', sector: 'Finance', industry: 'Private Banks', currentPrice: 1450.00, previousClose: 1462.00, open: 1460.00, high: 1465.00, low: 1442.00, marketCap: 11000000000000, volume: 12000000 },
  { symbol: 'SBIN', companyName: 'State Bank of India', sector: 'Finance', industry: 'Public Banks', currentPrice: 770.00, previousClose: 760.00, open: 763.00, high: 778.00, low: 761.00, marketCap: 6800000000000, volume: 15000000 },
  { symbol: 'GS', companyName: 'The Goldman Sachs Group, Inc.', sector: 'Finance', industry: 'Capital Markets', currentPrice: 410.50, previousClose: 408.00, open: 409.00, high: 412.00, low: 407.50, marketCap: 135000000000, volume: 2500000 },
  { symbol: 'MS', companyName: 'Morgan Stanley', sector: 'Finance', industry: 'Capital Markets', currentPrice: 92.40, previousClose: 93.10, open: 93.00, high: 93.60, low: 91.80, marketCap: 150000000000, volume: 7500000 },
  
  // ─── Consumer & Retail ───────────────────────────────────────────────────────
  { symbol: 'WMT', companyName: 'Walmart Inc.', sector: 'Consumer Goods', industry: 'Discount Stores', currentPrice: 60.15, previousClose: 59.80, open: 59.90, high: 60.40, low: 59.75, marketCap: 485000000000, volume: 15000000 },
  { symbol: 'KO', companyName: 'The Coca-Cola Company', sector: 'Consumer Goods', industry: 'Beverages—Non-Alcoholic', currentPrice: 60.50, previousClose: 60.90, open: 60.80, high: 61.10, low: 60.30, marketCap: 260000000000, volume: 12000000 },
  { symbol: 'PG', companyName: 'Procter & Gamble Company', sector: 'Consumer Goods', industry: 'Household & Personal Products', currentPrice: 162.20, previousClose: 161.40, open: 161.60, high: 163.00, low: 161.20, marketCap: 382000000000, volume: 6000000 },
  { symbol: 'NKE', companyName: 'NIKE, Inc.', sector: 'Consumer Goods', industry: 'Footwear & Accessories', currentPrice: 99.50, previousClose: 101.20, open: 100.80, high: 101.40, low: 98.90, marketCap: 150000000000, volume: 8500000 },
  { symbol: 'RELIANCE', companyName: 'Reliance Industries Limited', sector: 'Energy & Industrials', industry: 'Oil & Gas / Retail / Telecom', currentPrice: 2920.00, previousClose: 2905.00, open: 2910.00, high: 2945.00, low: 2901.00, marketCap: 19800000000000, volume: 5800000 },
  { symbol: 'ITC', companyName: 'ITC Limited', sector: 'Consumer Goods', industry: 'Tobacco / FMCG / Hotels', currentPrice: 425.00, previousClose: 422.00, open: 423.00, high: 428.00, low: 421.00, marketCap: 5300000000000, volume: 9800000 },
  
  // ─── Healthcare ──────────────────────────────────────────────────────────────
  { symbol: 'JNJ', companyName: 'Johnson & Johnson', sector: 'Healthcare', industry: 'Drug Manufacturers—General', currentPrice: 156.40, previousClose: 157.10, open: 157.00, high: 157.80, low: 155.90, marketCap: 376000000000, volume: 8000000 },
  { symbol: 'UNH', companyName: 'UnitedHealth Group Incorporated', sector: 'Healthcare', industry: 'Healthcare Plans', currentPrice: 490.50, previousClose: 485.20, open: 486.00, high: 493.00, low: 484.50, marketCap: 452000000000, volume: 3200000 },
  { symbol: 'LLY', companyName: 'Eli Lilly and Company', sector: 'Healthcare', industry: 'Drug Manufacturers—General', currentPrice: 762.00, previousClose: 750.50, open: 753.00, high: 768.00, low: 751.00, marketCap: 724000000000, volume: 4100000 },
  { symbol: 'PFE', companyName: 'Pfizer Inc.', sector: 'Healthcare', industry: 'Drug Manufacturers—General', currentPrice: 27.85, previousClose: 28.10, open: 28.05, high: 28.30, low: 27.70, marketCap: 158000000000, volume: 29000000 },
  { symbol: 'SUNPHARMA', companyName: 'Sun Pharmaceutical Industries', sector: 'Healthcare', industry: 'Pharmaceuticals', currentPrice: 1540.00, previousClose: 1522.00, open: 1528.00, high: 1555.00, low: 1525.00, marketCap: 3700000000000, volume: 1500000 },
  
  // ─── Energy & Basic Materials ────────────────────────────────────────────────
  { symbol: 'XOM', companyName: 'Exxon Mobil Corporation', sector: 'Energy & Industrials', industry: 'Oil & Gas Integrated', currentPrice: 114.30, previousClose: 112.95, open: 113.10, high: 115.00, low: 113.00, marketCap: 456000000000, volume: 16000000 },
  { symbol: 'CVX', companyName: 'Chevron Corporation', sector: 'Energy & Industrials', industry: 'Oil & Gas Integrated', currentPrice: 155.60, previousClose: 154.20, open: 154.50, high: 156.80, low: 154.10, marketCap: 289000000000, volume: 9500000 },
  { symbol: 'BP', companyName: 'BP p.l.c.', sector: 'Energy & Industrials', industry: 'Oil & Gas Integrated', currentPrice: 38.10, previousClose: 37.80, open: 37.95, high: 38.40, low: 37.75, marketCap: 11000000000, volume: 8200000 },
  { symbol: 'CAT', companyName: 'Caterpillar Inc.', sector: 'Energy & Industrials', industry: 'Farm & Heavy Construction Machinery', currentPrice: 360.50, previousClose: 358.00, open: 359.00, high: 364.00, low: 358.00, marketCap: 178000000000, volume: 2100000 },
  { symbol: 'TATASTEEL', companyName: 'Tata Steel Limited', sector: 'Energy & Industrials', industry: 'Steel', currentPrice: 150.00, previousClose: 147.50, open: 148.00, high: 152.00, low: 147.10, marketCap: 1870000000000, volume: 22000000 },
];

const seedStocks = async () => {
  try {
    const count = await Stock.countDocuments();
    if (count > 0) {
      console.log('📈 Stock database already populated. Skipping seeder.');
      return;
    }

    console.log('📈 Seeding stocks...');
    // Clear and create new stocks
    await Stock.deleteMany({});
    
    const usTickers = ['AAPL', 'MSFT', 'GOOGL', 'AMZN', 'NVDA', 'TSLA', 'META', 'JPM', 'BAC', 'GS', 'MS', 'WMT', 'KO', 'PG', 'NKE', 'JNJ', 'UNH', 'LLY', 'PFE', 'XOM', 'CVX', 'BP', 'CAT'];
    const approxRate = 83.5;

    // Save to trigger Mongoose pre-save hook for change and changePercent calculations
    for (const stockData of sampleStocks) {
      const isUs = usTickers.includes(stockData.symbol);
      const mult = isUs ? approxRate : 1;
      
      const inrStockData = {
        ...stockData,
        currentPrice: parseFloat((stockData.currentPrice * mult).toFixed(2)),
        previousClose: parseFloat((stockData.previousClose * mult).toFixed(2)),
        open: parseFloat((stockData.open * mult).toFixed(2)),
        high: parseFloat((stockData.high * mult).toFixed(2)),
        low: parseFloat((stockData.low * mult).toFixed(2)),
      };

      const stock = new Stock(inrStockData);
      await stock.save();
    }

    console.log(`✅ Seeded ${sampleStocks.length} stocks successfully!`);
  } catch (err) {
    console.error('❌ Error seeding stocks:', err);
  }
};

module.exports = { seedStocks };
