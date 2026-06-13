// Main navigation sidebar for the dashboard: nav links, logout, and an
// admin-only entry. Slides in as a drawer on mobile.
import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CreditCard, Wallet, Settings, LogOut, Globe, X, History, PiggyBank, FileText, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const Sidebar = ({ isOpen, onClose }) => {
    const { logout, user } = useAuth();
    const { isDark } = useTheme();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    const navItems = [
        { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
        { icon: Wallet, label: 'Accounts', path: '/accounts' },
        { icon: CreditCard, label: 'Cards', path: '/cards' },
        { icon: Globe, label: 'Transfers', path: '/transfers' },
        { icon: TrendingUp, label: 'Investments', path: '/investments' },
        { icon: History, label: 'History', path: '/history' },
        { icon: PiggyBank, label: 'Savings', path: '/savings' },
        { icon: FileText, label: 'Documents', path: '/files' },
        { icon: Settings, label: 'Settings', path: '/settings' },
    ];

    return (
        <>
            {/* Backdrop (Mobile Only) */}
            {isOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity"
                    onClick={onClose}
                />
            )}

            {/* Sidebar Drawer */}
            <aside className={`fixed top-0 left-0 z-50 h-full w-72 border-r flex flex-col shadow-2xl lg:shadow-none transform transition-all duration-300 ease-in-out lg:translate-x-0 ${isOpen ? 'translate-x-0' : '-translate-x-full'} ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-100'}`}>
                {/* Header / Branding */}
                <div className={`p-6 flex items-center justify-between border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-lg shadow-brand-500/30">
                            <Globe className="text-white" size={22} />
                        </div>
                        <div>
                            <h1 className={`text-xl font-bold tracking-tight leading-none ${isDark ? 'text-white' : 'text-slate-900'}`}>Open Bank</h1>
                            <p className={`text-[10px] uppercase tracking-widest font-bold mt-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>Premium Banking</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="lg:hidden p-2 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-full text-slate-500 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Navigation */}
                <nav className="flex-1 px-4 space-y-1.5 py-6 overflow-y-auto custom-scrollbar">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            onClick={() => { if (window.innerWidth < 1024) onClose(); }}
                            className={({ isActive }) => `flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 font-medium group ${isActive
                                ? (isDark
                                    ? 'bg-brand-900/20 text-brand-400 ring-1 ring-brand-500/20'
                                    : 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-200/50')
                                : (isDark
                                    ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900')
                                }`}
                        >
                            <item.icon size={20} className={({ isActive }) => `transition-colors ${isActive ? (isDark ? 'text-brand-400' : 'text-brand-600') : (isDark ? 'text-slate-500 group-hover:text-slate-300' : 'text-slate-400 group-hover:text-slate-600')}`} />
                            <span>{item.label}</span>
                            {/* Active Indicator Dot */}
                            {/* <div className={({isActive}) => isActive ? "ml-auto w-1.5 h-1.5 rounded-full bg-brand-600" : "hidden"} /> */}
                        </NavLink>
                    ))}
                </nav>

                {/* User Profile Footer */}
                <div className={`p-4 m-4 rounded-2xl border backdrop-blur-sm ${isDark ? 'bg-slate-800/50 border-slate-800' : 'bg-slate-50/80 border-slate-100'}`}>
                    <div className="flex items-center gap-3 mb-3">
                        <div className={`h-10 w-10 border rounded-full flex items-center justify-center font-bold shadow-sm ${isDark ? 'bg-slate-700 border-slate-600 text-brand-400' : 'bg-white border-slate-100 text-brand-600'}`}>
                            {user?.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className={`text-sm font-bold truncate ${isDark ? 'text-white' : 'text-slate-900'}`}>{user?.fullName || 'Guest User'}</p>
                            <p className={`text-xs truncate ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{user?.sub || user?.email || 'user@openbank.com'}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className={`flex items-center justify-center gap-2 text-xs font-bold p-2 rounded-lg transition-all w-full group ${isDark ? 'text-slate-400 hover:bg-red-900/20' : 'text-slate-500 hover:bg-red-50 hover:text-red-600'}`}
                    >
                        <LogOut size={16} className="group-hover:stroke-red-600" />
                        Sign Out
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
