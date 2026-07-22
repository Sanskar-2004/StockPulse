import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp, TrendingDown, Star, StarOff, ArrowLeft,
  DollarSign, Activity, ShieldAlert, BarChart3, Clock
} from 'lucide-react';
import toast from 'react-hot-toast';
import { selectAllStocks } from '../../redux/slices/stocksSlice';
import { selectWatchlist, addWatchlistItem, removeWatchlistItem } from '../../redux/slices/watchlistSlice';
import stocksService from '../../services/stocksService';
import watchlistService from '../../services/watchlistService';
import TradeModal from '../../components/trade/TradeModal';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const fmtLarge = (n) => {
  if (n >= 1e12) return `${(n / 1e12).toFixed(2)}T`;
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)}L`;
  return n?.toLocaleString('en-IN') ?? '—';
};

const ranges = [
  { label: '1D', value: '1D' },
  { label: '1W', value: '1W' },
  { label: '1M', value: '1M' },
  { label: '1Y', value: '1Y' },
  { label: '5Y', value: '5Y' },
];

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

const CustomTooltip = ({ active, payload }) => {
  if (active && payload && payload.length) {
    return (
      <div style={{
        background: 'var(--surface-3)', border: '1px solid var(--border-subtle)',
        borderRadius: 8, padding: '8px 12px', boxShadow: '0 4px 12px rgba(0,0,0,0.15)'
      }}>
        <div style={{ fontSize: 10, color: 'var(--text-tertiary)', marginBottom: 2 }}>
          {payload[0].payload.label}
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
          ₹{fmt(payload[0].value)}
        </div>
      </div>
    );
  }
  return null;
};

const StockDetailPage = () => {
  const { symbol } = useParams();
  const dispatch = useDispatch();
  const allStocks = useSelector(selectAllStocks);
  const watchlist = useSelector(selectWatchlist);

  const [range, setRange] = useState('1D');
  const [chartData, setChartData] = useState([]);
  const [isChartLoading, setIsChartLoading] = useState(true);
  const [tradeModal, setTradeModal] = useState(null);
  const [isWatchingLoading, setIsWatchingLoading] = useState(false);

  // Sync state with live stock updates from Redux
  const stock = useMemo(() =>
    allStocks.find((s) => s.symbol === symbol?.toUpperCase()),
    [allStocks, symbol]
  );

  const isWatching = useMemo(() =>
    watchlist.some((w) => w.symbol === symbol?.toUpperCase()),
    [watchlist, symbol]
  );

  // Load historical chart points
  useEffect(() => {
    let active = true;
    setIsChartLoading(true);

    stocksService.getStockHistory(symbol, range)
      .then((res) => {
        if (active) {
          setChartData(res.data?.data?.history || []);
          setIsChartLoading(false);
        }
      })
      .catch((err) => {
        console.error('History load error:', err);
        if (active) setIsChartLoading(false);
      });

    return () => {
      active = false;
    };
  }, [symbol, range]);

  // Push new live tick updates onto the end of the chart array if range is 1D
  useEffect(() => {
    if (range === '1D' && stock && chartData.length > 0) {
      const lastPoint = chartData[chartData.length - 1];
      const nowStr = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
      
      // If price changed, push it
      if (lastPoint.price !== stock.currentPrice) {
        setChartData((prev) => [
          ...prev.slice(1), // slide window to keep points count constant
          {
            timestamp: new Date().toISOString(),
            label: nowStr,
            price: stock.currentPrice,
          }
        ]);
      }
    }
  }, [stock?.currentPrice, range]);

  const handleWatchToggle = async () => {
    if (!stock) return;
    setIsWatchingLoading(true);
    try {
      if (isWatching) {
        await watchlistService.removeFromWatchlist(stock.symbol);
        dispatch(removeWatchlistItem(stock.symbol));
        toast.success(`${stock.symbol} removed from watchlist`);
      } else {
        await watchlistService.addToWatchlist(stock.symbol);
        dispatch(addWatchlistItem({
          symbol: stock.symbol,
          companyName: stock.companyName,
          sector: stock.sector,
          addedAt: new Date().toISOString(),
        }));
        toast.success(`${stock.symbol} added to watchlist ⭐`);
      }
    } catch {
      toast.error('Failed to update watchlist');
    } finally {
      setIsWatchingLoading(false);
    }
  };

  if (!stock) {
    return (
      <div style={{ textAlign: 'center', padding: 48 }}>
        <ShieldAlert size={40} style={{ color: 'var(--danger)', marginBottom: 12 }} />
        <h3 style={{ marginBottom: 6 }}>Stock Not Found</h3>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13, marginBottom: 16 }}>
          The stock symbol "{symbol}" could not be retrieved from the catalog.
        </p>
        <Link to="/stocks" className="btn btn-secondary btn-sm" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <ArrowLeft size={14} /> Back to Markets
        </Link>
      </div>
    );
  }

  const isUp = (stock.changePercent || 0) >= 0;
  const strokeColor = isUp ? '#22C55E' : '#EF4444';
  const fillColor = isUp ? 'url(#greenGradient)' : 'url(#redGradient)';

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Back navigation & Watch button */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Link to="/stocks" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)', textDecoration: 'none', fontSize: 13 }} className="hover-highlight">
          <ArrowLeft size={14} /> Back to Markets
        </Link>
        <button
          onClick={handleWatchToggle}
          disabled={isWatchingLoading}
          className={`btn btn-sm ${isWatching ? 'btn-secondary' : 'btn-primary'}`}
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Star size={14} fill={isWatching ? '#F59E0B' : 'none'} color={isWatching ? '#F59E0B' : 'currentColor'} />
          {isWatching ? 'Watching' : 'Watch'}
        </button>
      </div>

      {/* Stock Summary Header */}
      <motion.div variants={cardVariants} className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <h1 style={{ fontSize: '1.8rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{stock.symbol}</h1>
              <span className="badge">{stock.sector}</span>
            </div>
            <div style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{stock.companyName} · {stock.industry}</div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '2rem', fontWeight: 800, letterSpacing: '-0.02em', marginBottom: 2 }}>
              ₹{fmt(stock.currentPrice)}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: isUp ? 'var(--success)' : 'var(--danger)', fontWeight: 700, fontSize: 14 }}>
              {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
              {isUp ? '+' : ''}{fmt(stock.changePercent)}% ({isUp ? '+' : ''}₹{fmt(stock.change)})
            </div>
          </div>
        </div>
      </motion.div>

      <div style={{ display: 'grid', gridTemplateColumns: '3fr 1fr', gap: 16, alignItems: 'start' }}>
        
        {/* Left Side: Chart Section */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <motion.div variants={cardVariants} className="card" style={{ padding: 20 }}>
            {/* Range Controls */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <Clock size={14} /> Historical Trajectory
              </span>
              <div style={{ display: 'flex', gap: 4, background: 'var(--surface-2)', padding: 3, borderRadius: 8 }}>
                {ranges.map((r) => (
                  <button
                    key={r.value}
                    onClick={() => setRange(r.value)}
                    style={{
                      border: 'none', background: r.value === range ? 'var(--surface-3)' : 'transparent',
                      color: r.value === range ? 'var(--text-primary)' : 'var(--text-tertiary)',
                      padding: '4px 10px', fontSize: 11, fontWeight: 600, borderRadius: 6, cursor: 'pointer',
                      boxShadow: r.value === range ? '0 1px 4px rgba(0,0,0,0.1)' : 'none',
                    }}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Price Area Chart */}
            <div style={{ height: 320, width: '100%', position: 'relative' }}>
              {isChartLoading ? (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                  Loading chart timeline...
                </div>
              ) : chartData.length === 0 ? (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)', fontSize: 13 }}>
                  No historical data available.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData} margin={{ top: 8, right: 4, left: -22, bottom: 4 }}>
                    <defs>
                      <linearGradient id="greenGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#22C55E" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#22C55E" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="redGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#EF4444" stopOpacity={0.25} />
                        <stop offset="95%" stopColor="#EF4444" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <XAxis
                      dataKey="label"
                      stroke="var(--text-tertiary)"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      dy={8}
                    />
                    <YAxis
                      domain={['auto', 'auto']}
                      stroke="var(--text-tertiary)"
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                      dx={-4}
                      tickFormatter={(v) => `₹${fmt(v, 0)}`}
                    />
                    <Tooltip content={<CustomTooltip />} />
                    <Area
                      type="monotone"
                      dataKey="price"
                      stroke={strokeColor}
                      strokeWidth={2}
                      fill={fillColor}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              )}
            </div>
          </motion.div>

          {/* Details Section */}
          <motion.div variants={cardVariants} className="card">
            <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <BarChart3 size={14} /> Market Dynamics
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: 14 }}>
              {[
                { label: 'Open', value: `₹${fmt(stock.open)}` },
                { label: 'High', value: `₹${fmt(stock.high)}`, color: 'var(--success)' },
                { label: 'Low', value: `₹${fmt(stock.low)}`, color: 'var(--danger)' },
                { label: 'Previous Close', value: `₹${fmt(stock.previousClose)}` },
                { label: 'Volume (Shares)', value: fmtLarge(stock.volume) },
                { label: 'Market Cap', value: `₹${fmtLarge(stock.marketCap)}` },
              ].map(({ label, value, color }) => (
                <div key={label} style={{ background: 'var(--surface-2)', borderRadius: 10, padding: '12px 14px' }}>
                  <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 4 }}>{label}</div>
                  <div style={{ fontSize: 14, fontWeight: 700, color: color || 'var(--text-primary)' }}>{value}</div>
                </div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* Right Side: Quick Trade Widget */}
        <motion.div variants={cardVariants} className="card" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div style={{ fontWeight: 700, fontSize: 14, borderBottom: '1px solid var(--border-subtle)', paddingBottom: 12 }}>
            Trade Stock
          </div>
          <div>
            <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginBottom: 12, lineHeight: 1.5 }}>
              Instantly execute BUY or SELL limit orders into your simulated portfolio.
            </p>
            <button
              onClick={() => setTradeModal({ type: 'BUY' })}
              className="btn btn-success btn-full"
              style={{ marginBottom: 10, padding: 12, fontWeight: 600 }}
            >
              Place Buy Order
            </button>
            <button
              onClick={() => setTradeModal({ type: 'SELL' })}
              className="btn btn-danger btn-full"
              style={{ padding: 12, fontWeight: 600 }}
            >
              Place Sell Order
            </button>
          </div>
        </motion.div>
      </div>

      {/* Trade Modal */}
      {tradeModal && (
        <TradeModal
          symbol={stock.symbol}
          defaultType={tradeModal.type}
          onClose={() => setTradeModal(null)}
        />
      )}
    </motion.div>
  );
};

export default StockDetailPage;
