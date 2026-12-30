// App shell: defines the public and protected route trees, wires the global
// providers (auth, theme, privacy), and applies the dashboard layout with sidebar.
import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { ThemeProvider, useTheme } from './context/ThemeContext';
import { PrivacyProvider } from './context/PrivacyContext';
import { Menu, Globe } from 'lucide-react';
import Sidebar from './components/Sidebar';
import AutoLogoutHandler from './components/AutoLogoutHandler';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { SECURITY_DEMO } from './security/xssDemo';
import SecurityDemoBar from './security/SecurityDemoBar';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AdminAudit from './pages/AdminAudit';
import Home from './pages/Home';
import Accounts from './pages/Accounts';
import Cards from './pages/Cards';
import Transfers from './pages/Transfers';
import Settings from './pages/Settings';
import Files from './pages/Files';
import History from './pages/History';
import Savings from './pages/Savings';
import Investments from './pages/Investments';

// Gate: waits for the auth check, then redirects unauthenticated users to /login.
const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user) return <Navigate to="/login" />;
    return children;
};

// Gate: same as ProtectedRoute but also requires the ADMIN role.
const AdminRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user || user.role !== 'ADMIN') return <Navigate to="/dashboard" />;
    return children;
};

// Layout for Public Pages (Login, Register, Home)
const PublicLayout = ({ children }) => {
    const { isDark } = useTheme();
    return <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>{children}</div>;
};

// Layout for Dashboard/Protected Pages
const DashboardLayout = () => {
    const { isDark } = useTheme();
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();

    // Close sidebar on route change (mobile)
    React.useEffect(() => {
        setIsSidebarOpen(false);
    }, [location.pathname]);

    return (
        <div className={`min-h-screen transition-colors duration-300 ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            {/* Mobile Header */}
            <div className="lg:hidden flex items-center justify-between p-4 bg-[var(--bg-secondary)] border-b border-[var(--input-border)] sticky top-0 z-30 transition-colors">
                <div className="flex items-center gap-2">
                    <div className="h-8 w-8 bg-brand-600 rounded-lg flex items-center justify-center">
                        <Globe className="text-white" size={18} />
                    </div>
                    <span className="font-bold text-lg text-[var(--text-main)]">Open Bank</span>
                </div>
                <button onClick={() => setIsSidebarOpen(true)} className="p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 rounded-lg transition-colors">
                    <Menu size={24} />
                </button>
            </div>

            {/* Main Content Area - Pushed by Sidebar on Desktop */}
            <main className="lg:ml-72 min-h-screen transition-all duration-300">
                <Outlet />
            </main>
        </div>
    );
};

function App() {
    return (
        <Router>
            <AuthProvider>
                <ThemeProvider>
                    <PrivacyProvider>
                        <AutoLogoutHandler />
                        <Routes>
                            {/* Public Routes */}
                            <Route element={<PublicLayout><Outlet /></PublicLayout>}>
                                <Route path="/login" element={<Login />} />
                                <Route path="/register" element={<Register />} />
                                <Route path="/" element={<Home />} />
                            </Route>

                            {/* Protected Dashboard Routes */}
                            <Route element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
                                <Route path="/dashboard" element={<Dashboard />} />
                                <Route path="/accounts" element={<Accounts />} />
                                <Route path="/cards" element={<Cards />} />
                                <Route path="/transfers" element={<Transfers />} />
                                <Route path="/settings" element={<Settings />} />
                                <Route path="/files" element={<Files />} />
                                <Route path="/history" element={<History />} />
                                <Route path="/savings" element={<Savings />} />
                                <Route path="/investments" element={<Investments />} />

                                <Route path="/admin" element={
                                    <AdminRoute>
                                        <AdminAudit />
                                    </AdminRoute>
                                } />
                            </Route>
                        </Routes>
                        <ToastContainer position="top-right" autoClose={4000} hideProgressBar={false} newestOnTop closeOnClick rtl={false} pauseOnFocusLoss draggable pauseOnHover theme="colored" />
                        {SECURITY_DEMO && <SecurityDemoBar />}
                    </PrivacyProvider>
                </ThemeProvider>
            </AuthProvider>
        </Router>
    );
}

export default App;
