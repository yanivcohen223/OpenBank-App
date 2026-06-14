// Savings page: savings accounts with goal tracking, growth projection
// chart, and deposit/withdraw actions.
import React, { useState, useEffect } from 'react';
import {
    PiggyBank, ArrowRight, TrendingUp, DollarSign,
    ArrowDownLeft, ArrowUpRight, ShieldCheck, Plus, CheckCircle,
    Target, Calculator, Calendar, X, Clock, AlertTriangle, Trash2
} from 'lucide-react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { useTheme } from '../context/ThemeContext';
import api from '../api/api';

const Savings = () => {
    const { isDark } = useTheme();
    const [toast, setToast] = useState(null);
    const [loading, setLoading] = useState(true);
    const [savingsAccounts, setSavingsAccounts] = useState([]);
    const [selectedAccount, setSelectedAccount] = useState(null);
    const [checkingAccount, setCheckingAccount] = useState(null);
    const [transactions, setTransactions] = useState([]);

    // Goal State
    const [goal, setGoal] = useState(0);
    const [isSettingGoal, setIsSettingGoal] = useState(false);
    const [newGoalAmount, setNewGoalAmount] = useState('');

    // Transfer State
    const [transferAmount, setTransferAmount] = useState('');
    const [transferring, setTransferring] = useState(false);
    const [message, setMessage] = useState(null);

    // Calculator State
    const [calcInitial, setCalcInitial] = useState(1000);
    const [calcMonthly, setCalcMonthly] = useState(200);
    const [calcYears, setCalcYears] = useState(5);
    const [calcFreq, setCalcFreq] = useState(12); // 12=Monthly, 4=Quarterly, 1=Annually
    const [projectionData, setProjectionData] = useState([]);

    // Onboarding State
    const [creating, setCreating] = useState(false);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [createForm, setCreateForm] = useState({
        name: '',
        initialBalance: '',
        targetDate: '',
        goalAmount: ''
    });

    // Close Account State
    const [showCloseModal, setShowCloseModal] = useState(false);
    const [closing, setClosing] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    // Sync Goal with Selected Account
    useEffect(() => {
        if (selectedAccount) {
            const savedGoal = localStorage.getItem(`savings_goal_${selectedAccount.id}`);
            setGoal(savedGoal ? parseFloat(savedGoal) : 0);
            updateProjection();
            fetchTransactions(selectedAccount);

            // Reset UI State
            setMessage(null);
            setTransferAmount('');
            setNewGoalAmount('');
            setIsSettingGoal(false);
        }
    }, [selectedAccount]);

    // Recalculate Projection when inputs change
    useEffect(() => {
        updateProjection();
    }, [calcInitial, calcMonthly, calcYears, calcFreq]);

    const fetchData = async () => {
        setLoading(true);
        try {
            const accRes = await api.get('/api/accounts');
            const accounts = accRes.data || [];

            const savings = accounts.filter(a => a.type === 'SAVINGS');
            const checking = accounts.find(a => a.type === 'CHECKING');

            setSavingsAccounts(savings);
            setCheckingAccount(checking);

            if (savings.length > 0 && !selectedAccount) {
                setSelectedAccount(savings[0]);
            }
        } catch (error) {
            console.error("Failed to load data", error);
        } finally {
            setLoading(false);
        }
    };

    const fetchTransactions = async (account) => {
        if (!account || !account.accountNumber) return;
        try {
            const txRes = await api.get('/api/user/transactions');
            const allTxs = txRes.data || [];

            // Robust filtering: Convert to string to ensure safe comparison
            const targetAcc = String(account.accountNumber);

            const filtered = allTxs.filter(tx =>
                (tx.senderAccountNumber && String(tx.senderAccountNumber) === targetAcc) ||
                (tx.receiverAccountNumber && String(tx.receiverAccountNumber) === targetAcc)
            ).slice(0, 10);

            setTransactions(filtered);
        } catch (error) {
            console.error("Failed to fetch transactions");
        }
    };

    const handleOpenCreateModal = () => {
        setCreateForm({
            name: `Savings Account ${savingsAccounts.length + 1}`,
            initialBalance: '',
            targetDate: '',
            goalAmount: ''
        });
        setShowCreateModal(true);
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        setCreating(true);
        try {
            await api.post('/api/accounts', {
                name: createForm.name,
                type: 'SAVINGS',
                currency: 'USD',
                initialBalance: parseFloat(createForm.initialBalance) || 0,
                targetDate: createForm.targetDate || null,
                goalAmount: parseFloat(createForm.goalAmount) || null
            });
            await fetchData();
            setShowCreateModal(false);
        } catch (error) {
            alert("Failed to create account: " + (error.response?.data?.message || error.message));
        } finally {
            setCreating(false);
        }
    };

    const handleCloseAccount = async () => {
        if (!selectedAccount) return;

        // User confirmation
        const confirmMessage = selectedAccount.balance > 0
            ? `Warning: You still have $${selectedAccount.balance} in this account. Closing it will automatically transfer all funds back to your Checking account. Proceed?`
            : "Are you sure you want to close this savings account?";

        if (!window.confirm(confirmMessage)) return;

        setClosing(true);
        try {
            // Delete API call
            await api.delete(`/api/accounts/${selectedAccount.id}`);

            setToast({
                title: "Account Closed",
                message: selectedAccount.balance > 0
                    ? `Successfully transferred $${selectedAccount.balance} to your checking account.`
                    : "Your savings account has been closed.",
                type: "success"
            });

            // Reset local state
            setSelectedAccount(null);
            setShowCloseModal(false);

            // Refresh global data
            await fetchData();
            setTimeout(() => setToast(null), 5000);
        } catch (error) {
            console.error("Close failed:", error);
            setToast({
                title: "Action Failed",
                message: error.response?.data || "Could not close account",
                type: "error"
            });
            setTimeout(() => setToast(null), 5000);
        } finally {
            setClosing(false);
        }
    };

    const calculateRequiredMonthlyContribution = () => {
        if (!createForm.goalAmount || !createForm.targetDate) return 0;
        const target = new Date(createForm.targetDate);
        const now = new Date();
        const months = (target.getFullYear() - now.getFullYear()) * 12 + (target.getMonth() - now.getMonth());

        if (months <= 0) return 0;

        const goal = parseFloat(createForm.goalAmount);
        const initial = parseFloat(createForm.initialBalance) || 0;
        const remaining = goal - initial;

        if (remaining <= 0) return 0;

        return (remaining / months).toFixed(2);
    };

    const getTimeRemaining = (dateStr) => {
        if (!dateStr) return null;
        const target = new Date(dateStr);
        const now = new Date();
        const diffTime = target - now;
        if (diffTime <= 0) return "Goal Reached!";

        const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));
        const months = Math.floor(days / 30);

        if (months > 12) return `${Math.floor(months / 12)} Years ${months % 12} Months left`;
        if (months > 0) return `${months} Months ${days % 30} Days left`;
        return `${days} Days left`;
    };

    const handleSaveGoal = () => {
        if (!newGoalAmount || parseFloat(newGoalAmount) <= 0) return;
        const val = parseFloat(newGoalAmount);
        setGoal(val);
        localStorage.setItem(`savings_goal_${selectedAccount.id}`, val);
        setIsSettingGoal(false);
    };

    const handleTransfer = async (e) => {
        e.preventDefault();
        setMessage(null);
        if (!transferAmount || parseFloat(transferAmount) <= 0) return;

        if (!checkingAccount) {
            setMessage({ type: 'error', text: 'Checking account not found.' });
            return;
        }

        if (parseFloat(transferAmount) > checkingAccount.balance) {
            setMessage({ type: 'error', text: 'Insufficient funds.' });
            return;
        }

        setTransferring(true);
        try {
            await api.post('/api/transactions/transfer', {
                senderAccountNumber: checkingAccount.accountNumber,
                receiverAccountNumber: selectedAccount.accountNumber,
                amount: parseFloat(transferAmount),
                note: 'Quick Save'
                // Internal transfer between own accounts: the server skips OTP
            });
            setMessage({ type: 'success', text: 'Saved successfully!' });
            setTransferAmount('');

            // Smart Refresh: Fetch accounts directly
            const accRes = await api.get('/api/accounts');
            const accounts = accRes.data || [];

            const savings = accounts.filter(a => a.type === 'SAVINGS');
            const checking = accounts.find(a => a.type === 'CHECKING');

            setSavingsAccounts(savings);
            setCheckingAccount(checking);

            // Update selected account reference - this triggers useEffect to fetch transactions
            const updatedSelected = savings.find(a => a.id === selectedAccount.id);
            if (updatedSelected) {
                setSelectedAccount(updatedSelected);
            }

            setTimeout(() => setMessage(null), 3000);
        } catch (error) {
            console.error("Transfer error", error);
            const errorMsg = error.response?.data?.message || 'Transfer failed.';
            setMessage({ type: 'error', text: errorMsg });
        } finally {
            setTransferring(false);
        }
    };

    const updateProjection = () => {
        const data = [];
        let balance = calcInitial;
        const rate = 0.045; // 4.5% APY
        const periodsPerYear = calcFreq;
        const contributionPerPeriod = calcMonthly * (12 / calcFreq); // Approx logic

        for (let year = 0; year <= calcYears; year++) {
            data.push({ year: `Year ${year}`, amount: Math.round(balance) });
            // Add interest + contributions for next year
            for (let i = 0; i < 12; i++) {
                balance += (balance * rate) / 12; // Monthly interest
                if ((i + 1) % (12 / periodsPerYear) === 0) {
                    balance += contributionPerPeriod;
                }
            }
        }
        setProjectionData(data);
    };

    const formatCurrency = (val) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val || 0);

    if (loading) return (
        <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-slate-900' : 'bg-slate-50'}`}>
            <div className="w-16 h-16 border-4 border-t-emerald-600 rounded-full animate-spin border-slate-200/20"></div>
        </div>
    );

    return (
        <div className={`min-h-screen p-6 md:p-8 animate-fade-in pb-24 ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-7xl mx-auto space-y-8 mb-12">

                {/* Header & Tabs */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Savings</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Build your wealth securely.</p>
                    </div>

                    {savingsAccounts.length > 0 && (
                        <div className={`flex items-center p-1 rounded-xl border shadow-sm overflow-x-auto ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'}`}>
                            {savingsAccounts.map(acc => (
                                <button
                                    key={acc.id}
                                    onClick={() => setSelectedAccount(acc)}
                                    className={`px-4 py-2 rounded-lg text-sm font-bold whitespace-nowrap transition-all ${selectedAccount?.id === acc.id
                                        ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-700 shadow-sm')
                                        : (isDark ? 'text-slate-400 hover:bg-slate-700' : 'text-slate-500 hover:bg-slate-50')
                                        }`}
                                >
                                    {acc.name || `Savings ...${acc.accountNumber.slice(-4)}`}
                                </button>
                            ))}
                            <button onClick={handleOpenCreateModal} className={`px-3 py-2 rounded-lg ml-1 transition-colors ${isDark ? 'text-slate-500 hover:text-emerald-400 hover:bg-emerald-500/10' : 'text-slate-400 hover:text-emerald-600 hover:bg-emerald-50'}`}>
                                <Plus size={18} />
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* CREATE ACCOUNT MODAL */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className={`rounded-2xl w-full max-w-md p-6 shadow-2xl relative ${isDark ? 'bg-slate-800 text-white' : 'bg-white'}`}>
                        <button onClick={() => setShowCreateModal(false)} className={`absolute top-4 right-4 ${isDark ? 'text-slate-400 hover:text-white' : 'text-slate-400 hover:text-slate-600'}`}>
                            <X size={20} />
                        </button>

                        <h2 className={`text-2xl font-bold mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>Create Savings Account</h2>
                        <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Set your goals and start saving.</p>

                        <form onSubmit={handleCreateSubmit} className="space-y-4">
                            <div>
                                <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Account Name</label>
                                <input
                                    type="text"
                                    required
                                    value={createForm.name}
                                    onChange={e => setCreateForm({ ...createForm, name: e.target.value })}
                                    className={`w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                                    placeholder="e.g. Vacation Fund"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Target Amount ($)</label>
                                    <input
                                        type="number"
                                        value={createForm.goalAmount}
                                        onChange={e => setCreateForm({ ...createForm, goalAmount: e.target.value })}
                                        className={`w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-medium ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                                        placeholder="5000"
                                    />
                                </div>
                                <div>
                                    <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Target Date</label>
                                    <input
                                        type="date"
                                        value={createForm.targetDate}
                                        onChange={e => setCreateForm({ ...createForm, targetDate: e.target.value })}
                                        className={`w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-medium text-sm ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200'}`}
                                    />
                                </div>
                            </div>

                            <div>
                                <label className={`block text-xs font-bold uppercase mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Initial Deposit ($)</label>
                                <input
                                    type="number"
                                    value={createForm.initialBalance}
                                    onChange={e => setCreateForm({ ...createForm, initialBalance: e.target.value })}
                                    className={`w-full px-4 py-2 border rounded-xl focus:ring-2 focus:ring-emerald-500 outline-none font-bold ${isDark ? 'bg-slate-700 border-slate-600 text-emerald-400' : 'bg-slate-50 border-slate-200 text-emerald-700'}`}
                                    placeholder="0.00"
                                />
                            </div>

                            {createForm.goalAmount && createForm.targetDate && (
                                <div className={`p-4 rounded-xl flex items-start gap-3 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'}`}>
                                    <Calculator size={18} className="text-emerald-600 mt-0.5" />
                                    <div>
                                        <p className="text-xs font-bold text-emerald-600 uppercase">Monthly Saving Plan</p>
                                        <p className={`text-sm mt-1 ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                            You need to save <span className="font-bold">${calculateRequiredMonthlyContribution()}</span> per month to hit your goal.
                                        </p>
                                    </div>
                                </div>
                            )}

                            <button
                                type="submit"
                                disabled={creating}
                                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-lg shadow-emerald-500/20 transition-all mt-4 disabled:opacity-70"
                            >
                                {creating ? 'Creating...' : 'Create Account'}
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* CLOSE ACCOUNT MODAL */}
            {showCloseModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in">
                    <div className={`rounded-2xl w-full max-w-sm p-6 shadow-2xl relative text-center ${isDark ? 'bg-slate-800 text-white' : 'bg-white'}`}>
                        <div className={`mx-auto w-12 h-12 rounded-full flex items-center justify-center mb-4 ${isDark ? 'bg-red-500/10' : 'bg-red-100'}`}>
                            <AlertTriangle size={24} className="text-red-600" />
                        </div>
                        <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Liquidate & Close</h3>
                        <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                            {selectedAccount?.balance > 0
                                ? `The remaining ${formatCurrency(selectedAccount?.balance)} will be safely moved to your checking account before this account is deleted.`
                                : "Are you sure you want to close this account? This action cannot be undone."}
                        </p>

                        <div className="flex gap-3">
                            <button
                                onClick={() => setShowCloseModal(false)}
                                className={`flex-1 py-2 font-bold rounded-xl transition-colors ${isDark ? 'bg-slate-700 hover:bg-slate-600 text-slate-300' : 'bg-slate-100 hover:bg-slate-200 text-slate-700'}`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCloseAccount}
                                disabled={closing}
                                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-lg shadow-red-500/20 transition-all disabled:opacity-70"
                            >
                                {closing ? 'Processing...' : 'Confirm & Close'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {savingsAccounts.length === 0 ? (
                // --- STATE A: NO ACCOUNT ---
                <div className={`flex flex-col items-center justify-center text-center py-20 rounded-[2.5rem] shadow-sm border max-w-4xl mx-auto ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    <div className={`w-32 h-32 rounded-full flex items-center justify-center mb-8 shadow-inner ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'}`}>
                        <PiggyBank size={64} className="text-emerald-600" />
                    </div>
                    <h2 className={`text-3xl font-bold mb-4 ${isDark ? 'text-white' : 'text-slate-900'}`}>Start Growing Your Future</h2>
                    <p className={`max-w-md mx-auto mb-10 text-lg leading-relaxed ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                        Open a high-yield savings account today and earn <span className="text-emerald-500 font-bold">4.50% APY</span>.
                    </p>
                    <button onClick={handleOpenCreateModal} disabled={creating} className="px-10 py-5 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl text-lg shadow-xl shadow-emerald-500/20 hover:-translate-y-1 transition-all disabled:opacity-70 flex items-center gap-3">
                        {creating ? 'Creating...' : <>Open Savings Account <ArrowRight /></>}
                    </button>
                </div>
            ) : (
                // --- STATE B: DASHBOARD ---
                <div className="max-w-7xl mx-auto">
                    <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">

                        {/* LEFT COLUMN */}
                        <div className="xl:col-span-2 space-y-8">

                            {/* OVERVIEW CARD */}
                            <div className="bg-gradient-to-br from-emerald-600 to-teal-700 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden">
                                <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/3"></div>
                                <div className="relative z-10">
                                    <div className="flex justify-between items-start mb-8">
                                        <div>
                                            <p className="text-emerald-100 font-medium tracking-wide mb-1">{selectedAccount?.name || 'Savings Account'}</p>
                                            <h2 className="text-5xl font-bold tracking-tight">{formatCurrency(selectedAccount?.balance)}</h2>
                                        </div>
                                        <div className="bg-white/20 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 flex items-center gap-2">
                                            <TrendingUp size={18} className="text-emerald-100" />
                                            <span className="font-bold">4.50% APY</span>
                                        </div>
                                    </div>

                                    {/* Progress Bar Logic */}
                                    {goal > 0 ? (
                                        <>
                                            <div className="flex justify-between text-sm font-medium text-emerald-100/80 mb-2">
                                                <span>Progress to {formatCurrency(goal)}</span>
                                                <span>{Math.min(100, ((selectedAccount?.balance || 0) / goal * 100)).toFixed(1)}%</span>
                                            </div>
                                            <div className="h-3 bg-black/20 rounded-full mb-4 overflow-hidden">
                                                <div
                                                    className="h-full bg-emerald-300 shadow-[0_0_15px_rgba(110,231,183,0.5)] transition-all duration-1000 ease-out"
                                                    style={{ width: `${Math.max(0, Math.min(100, (selectedAccount?.balance || 0) / goal * 100))}%` }}
                                                ></div>
                                            </div>
                                        </>
                                    ) : selectedAccount && (selectedAccount.goalAmount || selectedAccount.targetDate) ? (
                                        // BACKEND GOAL LOGIC
                                        <>
                                            <div className="flex justify-between text-sm font-medium text-emerald-100/80 mb-2">
                                                <span>
                                                    Progress to {selectedAccount.goalAmount ? formatCurrency(selectedAccount.goalAmount) : 'Goal'}
                                                    {selectedAccount.targetDate && ` by ${new Date(selectedAccount.targetDate).toLocaleDateString()}`}
                                                </span>
                                                {selectedAccount.goalAmount ? (
                                                    <span>{Math.min(100, ((selectedAccount.balance || 0) / selectedAccount.goalAmount * 100)).toFixed(1)}%</span>
                                                ) : <span>On Track</span>}
                                            </div>

                                            {selectedAccount.goalAmount && (
                                                <div className="h-3 bg-black/20 rounded-full mb-4 overflow-hidden">
                                                    <div
                                                        className="h-full bg-emerald-300 shadow-[0_0_15px_rgba(110,231,183,0.5)] transition-all duration-1000 ease-out"
                                                        style={{ width: `${Math.max(0, Math.min(100, (selectedAccount.balance || 0) / selectedAccount.goalAmount * 100))}%` }}
                                                    ></div>
                                                </div>
                                            )}

                                            {selectedAccount.targetDate && (
                                                <div className="inline-flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-lg text-sm text-emerald-50 backdrop-blur-sm">
                                                    <Clock size={14} />
                                                    <span>{getTimeRemaining(selectedAccount.targetDate)}</span>
                                                </div>
                                            )}
                                        </>
                                    ) : (
                                        <div className="mt-8">
                                            {isSettingGoal ? (
                                                <div className="flex items-center gap-2 animate-fade-in">
                                                    <input
                                                        type="number"
                                                        autoFocus
                                                        placeholder="Target Amount"
                                                        value={newGoalAmount}
                                                        onChange={e => setNewGoalAmount(e.target.value)}
                                                        className="w-40 px-3 py-2 rounded-lg bg-white/20 text-white placeholder-emerald-200/50 border border-white/30 focus:outline-none focus:border-white"
                                                    />
                                                    <button onClick={handleSaveGoal} className="px-3 py-2 bg-emerald-400 text-teal-900 font-bold rounded-lg hover:bg-emerald-300">Set</button>
                                                    <button onClick={() => setIsSettingGoal(false)} className="px-3 py-2 text-emerald-200 hover:text-white">Cancel</button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => setIsSettingGoal(true)}
                                                    className="flex items-center gap-2 px-4 py-2 bg-white/10 hover:bg-white/20 text-emerald-50 rounded-lg backdrop-blur-sm transition-colors font-medium border border-white/10"
                                                >
                                                    <Target size={16} /> Set a Savings Goal
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* CALCULATOR */}
                            <div className={`rounded-[2rem] p-8 shadow-sm border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className={`p-3 rounded-xl ${isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-600'}`}>
                                        <Calculator size={24} />
                                    </div>
                                    <h3 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Variables & Projection</h3>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-start">
                                    <div className="space-y-6">
                                        <div className="space-y-4">
                                            <div>
                                                <label className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>Initial Deposit</label>
                                                <div className="relative mt-1">
                                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                                    <input
                                                        type="number"
                                                        value={calcInitial}
                                                        onChange={(e) => setCalcInitial(parseFloat(e.target.value) || 0)}
                                                        className={`w-full pl-8 pr-4 py-3 rounded-xl font-bold border-none focus:ring-2 focus:ring-emerald-500 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
                                                    />
                                                </div>
                                            </div>

                                            <div className="grid grid-cols-2 gap-4">
                                                <div>
                                                    <label className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>Contribution</label>
                                                    <div className="relative mt-1">
                                                        <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                                        <input
                                                            type="number"
                                                            value={calcMonthly}
                                                            onChange={(e) => setCalcMonthly(parseFloat(e.target.value) || 0)}
                                                            className={`w-full pl-6 pr-3 py-3 rounded-xl font-bold border-none focus:ring-2 focus:ring-emerald-500 ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
                                                        />
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>Freq</label>
                                                    <select
                                                        value={calcFreq}
                                                        onChange={(e) => setCalcFreq(parseInt(e.target.value))}
                                                        className={`w-full mt-1 px-3 py-3 rounded-xl font-bold border-none focus:ring-2 focus:ring-emerald-500 cursor-pointer ${isDark ? 'bg-slate-700 text-white' : 'bg-slate-50 text-slate-900'}`}
                                                    >
                                                        <option value={12}>Monthly</option>
                                                        <option value={4}>Quarterly</option>
                                                        <option value={1}>Annually</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <div>
                                                <label className={`text-xs font-bold uppercase tracking-widest ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>Duration: {calcYears} Years</label>
                                                <input
                                                    type="range"
                                                    min="1" max="30"
                                                    value={calcYears}
                                                    onChange={e => setCalcYears(parseInt(e.target.value))}
                                                    className="w-full mt-2 accent-emerald-600 cursor-pointer"
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className={`rounded-2xl p-6 h-full flex flex-col justify-between ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-900 text-white'}`}>
                                        <div>
                                            <p className="text-slate-400 text-sm font-medium mb-1">Projected Balance</p>
                                            <h3 className="text-4xl font-bold text-emerald-400 tracking-tight">
                                                {formatCurrency(projectionData[projectionData.length - 1]?.amount)}
                                            </h3>
                                            <p className="text-xs text-slate-500 mt-2">
                                                Based on 4.5% APY and your regular contributions.
                                            </p>
                                        </div>
                                        <div className="h-32 mt-4">
                                            <ResponsiveContainer width="100%" height="100%">
                                                <AreaChart data={projectionData}>
                                                    <defs>
                                                        <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                                            <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                                        </linearGradient>
                                                    </defs>
                                                    <Tooltip
                                                        contentStyle={{ backgroundColor: '#1e293b', border: 'none', borderRadius: '8px', color: '#fff' }}
                                                        itemStyle={{ color: '#34d399' }}
                                                        formatter={(value) => formatCurrency(value)}
                                                        labelStyle={{ color: '#94a3b8' }}
                                                    />
                                                    <Area type="monotone" dataKey="amount" stroke="#10b981" strokeWidth={3} fillOpacity={1} fill="url(#colorAmount)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            {/* CLOSE ACCOUNT BUTTON (Repositioned) */}
                            <div className="flex justify-center mt-6">
                                <button
                                    onClick={() => setShowCloseModal(true)}
                                    className={`text-sm font-medium flex items-center gap-2 transition-colors py-2 px-4 rounded-lg hover:bg-red-50 hover:text-red-500 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}
                                >
                                    <Trash2 size={16} /> Close Savings Account
                                </button>
                            </div>

                        </div>

                        {/* RIGHT COLUMN */}
                        <div className="space-y-8">

                            {/* QUICK TRANSFER */}
                            <div className={`rounded-[2rem] p-6 shadow-sm border ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                <h3 className={`font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    <Plus size={24} className="text-emerald-600" /> Quick Transfer
                                </h3>

                                <div className="space-y-4">
                                    <div className={`p-4 rounded-2xl border flex justify-between items-center ${isDark ? 'bg-slate-700 border-slate-600' : 'bg-slate-50 border-slate-100'}`}>
                                        <div>
                                            <p className={`text-xs font-bold uppercase ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>From Checking</p>
                                            <p className={`font-bold text-lg ${isDark ? 'text-emerald-400' : 'text-slate-900'}`}>{formatCurrency(checkingAccount?.balance)}</p>
                                        </div>
                                        <ArrowRight className="text-slate-300" size={20} />
                                    </div>

                                    <div className="relative">
                                        <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                        <input
                                            type="number"
                                            value={transferAmount}
                                            onChange={(e) => setTransferAmount(e.target.value)}
                                            className={`w-full p-4 pl-10 border rounded-2xl font-bold text-lg focus:ring-2 focus:ring-emerald-500 outline-none ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-white border-slate-200 text-slate-900'}`}
                                            placeholder="50.00"
                                        />
                                    </div>

                                    <button
                                        onClick={handleTransfer}
                                        disabled={transferring || !checkingAccount}
                                        className="w-full py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-2xl shadow-lg shadow-emerald-500/20 transition-all disabled:opacity-50"
                                    >
                                        {transferring ? 'Processing...' : 'Transfer Funds'}
                                    </button>
                                </div>

                                {message && (
                                    <div className={`mt-4 p-3 rounded-xl flex items-center gap-2 font-medium text-sm animate-fade-in ${message.type === 'success' ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700') : (isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600')}`}>
                                        {message.type === 'success' ? <CheckCircle size={18} /> : <ShieldCheck size={18} />}
                                        {message.text}
                                    </div>
                                )}
                            </div>

                            {/* TRANSACTION HISTORY */}
                            <div className={`rounded-[2rem] p-6 shadow-sm border min-h-[400px] ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                                <h3 className={`font-bold mb-6 flex items-center gap-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                    <ArrowUpRight size={20} className="text-slate-400" /> Activity
                                </h3>

                                <div className="space-y-4">
                                    {transactions.length === 0 ? (
                                        <div className="text-center py-12 text-slate-400">
                                            <p className="text-sm">No recent transactions</p>
                                        </div>
                                    ) : (
                                        transactions.map(tx => {
                                            const isDeposit = String(tx.receiverAccountNumber) === String(selectedAccount?.accountNumber);
                                            return (
                                                <div key={tx.id} className={`flex items-center justify-between p-3 rounded-xl transition-colors group ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-50'}`}>
                                                    <div className="flex items-center gap-3">
                                                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDeposit
                                                            ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-100 text-emerald-600')
                                                            : (isDark ? 'bg-slate-700 text-slate-400' : 'bg-slate-100 text-slate-500')
                                                            }`}>
                                                            {isDeposit ? <ArrowDownLeft size={18} /> : <ArrowUpRight size={18} />}
                                                        </div>
                                                        <div>
                                                            <p className={`font-bold text-sm ${isDark ? 'text-white' : 'text-slate-900'}`}>{isDeposit ? 'Deposit' : 'Withdrawal'}</p>
                                                            <p className="text-xs text-slate-400">{new Date(tx.timestamp).toLocaleDateString()}</p>
                                                        </div>
                                                    </div>
                                                    <span className={`font-bold text-sm ${isDeposit ? (isDark ? 'text-emerald-400' : 'text-emerald-600') : (isDark ? 'text-white' : 'text-slate-900')}`}>
                                                        {isDeposit ? '+' : '-'}{formatCurrency(tx.amount)}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>

                        </div>
                    </div>
                </div>
            )}
            {/* SUCCESS TOAST */}
            {toast && (
                <div className="fixed bottom-8 left-1/2 -translate-x-1/2 z-[200] animate-fade-in-up">
                    <div className={`flex items-center gap-4 p-4 rounded-2xl shadow-2xl border backdrop-blur-md ${toast.type === 'success'
                        ? 'bg-emerald-600/90 border-emerald-400 text-white'
                        : 'bg-red-600/90 border-red-400 text-white'
                        }`}>
                        <div className="bg-white/20 p-2 rounded-xl">
                            {toast.type === 'success' ? <CheckCircle size={24} /> : <AlertTriangle size={24} />}
                        </div>
                        <div className="pr-8">
                            <p className="font-bold text-sm">{toast.title}</p>
                            <p className="text-xs opacity-90">{toast.message}</p>
                        </div>
                        <button onClick={() => setToast(null)} className="absolute top-2 right-2 p-1 hover:bg-white/10 rounded-lg transition-colors">
                            <X size={16} />
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Savings;
