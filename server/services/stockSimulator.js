const Stock = require('../models/Stock');

let intervalId = null;

/**
 * Generates a realistic random walk price change
 * Returns a new price and recalculates session metrics
 */
const simulatePriceChange = (currentPrice, previousClose) => {
  // Random change percentage between -0.45% and +0.50% (gives a slight positive bias)
  const percentChange = (Math.random() * 0.95 - 0.45) / 100;
  
  // Calculate new price
  let newPrice = currentPrice * (1 + percentChange);
  
  // Keep prices above zero and round to 2 decimal places
  newPrice = Math.max(0.01, parseFloat(newPrice.toFixed(2)));
  
  return newPrice;
};

/**
 * Starts the stock simulation interval
 */
const startStockSimulation = (io) => {
  if (intervalId) {
    clearInterval(intervalId);
  }

  console.log('📡 Real-time Stock Simulation Engine starting...');

  // Run simulation every 2 seconds
  intervalId = setInterval(async () => {
    try {
      const stocks = await Stock.find();
      if (!stocks || stocks.length === 0) return;

      const updates = [];

      for (const stock of stocks) {
        const oldPrice = stock.currentPrice;
        const newPrice = simulatePriceChange(oldPrice, stock.previousClose);
        
        // Mutate volume slightly
        const additionalVolume = Math.floor(Math.random() * 500) + 10;
        
        // Update stock object (which triggers pre-save changes calculations on save)
        stock.currentPrice = newPrice;
        stock.volume += additionalVolume;

        // Perform Mongoose save to execute pre-save hooks
        await stock.save();

        updates.push({
          symbol: stock.symbol,
          currentPrice: stock.currentPrice,
          previousPrice: oldPrice,
          change: stock.change,
          changePercent: stock.changePercent,
          volume: stock.volume,
          high: stock.high,
          low: stock.low,
        });
      }

      // Broadcast update packet to all connected sockets
      io.emit('price:update', updates);
      
    } catch (err) {
      console.error('❌ Error during stock price simulation tick:', err);
    }
  }, 2000);
};

/**
 * Stops the simulation interval
 */
const stopStockSimulation = () => {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
    console.log('📡 Stock Simulation Engine stopped.');
  }
};

const isSimulationRunning = () => {
  return intervalId !== null;
};

module.exports = {
  startStockSimulation,
  stopStockSimulation,
  isSimulationRunning,
};
