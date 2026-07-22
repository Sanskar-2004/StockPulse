import React, { useState, useMemo, useCallback } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Search, TrendingUp, TrendingDown, SlidersHorizontal, Star, Activity, Sparkles, ChevronLeft, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { selectAllStocks } from '../../redux/slices/stocksSlice';
import { selectWatchlist, addWatchlistItem, removeWatchlistItem } from '../../redux/slices/watchlistSlice';
import watchlistService from '../../services/watchlistService';
import TradeModal from '../../components/trade/TradeModal';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const fmtVolume = (n) => {
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)}L`;
  return n?.toLocaleString('en-IN') ?? '—';
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.04 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: { opacity: 1, y: 0 },
};

const MarketsPage = () => {
  const dispatch = useDispatch();
  const stocks = useSelector(selectAllStocks);
  const watchlist = useSelector(selectWatchlist);
  const watchlistSymbols = useMemo(() => new Set(watchlist.map((w) => w.symbol)), [watchlist]);

  const [search, setSearch] = useState('');
  const [sectorFilter, setSectorFilter] = useState('All');
  const [sortBy, setSortBy] = useState('symbol');
  const [sortOrder, setSortOrder] = useState('asc');
  const [tradeModal, setTradeModal] = useState(null);
  const [watchingSymbol, setWatchingSymbol] = useState(null);
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'gainers' | 'losers' | 'volume'
  const [currentPage, setCurrentPage] = useState(1);

  const toggleWatch = useCallback(async (stock) => {
    const isWatching = watchlistSymbols.has(stock.symbol);
    setWatchingSymbol(stock.symbol);
    try {
      if (isWatching) {
        await watchlistService.removeFromWatchlist(stock.symbol);
        dispatch(removeWatchlistItem(stock.symbol));
        toast.success(`${stock.symbol} removed from watchlist`);
      } else {
        await watchlistService.addToWatchlist(stock.symbol);
        dispatch(addWatchlistItem({ symbol: stock.symbol, companyName: stock.companyName, sector: stock.sector, addedAt: new Date().toISOString() }));
        toast.success(`${stock.symbol} added to watchlist ⭐`);
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update watchlist');
    } finally {
      setWatchingSymbol(null);
    }
  }, [watchlistSymbols, dispatch]);

  const sectors = useMemo(() => {
    const s = new Set(stocks.map((s) => s.sector).filter(Boolean));
    return ['All', ...Array.from(s).sort()];
  }, [stocks]);

  const toggleSort = useCallback((col) => {
    if (sortBy === col) setSortOrder((o) => (o === 'asc' ? 'desc' : 'asc'));
    else { setSortBy(col); setSortOrder('asc'); }
  }, [sortBy]);

  const SortIcon = ({ col }) => (
    <span style={{ fontSize: 10, marginLeft: 3, opacity: sortBy === col ? 1 : 0.3 }}>
      {sortBy === col ? (sortOrder === 'asc' ? '↑' : '↓') : '↕'}
    </span>
  );

  const filtered = useMemo(() => {
    let list = [...stocks];

    // Discovery Tab Filter & Default Sort overrides
    if (activeTab === 'gainers') {
      list.sort((a, b) => (b.changePercent || 0) - (a.changePercent || 0));
    } else if (activeTab === 'losers') {
      list.sort((a, b) => (a.changePercent || 0) - (b.changePercent || 0));
    } else if (activeTab === 'volume') {
      list.sort((a, b) => (b.volume || 0) - (a.volume || 0));
    }

    if (search) {
      const q = search.toLowerCase();
      list = list.filter((s) => s.symbol.toLowerCase().includes(q) || s.companyName?.toLowerCase().includes(q));
    }
    if (sectorFilter !== 'All') list = list.filter((s) => s.sector === sectorFilter);

    // Apply manual sort only if on 'all' tab or sorting headers explicitly clicked
    if (activeTab === 'all') {
      list.sort((a, b) => {
        let av = a[sortBy], bv = b[sortBy];
        if (typeof av === 'string') av = av.toLowerCase();
        if (typeof bv === 'string') bv = bv.toLowerCase();
        return sortOrder === 'asc' ? (av > bv ? 1 : -1) : (av < bv ? 1 : -1);
      });
    }

    return list;
  }, [stocks, search, sectorFilter, sortBy, sortOrder, activeTab]);

  // Pagination parameters
  const pageSize = 8;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filtered.slice(start, start + pageSize);
  }, [filtered, currentPage]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    setCurrentPage(1);
  };

  const handleSearchChange = (e) => {
    setSearch(e.target.value);
    setCurrentPage(1);
  };

  const handleSectorChange = (e) => {
    setSectorFilter(e.target.value);
    setCurrentPage(1);
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>Markets</h1>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
          Discover and track {stocks.length} assets with live pricing feeds
        </p>
      </motion.div>

      {/* Discovery Tabs */}
      <motion.div variants={cardVariants} style={{ display: 'flex', gap: 2, background: 'var(--surface-2)', borderRadius: 12, padding: 4, marginBottom: 16, width: 'fit-content' }}>
        {[
          { id: 'all', label: 'All Stocks', icon: Sparkles },
          { id: 'gainers', label: 'Top Gainers', icon: TrendingUp },
          { id: 'losers', label: 'Top Losers', icon: TrendingDown },
          { id: 'volume', label: 'Most Active', icon: Activity },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSel = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                padding: '8px 16px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                fontWeight: 600, fontSize: 12, transition: 'all 0.15s',
                background: isSel ? 'var(--surface-1)' : 'transparent',
                color: isSel ? 'var(--text-primary)' : 'var(--text-secondary)',
                boxShadow: isSel ? 'var(--shadow-sm)' : 'none',
              }}
            >
              <Icon size={13} color={isSel ? 'var(--brand-primary)' : 'var(--text-secondary)'} />
              {tab.label}
            </button>
          );
        })}
      </motion.div>

      {/* Filters */}
      <motion.div variants={cardVariants} style={{ display: 'flex', gap: 10, marginBottom: 20, flexWrap: 'wrap' }}>
        <div style={{ position: 'relative', flex: 1, minWidth: 200 }}>
          <Search size={14} style={{
            position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)',
            color: 'var(--text-tertiary)', pointerEvents: 'none',
          }} />
          <input
            type="text"
            placeholder="Search by symbol or company..."
            value={search}
            onChange={handleSearchChange}
            className="input"
            style={{ paddingLeft: 34 }}
          />
        </div>
        <select
          value={sectorFilter}
          onChange={handleSectorChange}
          className="input"
          style={{ maxWidth: 200 }}
        >
          {sectors.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-tertiary)', fontSize: 12 }}>
          <SlidersHorizontal size={13} />
          <span>{filtered.length} results</span>
        </div>
      </motion.div>

      {/* Stock Table */}
      <motion.div className="card" style={{ padding: 0 }} variants={cardVariants}>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('symbol')}>
                  Symbol <SortIcon col="symbol" />
                </th>
                <th>Company</th>
                <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('currentPrice')}>
                  Price <SortIcon col="currentPrice" />
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('changePercent')}>
                  Change % <SortIcon col="changePercent" />
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('volume')}>
                  Volume <SortIcon col="volume" />
                </th>
                <th>Sector</th>
                <th>High / Low</th>
                <th>Watch</th>
                <th>Trade</th>
              </tr>
            </thead>
            <tbody>
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', padding: 32, color: 'var(--text-tertiary)' }}>
                    No stocks match your search criteria
                  </td>
                </tr>
              ) : (
                paginated.map((stock) => {
                  const isUp = (stock.changePercent || 0) >= 0;
                  return (
                    <tr key={stock.symbol}>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{
                            width: 30, height: 30, borderRadius: 6,
                            background: isUp ? 'var(--success-subtle)' : 'var(--danger-subtle)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            fontSize: 10, fontWeight: 700, flexShrink: 0,
                            color: isUp ? 'var(--success)' : 'var(--danger)',
                          }}>
                            {stock.symbol?.slice(0, 2)}
                          </div>
                          <Link
                            to={`/stocks/${stock.symbol}`}
                            style={{ fontWeight: 700, color: 'var(--brand-primary)', textDecoration: 'none', fontSize: 13 }}
                            className="hover-underline"
                          >
                            {stock.symbol}
                          </Link>
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {stock.companyName}
                      </td>
                      <td style={{ fontWeight: 700, fontSize: 13, color: 'var(--text-primary)' }}>
                        ₹{fmt(stock.currentPrice)}
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4, color: isUp ? 'var(--success)' : 'var(--danger)', fontWeight: 600, fontSize: 13 }}>
                          {isUp ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
                          {isUp ? '+' : ''}{fmt(stock.changePercent)}%
                        </div>
                        <div style={{ fontSize: 11, color: isUp ? 'var(--success)' : 'var(--danger)' }}>
                          {isUp ? '+' : ''}₹{fmt(stock.change)}
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{fmtVolume(stock.volume)}</td>
                      <td>
                        <span className="badge" style={{ fontSize: 10 }}>{stock.sector}</span>
                      </td>
                      <td style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                        <span style={{ color: 'var(--success)' }}>H: ₹{fmt(stock.high)}</span>
                        <span style={{ margin: '0 4px', color: 'var(--text-tertiary)' }}>·</span>
                        <span style={{ color: 'var(--danger)' }}>L: ₹{fmt(stock.low)}</span>
                      </td>
                      <td>
                        <button
                          onClick={() => toggleWatch(stock)}
                          disabled={watchingSymbol === stock.symbol}
                          title={watchlistSymbols.has(stock.symbol) ? 'Remove from watchlist' : 'Add to watchlist'}
                          style={{
                            border: 'none', background: 'transparent', cursor: 'pointer', padding: 6,
                            color: watchlistSymbols.has(stock.symbol) ? '#F59E0B' : 'var(--text-tertiary)',
                            transition: 'color 0.15s, transform 0.15s', borderRadius: 6,
                            transform: watchingSymbol === stock.symbol ? 'scale(0.85)' : 'scale(1)',
                          }}
                        >
                          <Star size={14} fill={watchlistSymbols.has(stock.symbol) ? '#F59E0B' : 'none'} />
                        </button>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => setTradeModal({ symbol: stock.symbol, type: 'BUY' })}
                            className="btn btn-sm btn-success"
                            style={{ padding: '4px 12px', fontSize: 12 }}
                          >Buy</button>
                          <button
                            onClick={() => setTradeModal({ symbol: stock.symbol, type: 'SELL' })}
                            className="btn btn-sm btn-danger"
                            style={{ padding: '4px 12px', fontSize: 12 }}
                          >Sell</button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {totalPages > 1 && (
          <div style={{
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '12px 20px', borderTop: '1px solid var(--border-subtle)',
            background: 'var(--surface-1)'
          }}>
            <span style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
              Showing {Math.min(filtered.length, (currentPage - 1) * pageSize + 1)}-{Math.min(filtered.length, currentPage * pageSize)} of {filtered.length} stocks
            </span>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
                className="btn btn-secondary"
                style={{ padding: 6, borderRadius: 8, display: 'flex', alignItems: 'center' }}
              >
                <ChevronLeft size={14} />
              </button>
              {Array.from({ length: totalPages }).map((_, i) => {
                const p = i + 1;
                return (
                  <button
                    key={p}
                    onClick={() => setCurrentPage(p)}
                    style={{
                      border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 700,
                      width: 28, height: 28, borderRadius: 8,
                      background: currentPage === p ? 'var(--brand-primary)' : 'transparent',
                      color: currentPage === p ? '#fff' : 'var(--text-secondary)',
                      transition: 'all 0.15s'
                    }}
                  >
                    {p}
                  </button>
                );
              })}
              <button
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
                className="btn btn-secondary"
                style={{ padding: 6, borderRadius: 8, display: 'flex', alignItems: 'center' }}
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </motion.div>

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

export default MarketsPage;
