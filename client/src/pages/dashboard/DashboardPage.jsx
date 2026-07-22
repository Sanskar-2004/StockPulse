import React, { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Activity, DollarSign, BarChart2, Zap } from 'lucide-react';
import { selectAllStocks, selectTopGainers, selectTopLosers, selectMostActive, selectStocksLoading } from '../../redux/slices/stocksSlice';
import { selectCurrentUser } from '../../redux/slices/authSlice';

// ─── Helpers ──────────────────────────────────────────────────────────────────
const fmt = (n, decimals = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const fmtVolume = (n) => {
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)}Cr`;
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)}L`;
  return n?.toLocaleString('en-IN') ?? '—';
};

// ─── Animation Variants ───────────────────────────────────────────────────────
const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.35 } },
};

// ─── Stat Card ────────────────────────────────────────────────────────────────
const StatCard = ({ icon: Icon, label, value, sub, color = '#2563EB', iconBg }) => (
  <motion.div className="stat-card" variants={cardVariants}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value" style={{ fontSize: '1.6rem' }}>{value}</div>
        {sub && <div className="stat-change neutral">{sub}</div>}
      </div>
      <div style={{
        width: 44, height: 44, borderRadius: 12,
        background: iconBg || `${color}1a`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexShrink: 0,
      }}>
        <Icon size={20} color={color} />
      </div>
    </div>
  </motion.div>
);

// ─── Mover Row ────────────────────────────────────────────────────────────────
const MoverRow = ({ stock, index }) => {
  const isUp = (stock.changePercent || 0) >= 0;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', justifyContent: 'space-between',
      padding: '10px 0', borderBottom: '1px solid var(--border-subtle)',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 8, flexShrink: 0,
          background: isUp ? 'var(--success-subtle)' : 'var(--danger-subtle)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontWeight: 700,
          color: isUp ? 'var(--success)' : 'var(--danger)',
        }}>
          {stock.symbol?.slice(0, 2)}
        </div>
        <div>
          <Link
            to={`/stocks/${stock.symbol}`}
            style={{ fontSize: 13, fontWeight: 700, color: 'var(--brand-primary)', textDecoration: 'none' }}
            className="hover-underline"
          >
            {stock.symbol}
          </Link>
          <div style={{ fontSize: 11, color: 'var(--text-tertiary)', maxWidth: 130, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
            {stock.companyName}
          </div>
        </div>
      </div>
      <div style={{ textAlign: 'right' }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
          ₹{fmt(stock.currentPrice)}
        </div>
        <div style={{
          fontSize: 12, fontWeight: 600,
          color: isUp ? 'var(--success)' : 'var(--danger)',
          display: 'flex', alignItems: 'center', gap: 2, justifyContent: 'flex-end',
        }}>
          {isUp ? <TrendingUp size={11} /> : <TrendingDown size={11} />}
          {isUp ? '+' : ''}{fmt(stock.changePercent)}%
        </div>
      </div>
    </div>
  );
};

// ─── Live Market Ticker Row ────────────────────────────────────────────────────
const TickerRow = ({ stock }) => {
  const isUp = (stock.changePercent || 0) >= 0;
  return (
    <tr>
      <td>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{
            width: 30, height: 30, borderRadius: 6,
            background: 'var(--surface-3)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 10, fontWeight: 700, color: 'var(--text-secondary)',
          }}>
            {stock.symbol?.slice(0, 2)}
          </div>
          <div>
            <Link
              to={`/stocks/${stock.symbol}`}
              style={{ fontWeight: 700, color: 'var(--brand-primary)', textDecoration: 'none', fontSize: 13 }}
              className="hover-underline"
            >
              {stock.symbol}
            </Link>
            <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{stock.sector}</div>
          </div>
        </div>
      </td>
      <td style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: 13 }}>₹{fmt(stock.currentPrice)}</td>
      <td>
        <span style={{ color: isUp ? 'var(--success)' : 'var(--danger)', fontWeight: 600, fontSize: 13 }}>
          {isUp ? '+' : ''}{fmt(stock.changePercent)}%
        </span>
      </td>
      <td style={{ color: 'var(--text-secondary)', fontSize: 12 }}>{fmtVolume(stock.volume)}</td>
      <td>
        <span className={`badge ${isUp ? 'badge-success' : 'badge-danger'}`}>
          {isUp ? '▲ Bull' : '▼ Bear'}
        </span>
      </td>
    </tr>
  );
};

