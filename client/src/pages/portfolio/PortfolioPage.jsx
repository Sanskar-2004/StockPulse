import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip as ChartTooltip, ResponsiveContainer,
  PieChart, Pie, Cell
} from 'recharts';
import { TrendingUp, TrendingDown, Briefcase, DollarSign, BarChart2, RefreshCw, PieChart as PieIcon, LineChart } from 'lucide-react';
import { selectHoldings, selectTotalInvested, selectRealizedPnL, selectPortfolioLoading, setPortfolio, setOrders, selectOrders } from '../../redux/slices/portfolioSlice';
import { selectAllStocks } from '../../redux/slices/stocksSlice';
import { selectCurrentUser } from '../../redux/slices/authSlice';
import tradeService from '../../services/tradeService';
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

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.06 } },
};

const cardVariants = {
  hidden: { opacity: 0, y: 16 },
  visible: { opacity: 1, y: 0 },
};

const PortfolioPage = () => {
  const dispatch = useDispatch();
  const holdings = useSelector(selectHoldings);
  const totalInvested = useSelector(selectTotalInvested);
  const realizedPnL = useSelector(selectRealizedPnL);
  const orders = useSelector(selectOrders);
  const stocks = useSelector(selectAllStocks);
  const user = useSelector(selectCurrentUser);
  const isLoading = useSelector(selectPortfolioLoading);

  const [tradeModal, setTradeModal] = useState(null); // { symbol, type }
  const [activeTab, setActiveTab] = useState('holdings'); // 'holdings' | 'orders'
  const [isRefreshing, setIsRefreshing] = useState(false);

  const fetchPortfolio = async () => {
    setIsRefreshing(true);
    try {
      const [portfolioRes, ordersRes] = await Promise.all([
        tradeService.getPortfolio(),
        tradeService.getOrders(),
      ]);
      dispatch(setPortfolio(portfolioRes.data?.data));
      dispatch(setOrders(ordersRes.data?.data?.orders || []));
    } catch (err) {
      console.error('Failed to load portfolio:', err);
    } finally {
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchPortfolio();
  }, []);

  // Compute live metrics
  const currentValue = holdings.reduce((sum, h) => {
    const stock = stocks.find((s) => s.symbol === h.symbol);
    return sum + (stock ? stock.currentPrice * h.quantity : h.avgBuyPrice * h.quantity);
  }, 0);

  const unrealizedPnL = currentValue - totalInvested;
  const totalPnL = unrealizedPnL + realizedPnL;
  const returnPct = totalInvested > 0 ? (unrealizedPnL / totalInvested) * 100 : 0;

  // Donut chart data for portfolio asset allocation
  const allocationData = useMemo(() => {
    return holdings.map((h) => {
      const stock = stocks.find((s) => s.symbol === h.symbol);
      const val = (stock ? stock.currentPrice : h.avgBuyPrice) * h.quantity;
      return { name: h.symbol, value: parseFloat(val.toFixed(2)) };
    });
  }, [holdings, stocks]);

  // Seeded deterministic 30-day portfolio trajectory
  const trajectoryData = useMemo(() => {
    if (holdings.length === 0) return [];
    const points = [];
    const seed = holdings.map((h) => h.symbol).join('-');
    let seedVal = 0;
    for (let i = 0; i < seed.length; i++) {
      seedVal = (seedVal << 5) - seedVal + seed.charCodeAt(i);
      seedVal |= 0;
    }
    const lcgRandom = () => {
      seedVal = (seedVal * 1664525 + 1013904223) | 0;
      return (seedVal >>> 0) / 0xffffffff;
    };

    let price = currentValue;
    const now = Date.now();
    for (let i = 29; i >= 0; i--) {
      const date = new Date(now - i * 24 * 60 * 60 * 1000);
      const step = (lcgRandom() * 2 - 1) * 0.015 + 0.001; // max 1.5% daily fluctuation
      if (i > 0) {
        price = price / (1 + step);
      }
      points.push({
        label: date.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
        value: parseFloat(Math.max(0, price).toFixed(2)),
      });
    }
    points[points.length - 1].value = currentValue;
    return points;
  }, [holdings, currentValue]);

  // Color palette for donut chart cells
  const COLORS = ['#2563EB', '#3B82F6', '#8B5CF6', '#A78BFA', '#10B981', '#34D399', '#F59E0B', '#FBBF24', '#EF4444', '#F87171'];

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>My Portfolio</h1>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>{holdings.length} holdings · Wallet: ₹{fmt(user?.wallet)}</p>
        </div>
        <button
          onClick={fetchPortfolio}
          className="btn btn-secondary btn-sm"
          style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <RefreshCw size={13} style={{ animation: isRefreshing ? 'spin 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </motion.div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { icon: DollarSign, label: 'Current Value', value: `₹${fmt(currentValue)}`, color: '#2563EB' },
          { icon: Briefcase, label: 'Invested', value: `₹${fmt(totalInvested)}`, color: '#8B5CF6' },
          {
            icon: unrealizedPnL >= 0 ? TrendingUp : TrendingDown,
            label: 'Unrealized P&L',
            value: `${unrealizedPnL >= 0 ? '+' : ''}₹${fmt(unrealizedPnL)}`,
            sub: `${returnPct >= 0 ? '+' : ''}${fmt(returnPct)}%`,
            color: unrealizedPnL >= 0 ? '#22C55E' : '#EF4444',
          },
          { icon: BarChart2, label: 'Realized P&L', value: `${realizedPnL >= 0 ? '+' : ''}₹${fmt(realizedPnL)}`, color: realizedPnL >= 0 ? '#22C55E' : '#EF4444' },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <motion.div key={label} className="stat-card" variants={cardVariants}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div className="stat-label">{label}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color, letterSpacing: '-0.02em' }}>{value}</div>
                {sub && <div style={{ fontSize: 12, color, marginTop: 2 }}>{sub}</div>}
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={color} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Analytics Charts (Only when user has holdings) */}
      {holdings.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          marginBottom: 24
        }}>
          {/* Growth Trajectory Area Chart */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <LineChart size={14} /> Portfolio Value (30D Trajectory)
            </h3>
            <div style={{ height: 200, width: '100%' }}>
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trajectoryData} margin={{ top: 5, right: 5, left: -22, bottom: 0 }}>
                  <defs>
                    <linearGradient id="growthGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <XAxis
                    dataKey="label"
                    stroke="var(--text-tertiary)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    dy={6}
                  />
                  <YAxis
                    domain={['auto', 'auto']}
                    stroke="var(--text-tertiary)"
                    fontSize={10}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `₹${fmtLarge(v)}`}
                  />
                  <ChartTooltip content={<CustomTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="value"
                    stroke="#2563EB"
                    strokeWidth={2}
                    fill="url(#growthGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </motion.div>

          {/* Allocation Donut Chart */}
          <motion.div className="card" variants={cardVariants} style={{ padding: 20, display: 'flex', flexDirection: 'column' }}>
            <h3 style={{ fontSize: 13, fontWeight: 700, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 6 }}>
              <PieIcon size={14} /> Asset Allocation Breakdown
            </h3>
            <div style={{ display: 'flex', flex: 1, alignItems: 'center', justifyContent: 'center', gap: 14 }}>
              <div style={{ height: 160, width: 160 }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={allocationData}
                      cx="50%"
                      cy="50%"
                      innerRadius={48}
                      outerRadius={68}
                      paddingAngle={3}
                      dataKey="value"
                    >
                      {allocationData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <ChartTooltip formatter={(v) => `₹${fmt(v)}`} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 160, overflowY: 'auto', paddingRight: 6 }}>
                {allocationData.map((item, idx) => (
                  <div key={item.name} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 8, height: 8, borderRadius: '50%', background: COLORS[idx % COLORS.length] }} />
                    <span style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)' }}>{item.name}</span>
                    <span style={{ fontSize: 10, color: 'var(--text-tertiary)' }}>
                      ({((item.value / currentValue) * 100).toFixed(0)}%)
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>
      )}

      {/* Tabs */}
      <motion.div variants={cardVariants} style={{ display: 'flex', gap: 2, background: 'var(--surface-2)', borderRadius: 12, padding: 4, marginBottom: 20, width: 'fit-content' }}>
        {['holdings', 'orders'].map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            style={{
              padding: '8px 20px', borderRadius: 9, border: 'none', cursor: 'pointer', fontFamily: 'inherit',
              fontWeight: 600, fontSize: 13, transition: 'all 0.15s',
              background: activeTab === tab ? 'var(--surface-1)' : 'transparent',
              color: activeTab === tab ? 'var(--text-primary)' : 'var(--text-secondary)',
              boxShadow: activeTab === tab ? 'var(--shadow-sm)' : 'none',
            }}
          >
            {tab === 'holdings' ? `Holdings (${holdings.length})` : `Orders (${orders.length})`}
          </button>
        ))}
      </motion.div>

      {/* Holdings Table */}
      {activeTab === 'holdings' && (
        <motion.div className="card" style={{ padding: 0 }} variants={cardVariants}>
          {holdings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>
              <Briefcase size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
              <div style={{ fontWeight: 600, marginBottom: 6 }}>No holdings yet</div>
              <div style={{ fontSize: 13 }}>Visit the Markets page to start trading</div>
            </div>
          ) : (
            <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Stock</th>
                    <th>Qty</th>
                    <th>Avg Price</th>
                    <th>Current</th>
                    <th>P&L</th>
                    <th>Return %</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {holdings.map((holding) => {
                    const stock = stocks.find((s) => s.symbol === holding.symbol);
                    const curPrice = stock?.currentPrice ?? holding.avgBuyPrice;
                    const pnl = (curPrice - holding.avgBuyPrice) * holding.quantity;
                    const ret = ((curPrice - holding.avgBuyPrice) / holding.avgBuyPrice) * 100;
                    const isPos = pnl >= 0;
                    return (
                      <tr key={holding.symbol}>
                        <td>
                          <Link
                            to={`/stocks/${holding.symbol}`}
                            style={{ fontWeight: 700, color: 'var(--brand-primary)', textDecoration: 'none' }}
                            className="hover-underline"
                          >
                            {holding.symbol}
                          </Link>
                          <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{holding.companyName}</div>
                        </td>
                        <td style={{ fontWeight: 600 }}>{holding.quantity}</td>
                        <td>₹{fmt(holding.avgBuyPrice)}</td>
                        <td>₹{fmt(curPrice)}</td>
                        <td style={{ color: isPos ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                          {isPos ? '+' : ''}₹{fmt(pnl)}
                        </td>
                        <td style={{ color: isPos ? 'var(--success)' : 'var(--danger)', fontWeight: 600 }}>
                          {isPos ? '+' : ''}{fmt(ret)}%
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => setTradeModal({ symbol: holding.symbol, type: 'BUY' })}
                              className="btn btn-sm btn-success"
                              style={{ padding: '4px 12px' }}
                            >Buy</button>
                            <button
                              onClick={() => setTradeModal({ symbol: holding.symbol, type: 'SELL' })}
                              className="btn btn-sm btn-danger"
                              style={{ padding: '4px 12px' }}
                            >Sell</button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      )}

      {/* Orders Table */}
      {activeTab === 'orders' && (
        <motion.div className="card" style={{ padding: 0 }} variants={cardVariants}>
          {orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48, color: 'var(--text-tertiary)' }}>
              <BarChart2 size={40} style={{ opacity: 0.3, marginBottom: 12 }} />
              <div style={{ fontWeight: 600, marginBottom: 6 }}>No orders yet</div>
              <div style={{ fontSize: 13 }}>Your order history will appear here</div>
            </div>
          ) : (
            <div className="table-wrapper" style={{ border: 'none', borderRadius: 0 }}>
              <table className="table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Symbol</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Time</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.map((order) => (
                    <tr key={order._id}>
                      <td>
                        <span className={`badge ${order.type === 'BUY' ? 'badge-success' : 'badge-danger'}`}>
                          {order.type}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>
                         <Link
                           to={`/stocks/${order.symbol}`}
                           style={{ fontWeight: 700, color: 'var(--brand-primary)', textDecoration: 'none' }}
                           className="hover-underline"
                         >
                           {order.symbol}
                         </Link>
                       </td>
                      <td>{order.quantity}</td>
                      <td>₹{fmt(order.price)}</td>
                      <td style={{ fontWeight: 600 }}>₹{fmt(order.totalValue)}</td>
                      <td><span className="badge badge-info">{order.status}</span></td>
                      <td style={{ fontSize: 12, color: 'var(--text-tertiary)' }}>
                        {new Date(order.createdAt).toLocaleString('en-IN', { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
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

export default PortfolioPage;
