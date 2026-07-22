import React, { useEffect, useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion } from 'framer-motion';
import {
  Users, Activity, ShieldAlert, Plus, Edit2, Trash2, Zap, Play, Square,
  BarChart3, RefreshCcw, Database, FileText
} from 'lucide-react';
import toast from 'react-hot-toast';
import { selectAllStocks, setStocks } from '../../redux/slices/stocksSlice';
import adminService from '../../services/adminService';
import stocksService from '../../services/stocksService';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const cardVariants = {
  hidden: { opacity: 0, y: 15 },
  visible: { opacity: 1, y: 0 },
};

const AdminDashboardPage = () => {
  const dispatch = useDispatch();
  const stocks = useSelector(selectAllStocks);

  const [stats, setStats] = useState(null);
  const [isStatsLoading, setIsStatsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);

  // Form states for creating/editing stocks
  const [stockModal, setStockModal] = useState(null); // { mode: 'create'|'edit', stock?: object }
  const [formData, setFormData] = useState({
    symbol: '',
    companyName: '',
    sector: '',
    industry: '',
    currentPrice: '',
    marketCap: '',
  });

  const fetchStats = async () => {
    try {
      const res = await adminService.getStats();
      setStats(res.data?.data);
      setIsStatsLoading(false);
    } catch (err) {
      console.error(err);
      toast.error('Failed to load system stats');
      setIsStatsLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const handleToggleSimulation = async () => {
    setIsActionLoading(true);
    try {
      const res = await adminService.toggleSimulation();
      setStats((s) => ({ ...s, isSimulationActive: res.data?.data?.isSimulationActive }));
      toast.success(res.data?.message || 'Simulation state toggled');
    } catch {
      toast.error('Failed to toggle simulation');
    } finally {
      setIsActionLoading(false);
    }
  };

  const handleOpenCreate = () => {
    setFormData({
      symbol: '',
      companyName: '',
      sector: '',
      industry: '',
      currentPrice: '',
      marketCap: '',
    });
    setStockModal({ mode: 'create' });
  };

  const handleOpenEdit = (stock) => {
    setFormData({
      symbol: stock.symbol,
      companyName: stock.companyName,
      sector: stock.sector,
      industry: stock.industry,
      currentPrice: stock.currentPrice,
      marketCap: stock.marketCap,
    });
    setStockModal({ mode: 'edit', stock });
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    if (!formData.symbol || !formData.companyName || !formData.currentPrice) {
      return toast.error('Symbol, company, and price are required');
    }

    try {
      if (stockModal.mode === 'create') {
        const res = await adminService.createStock(formData);
        // Refresh catalog list
        const listRes = await stocksService.getStocks({ limit: 100 });
        dispatch(setStocks(listRes.data?.data));
        toast.success(res.data?.message || 'Stock created successfully');
      } else {
        const res = await adminService.updateStock(stockModal.stock._id, formData);
        const listRes = await stocksService.getStocks({ limit: 100 });
        dispatch(setStocks(listRes.data?.data));
        toast.success(res.data?.message || 'Stock updated successfully');
      }
      setStockModal(null);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to persist stock details');
    }
  };

  const handleDeleteStock = async (stockId, symbol) => {
    if (!window.confirm(`Are you sure you want to delete ${symbol}? This will erase it from watchlists and portfolios.`)) {
      return;
    }

    try {
      const res = await adminService.deleteStock(stockId);
      const listRes = await stocksService.getStocks({ limit: 100 });
      dispatch(setStocks(listRes.data?.data));
      toast.success(res.data?.message || `${symbol} deleted`);
      fetchStats();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete stock');
    }
  };

  return (
    <motion.div variants={containerVariants} initial="hidden" animate="visible">
      {/* Header */}
      <motion.div variants={cardVariants} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, letterSpacing: '-0.02em', marginBottom: 4 }}>Admin System panel</h1>
          <p style={{ color: 'var(--text-tertiary)', fontSize: 13 }}>
            Manage simulated engine tickers and modify stock catalogs
          </p>
        </div>
        <button onClick={fetchStats} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <RefreshCcw size={13} /> Refresh Dashboard
        </button>
      </motion.div>

      {/* Stats Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 14, marginBottom: 24 }}>
        {[
          { label: 'Total Users', value: stats?.totalUsers ?? '—', icon: Users, color: '#3B82F6' },
          { label: 'Total Orders', value: stats?.totalOrders ?? '—', icon: FileText, color: '#8B5CF6' },
          { label: 'Catalog Assets', value: stats?.totalStocks ?? '—', icon: BarChart3, color: '#10B981' },
          { label: 'Database Status', value: stats?.dbMode ?? '—', icon: Database, color: '#F59E0B' },
        ].map(({ label, value, icon: Icon, color }) => (
          <motion.div key={label} className="stat-card" variants={cardVariants}>
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
              <div>
                <div className="stat-label">{label}</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 700, color, letterSpacing: '-0.02em' }}>{value}</div>
              </div>
              <div style={{ width: 38, height: 38, borderRadius: 10, background: `${color}1a`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Icon size={18} color={color} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Control Panel Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: 16, alignItems: 'start', marginBottom: 24 }}>
        
        {/* Left Side: System Controls */}
        <motion.div className="card" variants={cardVariants} style={{ padding: 20 }}>
          <h3 style={{ fontSize: 14, fontWeight: 700, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Zap size={15} color="var(--brand-primary)" /> Simulation Engine State
          </h3>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: 16 }}>
            Manage the global Socket.io pricing broadcast event loops. Disabling suspends stock fluctuations platform-wide.
          </p>

          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '12px 14px', borderRadius: 10, background: 'var(--surface-2)', marginBottom: 16
          }}>
            <div style={{
              width: 8, height: 8, borderRadius: '50%',
              background: stats?.isSimulationActive ? 'var(--success)' : 'var(--danger)',
              boxShadow: stats?.isSimulationActive ? '0 0 10px var(--success)' : 'none'
            }} />
            <span style={{ fontSize: 13, fontWeight: 600 }}>
              Simulator Loop is {stats?.isSimulationActive ? 'Running' : 'Stopped'}
            </span>
          </div>

          <button
            onClick={handleToggleSimulation}
            disabled={isActionLoading}
            className={`btn btn-full ${stats?.isSimulationActive ? 'btn-danger' : 'btn-primary'}`}
            style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: 12 }}
          >
            {stats?.isSimulationActive ? (
              <>
                <Square size={14} fill="currentColor" /> Stop Simulation Loop
              </>
            ) : (
              <>
                <Play size={14} fill="currentColor" /> Start Simulation Loop
              </>
            )}
          </button>
        </motion.div>

        {/* Right Side: Stock Catalog CRUD */}
        <motion.div className="card" variants={cardVariants} style={{ padding: 0 }}>
          <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h3 style={{ fontSize: 14, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6 }}>
              <BarChart3 size={15} /> Modify Stock Catalog
            </h3>
            <button onClick={handleOpenCreate} className="btn btn-primary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Plus size={14} /> Add New Stock
            </button>
          </div>

          <div className="table-wrapper" style={{ border: 'none', borderRadius: 0, maxHeight: 380, overflowY: 'auto' }}>
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th>
                  <th>Company</th>
                  <th>Sector</th>
                  <th>Price</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {stocks.map((stock) => (
                  <tr key={stock.symbol}>
                    <td style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{stock.symbol}</td>
                    <td style={{ fontSize: 12, color: 'var(--text-secondary)' }}>{stock.companyName}</td>
                    <td><span className="badge" style={{ fontSize: 10 }}>{stock.sector}</span></td>
                    <td style={{ fontWeight: 600 }}>₹{fmt(stock.currentPrice)}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                        <button
                          onClick={() => handleOpenEdit(stock)}
                          style={{
                            border: 'none', background: 'transparent', cursor: 'pointer', padding: 4,
                            color: 'var(--text-secondary)'
                          }}
                          title="Edit Stock"
                        >
                          <Edit2 size={13} />
                        </button>
                        <button
                          onClick={() => handleDeleteStock(stock._id, stock.symbol)}
                          style={{
                            border: 'none', background: 'transparent', cursor: 'pointer', padding: 4,
                            color: 'var(--text-tertiary)'
                          }}
                          title="Delete Stock"
                          onMouseEnter={(e) => (e.target.style.color = 'var(--danger)')}
                          onMouseLeave={(e) => (e.target.style.color = 'var(--text-tertiary)')}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </motion.div>
      </div>

      {/* Add / Edit Stock Modal popup */}
      {stockModal && (
        <div style={{
          position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000
        }}>
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="card"
            style={{ width: '100%', maxWidth: 440, padding: 24 }}
          >
            <h3 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16 }}>
              {stockModal.mode === 'create' ? 'Add New Custom Stock' : `Edit ${formData.symbol} Details`}
            </h3>
            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Stock Symbol
                </label>
                <input
                  type="text"
                  placeholder="e.g. RELIANCE"
                  value={formData.symbol}
                  onChange={(e) => setFormData((f) => ({ ...f, symbol: e.target.value }))}
                  disabled={stockModal.mode === 'edit'}
                  className="input"
                  required
                />
              </div>

              <div>
                <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                  Company Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. Reliance Industries Limited"
                  value={formData.companyName}
                  onChange={(e) => setFormData((f) => ({ ...f, companyName: e.target.value }))}
                  className="input"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Sector
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Energy"
                    value={formData.sector}
                    onChange={(e) => setFormData((f) => ({ ...f, sector: e.target.value }))}
                    className="input"
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Industry
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Oil & Gas"
                    value={formData.industry}
                    onChange={(e) => setFormData((f) => ({ ...f, industry: e.target.value }))}
                    className="input"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Initial Price (₹)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="e.g. 1500.00"
                    value={formData.currentPrice}
                    onChange={(e) => setFormData((f) => ({ ...f, currentPrice: e.target.value }))}
                    className="input"
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: 11, fontWeight: 600, color: 'var(--text-secondary)', display: 'block', marginBottom: 4 }}>
                    Market Cap (₹)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g. 150000000"
                    value={formData.marketCap}
                    onChange={(e) => setFormData((f) => ({ ...f, marketCap: e.target.value }))}
                    className="input"
                  />
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <button type="button" onClick={() => setStockModal(null)} className="btn btn-secondary" style={{ flex: 1 }}>
                  Cancel
                </button>
                <button type="submit" className="btn btn-primary" style={{ flex: 2 }}>
                  {stockModal.mode === 'create' ? 'Create Stock' : 'Save Details'}
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </motion.div>
  );
};

export default AdminDashboardPage;