// ─── Dashboard Page ───────────────────────────────────────────────────────────
const DashboardPage = () => {
  const user = useSelector(selectCurrentUser);
  const stocks = useSelector(selectAllStocks);
  const gainers = useSelector(selectTopGainers);
  const losers = useSelector(selectTopLosers);
  const mostActive = useSelector(selectMostActive);
  const isLoading = useSelector(selectStocksLoading);

  // Market overview stats
  const stats = useMemo(() => {
    if (!stocks.length) return null;
    const advancing = stocks.filter((s) => (s.changePercent || 0) > 0).length;
    const declining = stocks.filter((s) => (s.changePercent || 0) < 0).length;
    const totalVolume = stocks.reduce((sum, s) => sum + (s.volume || 0), 0);
    const avgChange = stocks.reduce((sum, s) => sum + (s.changePercent || 0), 0) / stocks.length;

    return { advancing, declining, totalVolume, avgChange };
  }, [stocks]);

  // Take first 15 for the live table
  const tableStocks = useMemo(() => stocks.slice(0, 15), [stocks]);

  if (isLoading) {
    return (
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 16, marginBottom: 24 }}>
        {[...Array(4)].map((_, i) => (
          <div key={i} className="stat-card">
            <div className="skeleton" style={{ height: 14, width: '60%', marginBottom: 10 }} />
            <div className="skeleton" style={{ height: 28, width: '80%', marginBottom: 8 }} />
            <div className="skeleton" style={{ height: 12, width: '40%' }} />
          </div>
        ))}
      </div>
    );
  }

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ marginBottom: 24 }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>
          Good {new Date().getHours() < 12 ? 'Morning' : new Date().getHours() < 17 ? 'Afternoon' : 'Evening'}, {user?.name?.split(' ')[0]} 👋
        </h1>
        <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
          {new Date().toLocaleDateString('en-IN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })} · Live market data updating every 2 seconds
        </p>
      </motion.div>

      {/* Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16, marginBottom: 24 }}>
        <StatCard icon={Activity} label="Total Stocks" value={stocks.length} sub="In our simulated universe" color="#2563EB" />
        <StatCard icon={TrendingUp} label="Advancing" value={stats?.advancing ?? '—'} sub={`${stats ? Math.round((stats.advancing / stocks.length) * 100) : 0}% of market`} color="#22C55E" />
        <StatCard icon={TrendingDown} label="Declining" value={stats?.declining ?? '—'} sub={`${stats ? Math.round((stats.declining / stocks.length) * 100) : 0}% of market`} color="#EF4444" />
        <StatCard icon={BarChart2} label="Avg. Change" value={stats ? `${stats.avgChange >= 0 ? '+' : ''}${fmt(stats.avgChange)}%` : '—'} sub="Session average" color={stats?.avgChange >= 0 ? '#22C55E' : '#EF4444'} />
        <StatCard icon={DollarSign} label="Your Wallet" value={`₹${fmt(user?.wallet ?? 100000, 0)}`} sub="Available balance" color="#F59E0B" />
        <StatCard icon={Zap} label="Total Volume" value={fmtVolume(stats?.totalVolume)} sub="Across all stocks" color="#8B5CF6" />
      </div>

      {/* Movers & Live Table */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Top Gainers */}
        <motion.div className="card card-sm" variants={cardVariants}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <TrendingUp size={16} color="var(--success)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Top Gainers</span>
          </div>
          {gainers.length > 0 ? gainers.map((s, i) => <MoverRow key={s.symbol} stock={s} index={i} />) :
            <div style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>Loading market data...</div>}
        </motion.div>

        {/* Top Losers */}
        <motion.div className="card card-sm" variants={cardVariants}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <TrendingDown size={16} color="var(--danger)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Top Losers</span>
          </div>
          {losers.length > 0 ? losers.map((s, i) => <MoverRow key={s.symbol} stock={s} index={i} />) :
            <div style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>Loading market data...</div>}
        </motion.div>

        {/* Most Active */}
        <motion.div className="card card-sm" variants={cardVariants}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
            <Activity size={16} color="var(--info)" />
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Most Active</span>
          </div>
          {mostActive.length > 0 ? mostActive.map((s, i) => <MoverRow key={s.symbol} stock={s} index={i} />) :
            <div style={{ color: 'var(--text-tertiary)', fontSize: 12 }}>Loading market data...</div>}
        </motion.div>
      </div>

      {/* Live Market Table */}
      <motion.div className="card" style={{ padding: 0 }} variants={cardVariants}>
        <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', gap: 8 }}>
          <Zap size={15} color="var(--brand-primary)" />
          <span style={{ fontSize: 14, fontWeight: 700 }}>Live Market</span>
          <span style={{ marginLeft: 'auto', fontSize: 11, color: 'var(--text-tertiary)' }}>
            Updates every 2s
          </span>
          <span style={{
            width: 7, height: 7, borderRadius: '50%', background: 'var(--success)',
            animation: 'pulse-dot 1.5s ease-in-out infinite',
          }} />
        </div>
        <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
          <table className="table">
            <thead>
              <tr>
                <th>Stock</th>
                <th>Price</th>
                <th>Change %</th>
                <th>Volume</th>
                <th>Trend</th>
              </tr>
            </thead>
            <tbody>
              {tableStocks.length > 0
                ? tableStocks.map((stock) => <TickerRow key={stock.symbol} stock={stock} />)
                : (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-tertiary)', padding: 32 }}>
                      Connecting to live market feed...
                    </td>
                  </tr>
                )}
            </tbody>
          </table>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default DashboardPage;
