import React, { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { motion, AnimatePresence } from 'framer-motion';
import { X, TrendingUp, TrendingDown, DollarSign, AlertCircle, CheckCircle2 } from 'lucide-react';
import toast from 'react-hot-toast';
import { selectCurrentUser, setWalletBalance } from '../../redux/slices/authSlice';
import { selectStockBySymbol } from '../../redux/slices/stocksSlice';
import { selectHoldings, updateHoldingAfterBuy, updateHoldingAfterSell } from '../../redux/slices/portfolioSlice';
import tradeService from '../../services/tradeService';

const fmt = (n, d = 2) =>
  n == null ? '—' : Number(n).toLocaleString('en-IN', { minimumFractionDigits: d, maximumFractionDigits: d });

const TradeModal = ({ symbol, defaultType = 'BUY', onClose }) => {
  const dispatch = useDispatch();
  const user = useSelector(selectCurrentUser);
  const stock = useSelector(selectStockBySymbol(symbol));
  const holdings = useSelector(selectHoldings);
  const holding = holdings.find((h) => h.symbol === symbol);

  const [tradeType, setTradeType] = useState(defaultType);
  const [quantity, setQuantity] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [step, setStep] = useState('form'); // 'form' | 'confirm' | 'success'
  const [result, setResult] = useState(null);

  useEffect(() => {
    const handleEsc = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [onClose]);

  if (!stock) return null;

  const price = stock.currentPrice;
  const total = parseFloat((price * quantity).toFixed(2));
  const maxBuyQty = user?.wallet ? Math.floor(user.wallet / price) : 0;
  const maxSellQty = holding?.quantity || 0;
  const maxQty = tradeType === 'BUY' ? maxBuyQty : maxSellQty;
  const canTrade = tradeType === 'BUY' ? total <= (user?.wallet || 0) : holding?.quantity >= quantity;

  const handleTrade = async () => {
    if (!canTrade) return;
    setIsLoading(true);
    try {
      const res = tradeType === 'BUY'
        ? await tradeService.buy(symbol, quantity)
        : await tradeService.sell(symbol, quantity);

      const data = res.data;
      setResult(data);
      setStep('success');

      // Optimistic Redux updates
      if (tradeType === 'BUY') {
        dispatch(updateHoldingAfterBuy({
          symbol: stock.symbol,
          companyName: stock.companyName,
          quantity,
          avgBuyPrice: price,
          totalInvested: total,
          sector: stock.sector,
        }));
      } else {
        const costBasis = parseFloat(((holding?.avgBuyPrice || price) * quantity).toFixed(2));
        dispatch(updateHoldingAfterSell({ symbol: stock.symbol, quantity, costBasis }));
      }

      // Update wallet balance in auth state
      if (data.data?.walletBalance !== undefined) {
        dispatch(setWalletBalance(data.data.walletBalance));
      }

      toast.success(data.message || `${tradeType} order executed!`);
    } catch (err) {
      const msg = err.response?.data?.message || 'Trade failed. Please try again.';
      toast.error(msg);
      setStep('form');
    } finally {
      setIsLoading(false);
    }
  };

  const isUp = (stock.changePercent || 0) >= 0;

  return (
    <AnimatePresence>
      <div
        style={{
          position: 'fixed', inset: 0, zIndex: 200,
          background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(4px)',
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}
        onClick={(e) => e.target === e.currentTarget && onClose()}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 12 }}
          transition={{ duration: 0.2 }}
          style={{
            background: 'var(--surface-1)', border: '1px solid var(--border)',
            borderRadius: 20, padding: 28, width: '100%', maxWidth: 420,
            boxShadow: 'var(--shadow-xl)',
          }}
        >
          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{
                width: 40, height: 40, borderRadius: 10, background: 'var(--surface-2)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, fontWeight: 700, color: 'var(--text-secondary)',
              }}>
                {symbol?.slice(0, 2)}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15, color: 'var(--text-primary)' }}>{symbol}</div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', maxWidth: 180, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {stock.companyName}
                </div>
              </div>
            </div>
            <button onClick={onClose} className="btn btn-ghost btn-icon" aria-label="Close">
              <X size={16} />
            </button>
          </div>

          {/* Live price */}
          <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: '12px 16px', marginBottom: 20 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)', marginBottom: 3 }}>Current Price</div>
                <div style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '-0.02em' }}>
                  ₹{fmt(price)}
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{
                  fontSize: 14, fontWeight: 600,
                  color: isUp ? 'var(--success)' : 'var(--danger)',
                  display: 'flex', alignItems: 'center', gap: 4,
                }}>
                  {isUp ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                  {isUp ? '+' : ''}{fmt(stock.changePercent)}%
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-tertiary)' }}>{isUp ? '+' : ''}₹{fmt(stock.change)} today</div>
              </div>
            </div>
          </div>

          {step === 'success' ? (
            // Success screen
            <div style={{ textAlign: 'center', padding: '8px 0 4px' }}>
              <CheckCircle2 size={48} color="var(--success)" style={{ marginBottom: 12 }} />
              <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                Order Executed!
              </div>
              <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
                {tradeType === 'BUY' ? 'Purchased' : 'Sold'} {quantity} share{quantity !== 1 ? 's' : ''} of {symbol} at ₹{fmt(price)}
              </div>
              <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 14, marginBottom: 20, textAlign: 'left' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Total Value</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>₹{fmt(total)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Wallet Balance</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--success)' }}>₹{fmt(result?.data?.walletBalance ?? user?.wallet)}</span>
                </div>
              </div>
              <button onClick={onClose} className="btn btn-primary btn-full">Done</button>
            </div>
          ) : (
            <>
              {/* BUY / SELL Toggle */}
              <div style={{ display: 'flex', gap: 8, marginBottom: 20, background: 'var(--surface-2)', borderRadius: 12, padding: 4 }}>
                {['BUY', 'SELL'].map((t) => (
                  <button
                    key={t}
                    onClick={() => { setTradeType(t); setQuantity(1); setStep('form'); }}
                    style={{
                      flex: 1, padding: '9px 0', borderRadius: 9, border: 'none', cursor: 'pointer',
                      fontWeight: 600, fontSize: 13, transition: 'all 0.15s', fontFamily: 'inherit',
                      background: tradeType === t ? (t === 'BUY' ? 'var(--success)' : 'var(--danger)') : 'transparent',
                      color: tradeType === t ? '#fff' : 'var(--text-secondary)',
                    }}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {/* Quantity Input */}
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
                  Quantity
                </label>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="btn btn-secondary btn-sm"
                    style={{ width: 36, height: 36, padding: 0, fontSize: 18, borderRadius: 10 }}
                  >−</button>
                  <input
                    type="number"
                    min={1}
                    max={maxQty}
                    value={quantity}
                    onChange={(e) => setQuantity(Math.max(1, Math.min(maxQty, parseInt(e.target.value) || 1)))}
                    className="input"
                    style={{ textAlign: 'center', fontWeight: 700, fontSize: 16 }}
                  />
                  <button
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    className="btn btn-secondary btn-sm"
                    style={{ width: 36, height: 36, padding: 0, fontSize: 18, borderRadius: 10 }}
                  >+</button>
                </div>
                <div style={{ marginTop: 6, fontSize: 11, color: 'var(--text-tertiary)' }}>
                  Max: {maxQty} {tradeType === 'BUY' ? `(Wallet: ₹${fmt(user?.wallet, 0)})` : `(Holdings: ${maxSellQty} shares)`}
                </div>
              </div>

              {/* Quick select */}
              {maxQty > 0 && (
                <div style={{ display: 'flex', gap: 6, marginBottom: 16 }}>
                  {[25, 50, 75, 100].map((pct) => (
                    <button
                      key={pct}
                      onClick={() => setQuantity(Math.max(1, Math.floor(maxQty * pct / 100)))}
                      className="btn btn-secondary btn-sm"
                      style={{ flex: 1, fontSize: 11, padding: '5px 0', borderRadius: 8 }}
                    >
                      {pct}%
                    </button>
                  ))}
                </div>
              )}

              {/* Order Summary */}
              <div style={{ background: 'var(--surface-2)', borderRadius: 12, padding: 14, marginBottom: 16 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Price / Share</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>₹{fmt(price)}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Quantity</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{quantity}</span>
                </div>
                <div style={{ height: 1, background: 'var(--border)', margin: '8px 0' }} />
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>Total</span>
                  <span style={{
                    fontSize: 15, fontWeight: 700,
                    color: tradeType === 'BUY' ? 'var(--success)' : 'var(--danger)',
                  }}>
                    ₹{fmt(total)}
                  </span>
                </div>
              </div>

              {/* Warning */}
              {!canTrade && (
                <div style={{
                  background: 'var(--danger-subtle)', border: '1px solid var(--danger)',
                  borderRadius: 10, padding: '10px 14px', marginBottom: 16,
                  display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <AlertCircle size={14} color="var(--danger)" />
                  <span style={{ fontSize: 12, color: 'var(--danger)' }}>
                    {tradeType === 'BUY' ? 'Insufficient wallet balance.' : 'Not enough shares.'}
                  </span>
                </div>
              )}

              {/* Execute Button */}
              <button
                onClick={handleTrade}
                disabled={!canTrade || isLoading || quantity < 1}
                className={`btn btn-full btn-lg ${tradeType === 'BUY' ? 'btn-success' : 'btn-danger'}`}
              >
                {isLoading
                  ? 'Executing...'
                  : `${tradeType === 'BUY' ? '🟢 Buy' : '🔴 Sell'} ${quantity} Share${quantity !== 1 ? 's' : ''} · ₹${fmt(total)}`}
              </button>
            </>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
};

export default TradeModal;
