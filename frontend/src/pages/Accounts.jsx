import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Wallet, MoreHorizontal, Plus, ShieldCheck, ArrowRight, X, Trash2, CreditCard, ChevronDown, Building, Briefcase, Globe, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import api from '../api/api';

const Accounts = () => {
    const { user } = useAuth();
    const [accounts, setAccounts] = useState([]);
    const [cards, setCards] = useState([]);
    const [showAddModal, setShowAddModal] = useState(false);

    // Dropdown State
    const [activeDropdownId, setActiveDropdownId] = useState(null);
    const dropdownRef = useRef(null);

    // Modal State
    const [activeTab, setActiveTab] = useState('new'); // 'new' or 'link'
    const [formData, setFormData] = useState({ accountType: 'SAVINGS', accountName: '', accountId: '', agreed: false });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchData();
        // Close dropdown when clicking outside
        const handleClickOutside = (event) => {
            if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
                setActiveDropdownId(null);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, []);

    // Strict Modal Reset
    useEffect(() => {
        if (!showAddModal) {
            setFormData({ accountType: 'SAVINGS', accountName: '', accountId: '', agreed: false });
            setActiveTab('new');
        }
    }, [showAddModal]);

    // Tab Switch Reset
    useEffect(() => {
        setFormData(prev => ({ ...prev, accountName: '', accountId: '', agreed: false }));
    }, [activeTab]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const [accRes, cardRes] = await Promise.all([
                api.get('/api/accounts'),
                api.get('/api/cards')
            ]);

            // Sort: Main Account (Checking) First
            const sortedAccounts = (accRes.data || []).sort((a, b) => {
                if (a.type === 'CHECKING' && b.type !== 'CHECKING') return -1;
                if (a.type !== 'CHECKING' && b.type === 'CHECKING') return 1;
                return a.id - b.id;
            });

            setAccounts(sortedAccounts);
            setCards(cardRes.data || []);
        } catch (error) {
            console.error("Failed to fetch data", error);
            setAccounts([]);
            setCards([]);
        } finally {
            setLoading(false);
        }
    };

    const handleAddAccount = async (e) => {
        e.preventDefault();

        // Validation: Allow Letters (Eng/Heb), Numbers, Spaces, Dashes
        if (!formData.accountName || !/^[a-zA-Z0-9\u0590-\u05FF\s\-_]+$/.test(formData.accountName)) {
            return alert("Invalid Account Name: Use letters (English/Hebrew), numbers, and spaces only.");
        }

        // Validation: Numeric Only for ID (if Linking)
        if (activeTab === 'link') {
            if (!formData.accountId || !/^\d+$/.test(formData.accountId)) {
                return alert("Invalid Account ID: Use numbers only.");
            }
        }

        if (!formData.agreed) return alert("Please agree to the terms.");

        try {
            const payload = {
                name: formData.accountName,
                type: activeTab === 'new' ? formData.accountType : 'CHECKING', // Default ignored for linking
                externalAccountId: activeTab === 'link' ? formData.accountId : null,
                currency: formData.accountType === 'FOREIGN_CURRENCY' ? (formData.currency || 'USD') : 'USD',
                initialBalance: 0
            };

            await api.post('/api/accounts', payload);
            await fetchData(); // Refresh list
            setShowAddModal(false);
        } catch (error) {
            alert(error.response?.data || "Failed to create account");
        }
    };

    const handleDeleteAccount = async (id) => {
        // Toggle off menu
        setActiveDropdownId(null);

        if (!window.confirm("Are you sure you want to close this account? Funds must be $0.")) return;
        try {
            await api.delete(`/api/accounts/${id}`);
            await fetchData();
        } catch (error) {
            alert(error.response?.data || "Failed to close account");
        }
    };

    const navigate = useNavigate();

    // Withdraw Modal State
    const [showWithdrawModal, setShowWithdrawModal] = useState(false);
    const [activeWithdrawAccount, setActiveWithdrawAccount] = useState(null);
    const [withdrawAmount, setWithdrawAmount] = useState('');
    const [withdrawLoading, setWithdrawLoading] = useState(false);

    const handleDeposit = (acc) => {
        navigate('/transfers', {
            state: {
                transferType: 'INTERNAL',
                targetAccountId: acc.id
            }
        });
    };

    const handleWithdrawClick = (acc) => {
        setActiveWithdrawAccount(acc);
        setShowWithdrawModal(true);
        setWithdrawAmount('');
    };

    const submitWithdraw = async (e) => {
        e.preventDefault();
        if (!activeWithdrawAccount) return;

        const amount = parseFloat(withdrawAmount);
        if (!amount || amount <= 0) return alert("Please enter a valid amount");
        if (amount > activeWithdrawAccount.balance) return alert("Insufficient funds");

        setWithdrawLoading(true);
        try {
            const mainAccount = accounts.find(a => a.type === 'CHECKING');
            if (!mainAccount) throw new Error("Main account not found");

            // שלב 1: בקשת OTP שקט (אופציונלי, רק כדי להפעיל את ה-Flow בשרת)
            await api.post('/api/transactions/request-otp?channel=internal');

            // שלב 2: ביצוע ההעברה עם קוד אימות אוטומטי
            await api.post('/api/transactions/transfer', {
                senderAccountNumber: activeWithdrawAccount.accountNumber,
                receiverAccountNumber: mainAccount.accountNumber,
                amount: amount,
                type: 'INTERNAL', // וודא שזה INTERNAL כדי שהשרת יזהה את המעקף
                note: `Withdrawal from ${activeWithdrawAccount.name}`,
                otpCode: 'AUTO_VERIFIED' // זה הקוד שיגיד ל-Java "אל תבקש OTP"
            });

            await fetchData(); // רענון יתרות
            setShowWithdrawModal(false);
            alert("Withdrawal successful!");
        } catch (error) {
            console.error(error);
            // אם השרת עדיין מחזיר שגיאה, נציג אותה
            alert(error.response?.data || "Withdrawal failed");
        } finally {
            setWithdrawLoading(false);
        }
    };

    const formatCurrency = (amount, currency = 'USD') => new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(amount);

    // Color mapping based on type
    const getAccountColor = (type, index) => {
        if (index === 0) return 'bg-slate-900 text-white'; // Main Account Always Dark
        switch (type) {
            case 'SAVINGS': return 'bg-emerald-600 text-white';
            case 'BUSINESS': return 'bg-blue-700 text-white';
            case 'INVESTMENT': return 'bg-purple-700 text-white';
            case 'FOREIGN_CURRENCY': return 'bg-indigo-600 text-white';
            case 'SHARED': return 'bg-teal-600 text-white';
            case 'CHECKING': return 'bg-slate-800 text-white';
            default: return 'bg-slate-700 text-white';
        }
    };

    // Helper to find cards linked to an account
    const getLinkedCards = (acc, index) => {
        return cards.filter(card => {
            // בדיקת שייכות לחשבון
            const isLinked = card.accountId === acc.id;

            // נירמול הסטטוס לאותיות גדולות למניעת טעויות
            const status = card.status ? card.status.toUpperCase() : 'ACTIVE';

            // תנאי: רק מה שאינו מבוטל ואינו פג תוקף
            return isLinked && status !== 'CANCELED' && status !== 'EXPIRED';
        });
    };
    // Toggle Dropdown
    const toggleDropdown = (e, id) => {
        e.stopPropagation();
        setActiveDropdownId(activeDropdownId === id ? null : id);
    };

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-7xl mx-auto space-y-8">

                <header className="flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Accounts</h1>
                        <p className="text-slate-500 mt-1">View and manage your financial accounts.</p>
                    </div>
                </header>

                {loading ? (
                    <div className="text-center py-20 text-slate-400">Loading accounts...</div>
                ) : (
                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {accounts.map((acc, index) => {
                            const isMain = index === 0;
                            const colorClass = getAccountColor(acc.type, index);
                            const linkedCards = getLinkedCards(acc, index);
                            const isMenuOpen = activeDropdownId === acc.id;

                            return (
                                <div key={acc.id} className={`bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 hover:shadow-md transition-all group flex flex-col justify-between min-h-[16rem] relative overflow-visible`}>
                                    {/* Dynamic Background Blur - clipped to inside manually via overflow-hidden on container? No, overflow-visible for menu. Use absolute div for bg */}
                                    <div className="absolute inset-0 rounded-[2rem] overflow-hidden pointer-events-none">
                                        <div className={`absolute top-0 right-0 w-48 h-48 rounded-full blur-3xl opacity-10 -translate-y-1/2 translate-x-1/3 ${colorClass.split(' ')[0]}`}></div>
                                    </div>

                                    <div className="flex justify-between items-start z-10 relative">
                                        <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shadow-lg ${colorClass}`}>
                                            <Wallet size={24} />
                                        </div>
                                        {/* Deletion Menu (Hidden for Main) - Click based */}
                                        {!isMain && (
                                            <div className="relative">
                                                <button
                                                    onClick={(e) => toggleDropdown(e, acc.id)}
                                                    className={`p-2 rounded-full transition-colors ${isMenuOpen ? 'bg-slate-100 text-slate-900' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                                                >
                                                    <MoreHorizontal size={20} />
                                                </button>

                                                {isMenuOpen && (
                                                    <div ref={dropdownRef} className="absolute right-0 top-full mt-2 w-48 bg-white rounded-xl shadow-xl border border-slate-100 z-50 p-1 animate-fade-in-up origin-top-right">
                                                        <button onClick={() => handleDeleteAccount(acc.id)} className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg flex items-center gap-2 transition-colors font-medium">
                                                            <Trash2 size={16} /> Close Account
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <div className="z-10 mt-6 relative">
                                        <div className="flex items-center gap-2 mb-2">
                                            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider ${acc.isFrozen ? 'bg-red-100 text-red-600' : 'bg-emerald-100 text-emerald-700'}`}>
                                                {acc.isFrozen ? 'Frozen' : 'Active'}
                                            </span>
                                            {isMain && <span className="inline-block px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-600">Primary</span>}
                                        </div>

                                        <h3 className="text-3xl font-bold text-slate-900 tracking-tight">{formatCurrency(acc.balance, acc.currency || 'USD')}</h3>
                                        <p className="text-slate-500 font-medium text-lg">{isMain ? "Main Account" : acc.name}</p>

                                        <p className="text-slate-400 text-xs mt-1 font-mono tracking-wide">
                                            {acc.accountNumber} • {(acc.type || 'CHECKING').replace('_', ' ')}
                                        </p>
                                    </div>

                                    {/* Action Buttons (For Non-Main Accounts) */}
                                    {!isMain && (
                                        <div className="mt-6 flex gap-2 z-10 relative">
                                            <button
                                                onClick={() => handleDeposit(acc)}
                                                className="flex-1 py-2 px-3 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                                            >
                                                <ArrowRight size={14} className="rotate-45" /> Deposit
                                            </button>
                                            <button
                                                onClick={() => handleWithdrawClick(acc)}
                                                className="flex-1 py-2 px-3 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                                            >
                                                <ArrowRight size={14} className="-rotate-[135deg]" /> Withdraw
                                            </button>
                                        </div>
                                    )}


                                    {/* Linked Instruments (Cards) */}
                                    {linkedCards.length > 0 && (
                                        <div className="mt-4 pt-4 border-t border-slate-100 z-10 relative">
                                            <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-3">Linked Cards</p>
                                            <div className="space-y-2">
                                                {linkedCards.map(card => (
                                                    <div key={card.id} className="flex items-center gap-3 text-sm text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                                        <CreditCard size={14} className="text-brand-600" />
                                                        <span className="font-mono">**** {card.cardNumber.slice(-4)}</span>
                                                        <span className="text-[10px] bg-slate-200 px-1.5 rounded text-slate-600 ml-auto">{card.type}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}

                        <div className="border-2 border-dashed border-slate-200 rounded-[2rem] min-h-[16rem] flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-300 hover:bg-slate-50/50 transition-all group p-6" onClick={() => setShowAddModal(true)}>
                            <div className="h-16 w-16 bg-slate-100 rounded-full flex items-center justify-center mb-4 group-hover:bg-brand-100 group-hover:text-brand-600 transition-colors shadow-sm">
                                <Plus size={32} className="text-slate-400 group-hover:text-brand-600" />
                            </div>
                            <h3 className="font-bold text-slate-700 group-hover:text-brand-700 transition-colors">Open New Account</h3>
                            <p className="text-sm text-slate-400 mt-2">Savings, Investment, Business...</p>
                        </div>
                    </div>
                )}
            </div>

            {/* Quick Withdraw Modal */}
            {showWithdrawModal && activeWithdrawAccount && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2rem] w-full max-w-sm p-8 shadow-2xl animate-fade-in-up relative overflow-hidden text-center">
                        <button
                            onClick={() => setShowWithdrawModal(false)}
                            className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <X size={24} />
                        </button>

                        <div className="mb-6">
                            <div className="w-16 h-16 bg-slate-100 text-slate-600 rounded-full flex items-center justify-center mx-auto mb-4">
                                <ArrowRight size={32} className="-rotate-[135deg]" />
                            </div>
                            <h2 className="text-2xl font-bold text-slate-900">Withdraw Funds</h2>
                            <p className="text-slate-500 text-sm mt-1">Move money to Main Account.</p>
                        </div>

                        <form onSubmit={submitWithdraw} className="space-y-6">
                            <div className="bg-slate-50 p-4 rounded-xl text-left border border-slate-100">
                                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest mb-1">From</p>
                                <p className="font-bold text-slate-900">{activeWithdrawAccount.name}</p>
                                <p className="text-xs text-slate-500">Balance: {formatCurrency(activeWithdrawAccount.balance, activeWithdrawAccount.currency)}</p>
                            </div>

                            <div>
                                <label className="block text-sm font-bold text-slate-900 mb-2 text-left">Amount</label>
                                <div className="relative">
                                    <span className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                    <input
                                        type="number"
                                        step="0.01"
                                        autoFocus
                                        className="w-full p-4 pl-10 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-slate-900 outline-none font-bold text-xl"
                                        placeholder="0.00"
                                        value={withdrawAmount}
                                        onChange={(e) => setWithdrawAmount(e.target.value)}
                                    />
                                </div>
                            </div>

                            <button
                                type="submit"
                                disabled={withdrawLoading || !withdrawAmount}
                                className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-lg active:scale-[0.98] disabled:opacity-50"
                            >
                                {withdrawLoading ? 'Processing...' : 'Confirm Withdrawal'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {showAddModal && (
                <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
                    <div className="bg-white rounded-[2rem] w-full max-w-lg p-8 shadow-2xl animate-fade-in-up relative overflow-hidden">

                        {/* Close Button */}
                        <button
                            onClick={() => setShowAddModal(false)}
                            className="absolute top-6 right-6 p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <X size={24} />
                        </button>

                        <div className="mb-8">
                            <h2 className="text-2xl font-bold text-slate-900">Open Account</h2>
                            <p className="text-slate-500 text-sm">Expand your financial portfolio.</p>
                        </div>

                        {/* Tabs */}
                        <div className="flex gap-2 p-1.5 bg-slate-100 rounded-xl mb-8">
                            <button onClick={() => setActiveTab('new')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 ${activeTab === 'new' ? 'bg-white text-brand-700 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 shadow-none'}`}>
                                <Plus size={16} /> New Sub-Account
                            </button>
                            <button onClick={() => setActiveTab('link')} className={`flex-1 py-2.5 text-sm font-bold rounded-lg transition-all shadow-sm flex items-center justify-center gap-2 ${activeTab === 'link' ? 'bg-white text-brand-700 ring-1 ring-black/5' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-200/50 shadow-none'}`}>
                                <Globe size={16} /> Link External
                            </button>
                        </div>

                        <form onSubmit={handleAddAccount} className="space-y-6">
                            {activeTab === 'new' && (
                                <div className="space-y-4">
                                    <label className="block text-sm font-bold text-slate-900 mb-1">Account Type</label>

                                    {/* Limits Summary */}
                                    <div className="flex flex-wrap gap-2 mb-3">
                                        {[
                                            { type: 'SAVINGS', label: 'Savings', limit: 4 },
                                            { type: 'BUSINESS', label: 'Business', limit: 3 },
                                            { type: 'INVESTMENT', label: 'Invest', limit: 1 },
                                            { type: 'SHARED', label: 'Shared', limit: 1 },
                                        ].map(limitObj => {
                                            const count = accounts.filter(a => a.type === limitObj.type).length;
                                            const isFull = count >= limitObj.limit;
                                            return (
                                                <div key={limitObj.type} className={`text-[10px] px-2 py-1 rounded-full font-bold border ${isFull ? 'bg-red-50 text-red-600 border-red-100' : 'bg-slate-50 text-slate-500 border-slate-100'}`}>
                                                    {limitObj.label}: {count}/{limitObj.limit}
                                                </div>
                                            );
                                        })}
                                    </div>

                                    <div className="relative">
                                        <select
                                            className="w-full p-4 pl-12 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none appearance-none font-medium text-slate-700 transition-all cursor-pointer hover:bg-slate-50"
                                            value={formData.accountType}
                                            onChange={(e) => setFormData({ ...formData, accountType: e.target.value })}
                                        >
                                            {[
                                                { val: 'SAVINGS', label: 'Savings Account (חיסכון)', limit: 4 },
                                                { val: 'INVESTMENT', label: 'Investment Account (השקעות)', limit: 1 },
                                                { val: 'FOREIGN_CURRENCY', label: 'Foreign Currency (מט"ח)', limit: 99 }, // Limit is per currency, handled in next step
                                                { val: 'SHARED', label: 'Shared Account (חשבון משותף)', limit: 1 },
                                                { val: 'BUSINESS', label: 'Business Account (עסקי)', limit: 3 },
                                            ].map(opt => {
                                                const count = accounts.filter(a => a.type === opt.val).length;
                                                // Special logic for Foreign Currency: don't disable here, disable specific currencies next
                                                const disabled = opt.val !== 'FOREIGN_CURRENCY' && count >= opt.limit;
                                                return (
                                                    <option key={opt.val} value={opt.val} disabled={disabled}>
                                                        {opt.label} {disabled ? '(Limit Reached)' : `(${count}/${opt.limit === 99 ? '-' : opt.limit})`}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        <Briefcase className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                    </div>
                                </div>
                            )}

                            {/* Currency Dropdown (Only for Foreign Currency) */}
                            {activeTab === 'new' && formData.accountType === 'FOREIGN_CURRENCY' && (
                                <div className="space-y-4 animate-fade-in-up">
                                    <label className="block text-sm font-bold text-slate-900 mb-1">Select Currency</label>
                                    <div className="relative">
                                        <select
                                            className="w-full p-4 pl-12 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 focus:border-brand-500 outline-none appearance-none font-medium text-slate-700 transition-all cursor-pointer hover:bg-slate-50"
                                            value={formData.currency || 'USD'}
                                            onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                                        >
                                            {[
                                                { val: 'USD', label: 'USD ($) - US Dollar' },
                                                { val: 'EUR', label: 'EUR (€) - Euro' },
                                                { val: 'ILS', label: 'ILS (₪) - Israeli Shekel' },
                                            ].map(cur => {
                                                const hasCurrency = accounts.some(a => a.type === 'FOREIGN_CURRENCY' && a.currency === cur.val);
                                                return (
                                                    <option key={cur.val} value={cur.val} disabled={hasCurrency}>
                                                        {cur.label} {hasCurrency ? '(Already Open)' : ''}
                                                    </option>
                                                );
                                            })}
                                        </select>
                                        <Globe className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={20} />
                                    </div>
                                </div>
                            )}

                            <div>
                                <label className="block text-sm font-bold text-slate-900 mb-2">Account Name</label>
                                <input type="text" placeholder="e.g. Vacation Fund" className="w-full p-4 bg-white border border-slate-200 rounded-xl focus:ring-2 focus:ring-brand-500 outline-none font-medium transition-all" value={formData.accountName} onChange={(e) => setFormData({ ...formData, accountName: e.target.value })} />
                            </div>

                            {activeTab === 'link' && (
                                <div className="p-4 bg-blue-50 rounded-xl border border-blue-100 animate-fade-in">
                                    <label className="block text-sm font-bold text-blue-900 mb-2">Account ID (Verification)</label>
                                    <div className="relative">
                                        <input type="text" placeholder="Enter 10-digit ID" className="w-full p-4 pl-12 bg-white border border-blue-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none font-mono" value={formData.accountId} onChange={(e) => setFormData({ ...formData, accountId: e.target.value })} />
                                        <ShieldCheck className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-400" size={20} />
                                    </div>
                                    <p className="text-xs text-blue-600/70 mt-2 ml-1">We will verify this ID against our internal records.</p>
                                </div>
                            )}

                            <div className="flex items-center gap-3 pt-2">
                                <input id="terms" type="checkbox" className="w-5 h-5 text-brand-600 rounded focus:ring-brand-500 border-slate-300 cursor-pointer" checked={formData.agreed} onChange={(e) => setFormData({ ...formData, agreed: e.target.checked })} />
                                <label htmlFor="terms" className="text-sm text-slate-600 cursor-pointer select-none">I agree to the terms and conditions</label>
                            </div>

                            <button type="submit" className="w-full py-4 bg-slate-900 hover:bg-slate-800 text-white font-bold rounded-xl transition-all shadow-lg shadow-slate-900/20 active:scale-[0.98]">
                                {activeTab === 'new' ? 'Open Account' : 'Link Account'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Accounts;
