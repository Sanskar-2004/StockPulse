import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Star, StarOff, TrendingUp, TrendingDown, Plus, Search, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { selectWatchlist, setWatchlist, addWatchlistItem, removeWatchlistItem } from '../../redux/slices/watchlistSlice';
import { selectAllStocks } from '../../redux/slices/stocksSlice';
import watchlistService from '../../services/watchlistService';
import TradeModal from '../../components/trade/TradeModal';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 14 },
  visible: { opacity: 1, y: 0 },
};

const WatchlistPage = () => {
  const dispatch = useDispatch();
  const watchlist = useSelector(selectWatchlist);
  const stocks = useSelector(selectAllStocks);
  const [search, setSearch] = useState('');
  const [addSearch, setAddSearch] = useState('');
  const [showAddPanel, setShowAddPanel] = useState(false);
  const [tradeModal, setTradeModal] = useState(null);
  const [loadingSymbol, setLoadingSymbol] = useState(null);

  useEffect(() => {
    watchlistService.getWatchlist()
      .then((res) => dispatch(setWatchlist(res.data?.data || [])))
      .catch(console.error);
  }, [dispatch]);

  const handleAdd = async (symbol) => {
    setLoadingSymbol(symbol);
    try {
      const res = await watchlistService.addToWatchlist(symbol);
      dispatch(addWatchlistItem({ symbol, companyName: stocks.find(s => s.symbol === symbol)?.companyName, addedAt: new Date().toISOString() }));
      toast.success(`${symbol} added to watchlist ⭐`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add to watchlist');
    } finally {
      setLoadingSymbol(null);
    }
  };

  const handleRemove = async (symbol) => {
    setLoadingSymbol(symbol);
    try {
      await watchlistService.removeFromWatchlist(symbol);
      dispatch(removeWatchlistItem(symbol));
      toast.success(`${symbol} removed from watchlist`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove');
    } finally {
      setLoadingSymbol(null);
    }
  };

  // Enrich watchlist items with live prices
  const enriched = watchlist
    .map((item) => {
      const stock = stocks.find((s) => s.symbol === item.symbol);
      return { ...item, ...stock };
    })
    .filter((item) => !search || item.symbol?.toLowerCase().includes(search.toLowerCase()) || item.companyName?.toLowerCase().includes(search.toLowerCase()));

  // Stocks not yet in watchlist (for add panel)
  const watchlistSymbols = new Set(watchlist.map((w) => w.symbol));
  const availableToAdd = stocks
    .filter((s) => !watchlistSymbols.has(s.symbol))
    .filter((s) => !addSearch || s.symbol.toLowerCase().includes(addSearch.toLowerCase()) || s.companyName?.toLowerCase().includes(addSearch.toLowerCase()));

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>Watchlist</h1>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
            {watchlist.length} stock{watchlist.length !== 1 ? 's' : ''} watched · Prices update every 2s
          </p>
        </div>
        <button
          onClick={() => setShowAddPanel((v) => !v)}
          className="btn btn-primary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Plus size={14} />
          {showAddPanel ? 'Close' : 'Add Stock'}
        </button>
      </motion.div>

      {/* Add Stock Panel */}
      {showAddPanel && (
        <motion.div
          className="card"
          variants={cardVariants}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          style={{ marginBottom: 20 }}
        >
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 12 }}>Add to Watchlist</div>
          <div style={{ position: 'relative', marginBottom: 12 }}>
            <Search size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
            <input
              type="text"
              placeholder="Search stocks to add..."
              value={addSearch}
              onChange={(e) => setAddSearch(e.target.value)}
              className="input"
              style={{ paddingLeft: 34 }}
              autoFocus
            />
          </div>
          <div style={{ maxHeight: 220, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {availableToAdd.slice(0, 12).map((stock) => {
              const isUp = (stock.changePercent || 0) >= 0;
              return (
                <div key={stock.symbol} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  padding: '8px 10px', borderRadius: 10, background: 'var(--surface-2)',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 30, height: 30, borderRadius: 7, background: 'var(--surface-3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)', flexShrink: 0 }}>
                      {stock.symbol?.slice(0, 2)}
                    </div>
                    <div>
                      <div style={{ fontSize: 13, fontWeight: 600 }}>{stock.symbol}</div>
                      <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{stock.companyName}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 12, fontWeight: 600, color: isUp ? 'var(--success)' : 'var(--danger)' }}>
                      {isUp ? '+' : ''}{fmt(stock.changePercent)}%
                    </span>
                    <button
                      onClick={() => handleAdd(stock.symbol)}
                      disabled={loadingSymbol === stock.symbol}
                      className="btn btn-sm btn-primary"
                      style={{ padding: '4px 12px', fontSize: 11 }}
                    >
                      {loadingSymbol === stock.symbol ? '...' : '+ Watch'}
                    </button>
                  </div>
                </div>
              );
            })}
            {availableToAdd.length === 0 && (
              <div style={{ color: 'var(--text-tertiary)', fontSize: 13, padding: '12px 0', textAlign: 'center' }}>
                All available stocks are already in your watchlist!
              </div>
            )}
          </div>
        </motion.div>
      )}

      {/* Search Filter */}
      {watchlist.length > 0 && (
        <motion.div variants={cardVariants} style={{ marginBottom: 16, position: 'relative' }}>
          <Search size={13} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)', pointerEvents: 'none' }} />
          <input
            type="text"
            placeholder="Filter watchlist..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input"
            style={{ paddingLeft: 34 }}
          />
        </motion.div>
      )}

      {/* Watchlist Grid */}
      {watchlist.length === 0 ? (
        <motion.div variants={cardVariants} className="card" style={{ textAlign: 'center', padding: 48 }}>
          <Star size={40} style={{ color: 'var(--text-tertiary)', opacity: 0.4, marginBottom: 12 }} />
          <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 6 }}>Your watchlist is empty</div>
          <div style={{ fontSize: 13, color: 'var(--text-tertiary)', marginBottom: 20 }}>
            Click "Add Stock" to start watching your favourite stocks
          </div>
          <button onClick={() => setShowAddPanel(true)} className="btn btn-primary btn-sm">
            <Plus size={14} /> Add your first stock
          </button>
        </motion.div>
      ) : (
        <motion.div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }} variants={containerVariants}>
          {enriched.map((item) => {
            const isUp = (item.changePercent || 0) >= 0;
            return (
              <motion.div key={item.symbol} className="card card-sm" variants={cardVariants} style={{ position: 'relative' }}>
                {/* Remove button */}
                <button
                  onClick={() => handleRemove(item.symbol)}
                  disabled={loadingSymbol === item.symbol}
                  style={{
                    position: 'absolute', top: 12, right: 12, border: 'none', background: 'transparent',
                    cursor: 'pointer', color: 'var(--text-tertiary)', padding: 4, borderRadius: 6,
                    transition: 'color 0.15s',
                  }}
                  title="Remove from watchlist"
                  onMouseEnter={(e) => (e.target.style.color = 'var(--danger)')}
                  onMouseLeave={(e) => (e.target.style.color = 'var(--text-tertiary)')}
                >
                  <Trash2 size={14} />
                </button>

                {/* Stock header */}
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
                  <div style={{
                    width: 38, height: 38, borderRadius: 10, flexShrink: 0,
                    background: isUp ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 12, fontWeight: 700, color: isUp ? 'var(--success)' : 'var(--danger)',
                  }}>
                    {item.symbol?.slice(0, 2)}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: 14 }}>{item.symbol}</div>
                    <div style={{ fontSize: 11, color: 'var(--text-tertiary)', maxWidth: 150, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {item.companyName}
                    </div>
                  </div>
                </div>

                {/* Price */}
                <div style={{ marginBottom: 12 }}>
                  <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 2 }}>
                    ₹{fmt(item.currentPrice)}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isUp ? 'var(--success)' : 'var(--danger)', fontWeight: 600, fontSize: 13 }}>
                    {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {isUp ? '+' : ''}{fmt(item.changePercent)}% ({isUp ? '+' : ''}₹{fmt(item.change)})
                  </div>
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
                  {[
                    { label: 'H', value: `₹${fmt(item.high)}`, color: 'var(--success)' },
                    { label: 'L', value: `₹${fmt(item.low)}`, color: 'var(--danger)' },
                  ].map(({ label, value, color }) => (
                    <div key={label} style={{ flex: 1, background: 'var(--surface-2)', borderRadius: 8, padding: '6px 10px' }}>
                      <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginBottom: 2 }}>{label}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color }}>{value}</div>
                    </div>
                  ))}
                </div>

                {/* Trade buttons */}
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    onClick={() => setTradeModal({ symbol: item.symbol, type: 'BUY' })}
                    className="btn btn-sm btn-success"
                    style={{ flex: 1 }}
                  >Buy</button>
                  <button
                    onClick={() => setTradeModal({ symbol: item.symbol, type: 'SELL' })}
                    className="btn btn-sm btn-danger"
                    style={{ flex: 1 }}
                  >Sell</button>
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      )}

      {/* Trade Modal */}
      {tradeModal && (
        <TradeModal
          symbol={tradeModal.symbol}
          defaultType={tradeModal.type}
          onClose={() => setTradeModal(null)}
        />
      )}
    </motion.div>
  );
};

export default WatchlistPage;
