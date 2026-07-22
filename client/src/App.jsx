import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Provider, useDispatch, useSelector } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import store from './redux/store';

// Pages
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardPage from './pages/dashboard/DashboardPage';
import MarketsPage from './pages/markets/MarketsPage';
import PortfolioPage from './pages/portfolio/PortfolioPage';
import WatchlistPage from './pages/watchlist/WatchlistPage';
import NotificationsPage from './pages/notifications/NotificationsPage';
import StockDetailPage from './pages/stocks/StockDetailPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import ProfilePage from './pages/profile/ProfilePage';
import SettingsPage from './pages/settings/SettingsPage';

// Layouts & Guard Routes
import DashboardLayout from './layouts/DashboardLayout';
import { PrivateRoute, PublicRoute, AdminRoute } from './router/ProtectedRoute';

// UI Theme Sync Hook/Effect
import { selectTheme } from './redux/slices/uiSlice';
import { selectIsAuthenticated, selectCurrentUser } from './redux/slices/authSlice';
import { setStocks, setStocksLoading, setStocksError } from './redux/slices/stocksSlice';
import stocksService from './services/stocksService';
import { connectSocket, disconnectSocket } from './services/socketService';

const AppContent = () => {
  const dispatch = useDispatch();
  const theme = useSelector(selectTheme);
  const isAuthenticated = useSelector(selectIsAuthenticated);
  const user = useSelector(selectCurrentUser);

  // Sync theme class with document element
  useEffect(() => {
    document.documentElement.className = theme;
  }, [theme]);

  // Connect socket and fetch stocks catalog on login
  useEffect(() => {
    let socketInstance = null;

    const initAppData = async () => {
      if (isAuthenticated) {
        dispatch(setStocksLoading(true));
        try {
          // Fetch initial catalog of 50+ stocks
          const response = await stocksService.getStocks({ limit: 100 });
          dispatch(setStocks(response.data.data));

          // Connect global price fluctuation listener — pass userId for private room
          socketInstance = connectSocket(dispatch, user?._id);
        } catch (error) {
          console.error('Failed to load initial stocks list:', error);
          dispatch(setStocksError(error.message || 'Failed to load stocks'));
        }
      } else {
        disconnectSocket();
      }
    };

    initAppData();

    // Cleanup: close WebSocket connection when app unmounts or user logs out
    return () => {
      if (socketInstance) {
        disconnectSocket();
      }
    };
  }, [isAuthenticated, dispatch]);

  return (
    <>
      <Toaster
        position="top-right"
        toastOptions={{
          className: 'toast-custom',
          style: {
            background: 'var(--surface-1)',
            color: 'var(--text-primary)',
            border: '1px solid var(--border)',
            fontSize: '13px',
            borderRadius: 'var(--radius-md)',
            padding: '12px 16px',
            boxShadow: 'var(--shadow-md)',
          },
          success: {
            iconTheme: {
              primary: 'var(--success)',
              secondary: 'var(--surface-1)',
            },
          },
          error: {
            iconTheme: {
              primary: 'var(--danger)',
              secondary: 'var(--surface-1)',
            },
          },
        }}
      />
      <BrowserRouter>
        <Routes>
          {/* Public Authentication Routes */}
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginPage />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterPage />
              </PublicRoute>
            }
          />

          {/* Protected Application Routes */}
          <Route
            path="/"
            element={
              <PrivateRoute>
                <DashboardLayout />
              </PrivateRoute>
            }
          >
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="stocks" element={<MarketsPage />} />
            <Route path="portfolio" element={<PortfolioPage />} />
            <Route path="stocks/:symbol" element={<StockDetailPage />} />
            
            {/* Phase Placeholders */}
            <Route path="watchlist" element={<WatchlistPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
            <Route path="settings" element={<SettingsPage />} />

            {/* Admin Only Routes */}
            <Route
              path="admin"
              element={
                <AdminRoute>
                  <AdminDashboardPage />
                </AdminRoute>
              }
            />
          </Route>

          {/* Catch All Redirect */}
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </BrowserRouter>
    </>
  );
};

const App = () => {
  return (
    <Provider store={store}>
      <AppContent />
    </Provider>
  );
};

export default App;
