import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Menu, Globe } from 'lucide-react';
import Sidebar from './components/Sidebar';
import AutoLogoutHandler from './components/AutoLogoutHandler';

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

const ProtectedRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user) return <Navigate to="/login" />;
    return children;
};

const AdminRoute = ({ children }) => {
    const { user, loading } = useAuth();
    if (loading) return null;
    if (!user || user.role !== 'ADMIN') return <Navigate to="/dashboard" />;
    return children;
};

// Layout Component to manage Sidebar and Header
const Layout = ({ children }) => {
    const [isSidebarOpen, setIsSidebarOpen] = useState(false);
    const location = useLocation();

    // Hide Layout on Login/Register/Home
    const isPublic = ['/login', '/register', '/'].includes(location.pathname);
    if (isPublic) return children;

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Top Header */}
            <header className="bg-white border-b border-slate-200 h-16 px-4 flex items-center justify-between sticky top-0 z-30">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => setIsSidebarOpen(true)}
                        className="p-2 hover:bg-slate-100 rounded-lg text-slate-600 transition-colors"
                    >
                        <Menu size={24} />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="h-8 w-8 bg-brand-600 rounded-lg flex items-center justify-center">
                            <Globe className="text-white" size={18} />
                        </div>
                        <h1 className="text-lg font-bold text-slate-900 tracking-tight">Open Bank</h1>
                    </div>
                </div>
            </header>

            {/* Sidebar Overlay */}
            <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

            {/* Main Content - Full Width */}
            <main className="w-full">
                {children}
            </main>
        </div>
    );
};

function App() {
    return (
        <AuthProvider>
            <Router>
                <AutoLogoutHandler />
                <Layout>
                    <Routes>
                        <Route path="/login" element={<Login />} />
                        <Route path="/register" element={<Register />} />

                        <Route path="/dashboard" element={
                            <ProtectedRoute>
                                <Dashboard />
                            </ProtectedRoute>
                        } />

                        <Route path="/accounts" element={
                            <ProtectedRoute>
                                <Accounts />
                            </ProtectedRoute>
                        } />

                        <Route path="/cards" element={
                            <ProtectedRoute>
                                <Cards />
                            </ProtectedRoute>
                        } />

                        <Route path="/transfers" element={
                            <ProtectedRoute>
                                <Transfers />
                            </ProtectedRoute>
                        } />

                        <Route path="/settings" element={
                            <ProtectedRoute>
                                <Settings />
                            </ProtectedRoute>
                        } />

                        <Route path="/admin" element={
                            <AdminRoute>
                                <AdminAudit />
                            </AdminRoute>
                        } />

                        <Route path="/" element={<Home />} />
                    </Routes>
                </Layout>
            </Router>
        </AuthProvider>
    );
}

export default App;
