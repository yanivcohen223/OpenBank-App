import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, CreditCard, Wallet, Settings, LogOut, Globe, X, History, PiggyBank, FileText, TrendingUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const Sidebar = ({ isOpen, onClose }) => {
    const { logout, user } = useAuth();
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
            <aside className={`fixed top-0 left-0 z-50 h-full w-72 bg-white flex flex-col shadow-2xl transform transition-transform duration-300 ease-in-out lg:translate-x-0 lg:shadow-none lg:border-r lg:border-slate-100 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}>
                {/* Header / Branding */}
                <div className="p-6 flex items-center justify-between border-b border-slate-100">
                    <div className="flex items-center gap-3">
                        <div className="h-10 w-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-lg shadow-brand-500/30">
                            <Globe className="text-white" size={22} />
                        </div>
                        <div>
                            <h1 className="text-xl font-bold text-slate-900 tracking-tight leading-none">Open Bank</h1>
                            <p className="text-[10px] uppercase tracking-widest text-slate-400 font-bold mt-0.5">Premium Banking</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="lg:hidden p-2 hover:bg-slate-50 rounded-full text-slate-500 transition-colors">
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
                                ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-200/50'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                                }`}
                        >
                            <item.icon size={20} className={({ isActive }) => `transition-colors ${isActive ? 'text-brand-600' : 'text-slate-400 group-hover:text-slate-600'}`} />
                            <span>{item.label}</span>
                            {/* Active Indicator Dot */}
                            {/* <div className={({isActive}) => isActive ? "ml-auto w-1.5 h-1.5 rounded-full bg-brand-600" : "hidden"} /> */}
                        </NavLink>
                    ))}
                </nav>

                {/* User Profile Footer */}
                <div className="p-4 m-4 bg-slate-50/80 rounded-2xl border border-slate-100 backdrop-blur-sm">
                    <div className="flex items-center gap-3 mb-3">
                        <div className="h-10 w-10 bg-white border border-slate-100 rounded-full flex items-center justify-center text-brand-600 font-bold shadow-sm">
                            {user?.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-bold text-slate-900 truncate">{user?.fullName || 'Guest User'}</p>
                            <p className="text-xs text-slate-500 truncate">{user?.sub || user?.email || 'user@openbank.com'}</p>
                        </div>
                    </div>
                    <button
                        onClick={handleLogout}
                        className="flex items-center justify-center gap-2 text-xs font-bold text-slate-500 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-all w-full group"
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
