import React, { useState, useEffect } from 'react';
import { Calculator, TrendingUp, PiggyBank, ArrowRight, Lock, AlertCircle, CheckCircle } from 'lucide-react';

const Savings = () => {
    const [amount, setAmount] = useState(1000);
    const [years, setYears] = useState(5);
    const [rate, setRate] = useState(4.5); // 4.5% APY

    // Transfer Logic State
    const [transferAmount, setTransferAmount] = useState('');
    const [balance, setBalance] = useState(0);
    const [transferStatus, setTransferStatus] = useState('idle'); // idle, success, error, invalid

    useEffect(() => {
        // Fetch User Balance for "Protection" check
        const fetchBalance = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await fetch('http://localhost:9090/api/user/dashboard', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (response.ok) {
                    const data = await response.json();
                    setBalance(data.account?.balance || 0);
                }
            } catch (error) {
                console.error("Failed to fetch balance");
            }
        };
        fetchBalance();
    }, []);

    const handleTransfer = (e) => {
        e.preventDefault();
        const val = parseFloat(transferAmount);

        if (!val || val <= 0) {
            setTransferStatus('invalid');
            return;
        }

        if (val > balance) {
            setTransferStatus('error'); // Insufficient Funds
            return;
        }

        // Simulate success
        setTransferStatus('success');
        setTransferAmount('');
        setTimeout(() => setTransferStatus('idle'), 3000);
    };

    const calculateInterest = () => {
        // Compound Interest Formula: A = P(1 + r/n)^(nt)
        // Assuming monthly compounding (n=12)
        const n = 12;
        const r = rate / 100;
        const P = amount;
        const t = years;

        const A = P * Math.pow((1 + r / n), (n * t));
        return A;
    };

    const finalAmount = calculateInterest();
    const totalInterest = finalAmount - amount;

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-6xl mx-auto space-y-8">

                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Savings & Investments</h1>
                        <p className="text-slate-500 mt-1">Grow your wealth with high-yield savings.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Calculator Section */}
                    <div className="lg:col-span-2 bg-white rounded-[2rem] p-8 shadow-sm border border-slate-100">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-3 bg-brand-50 text-brand-600 rounded-xl">
                                <Calculator size={24} />
                            </div>
                            <h2 className="text-xl font-bold text-slate-900">Compound Interest Calculator</h2>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                            <div className="space-y-6">
                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Initial Deposit</label>
                                    <div className="relative">
                                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                        <input
                                            type="number"
                                            value={amount}
                                            onChange={(e) => setAmount(Number(e.target.value))}
                                            className="w-full pl-8 pr-4 py-3 bg-slate-50 rounded-xl font-bold text-slate-900 border-none focus:ring-2 focus:ring-brand-500"
                                        />
                                        <input
                                            type="range"
                                            min="100" max="100000" step="100"
                                            value={amount}
                                            onChange={(e) => setAmount(Number(e.target.value))}
                                            className="w-full mt-3 accent-brand-600"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">Time Period (Years)</label>
                                    <div className="flex items-center gap-4">
                                        <input
                                            type="number"
                                            value={years}
                                            onChange={(e) => setYears(Number(e.target.value))}
                                            className="w-24 px-4 py-3 bg-slate-50 rounded-xl font-bold text-slate-900 border-none focus:ring-2 focus:ring-brand-500"
                                        />
                                        <input
                                            type="range"
                                            min="1" max="30" step="1"
                                            value={years}
                                            onChange={(e) => setYears(Number(e.target.value))}
                                            className="flex-1 accent-brand-600"
                                        />
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-bold text-slate-700 mb-2">APY (%)</label>
                                    <div className="flex items-center gap-4">
                                        <input
                                            type="number"
                                            value={rate}
                                            onChange={(e) => setRate(Number(e.target.value))}
                                            className="w-24 px-4 py-3 bg-slate-50 rounded-xl font-bold text-slate-900 border-none focus:ring-2 focus:ring-brand-500"
                                        />
                                        <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-lg">Market Avg: 4.5%</span>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-slate-900 text-white p-8 rounded-3xl flex flex-col justify-between">
                                <div>
                                    <p className="text-slate-400 font-medium mb-1">Total Balance after {years} years</p>
                                    <h3 className="text-4xl font-bold tracking-tight text-emerald-400">
                                        {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(finalAmount)}
                                    </h3>
                                    <div className="mt-4 pt-4 border-t border-slate-700">
                                        <div className="flex justify-between text-sm mb-2">
                                            <span className="text-slate-400">Initial Principal</span>
                                            <span className="font-bold">{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(amount)}</span>
                                        </div>
                                        <div className="flex justify-between text-sm">
                                            <span className="text-slate-400">Total Interest Earned</span>
                                            <span className="font-bold text-emerald-400">+{new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(totalInterest)}</span>
                                        </div>
                                    </div>
                                </div>
                                <button className="w-full mt-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-900 font-bold rounded-xl transition-colors flex items-center justify-center gap-2">
                                    Start Saving Now <ArrowRight size={18} />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Right Column: Active Goals / Info */}
                    <div className="space-y-6">

                        {/* Quick Transfer to Savings */}
                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <PiggyBank size={20} className="text-brand-600" />
                                Quick Save
                            </h3>
                            <div className="mb-4 text-sm text-slate-500 flex justify-between">
                                <span>From Main Account:</span>
                                <span className="font-bold text-slate-900">${balance.toLocaleString()}</span>
                            </div>
                            <form onSubmit={handleTransfer}>
                                <div className="relative mb-4">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                                    <input
                                        type="number"
                                        placeholder="Amount"
                                        value={transferAmount}
                                        onChange={(e) => setTransferAmount(e.target.value)}
                                        className="w-full pl-8 pr-4 py-3 bg-slate-50 rounded-xl font-bold text-slate-900 border-none focus:ring-2 focus:ring-brand-500"
                                    />
                                </div>
                                <button
                                    type="submit"
                                    className="w-full py-3 bg-brand-600 hover:bg-brand-700 text-white font-bold rounded-xl transition-colors"
                                >
                                    Transfer to Vault
                                </button>
                            </form>

                            {/* Validation Messages */}
                            {transferStatus === 'error' && (
                                <div className="mt-4 p-3 bg-red-50 text-red-600 rounded-xl flex items-center gap-2 text-sm font-bold animate-pulse">
                                    <AlertCircle size={18} />
                                    Insufficient Funds
                                </div>
                            )}
                            {transferStatus === 'success' && (
                                <div className="mt-4 p-3 bg-emerald-50 text-emerald-600 rounded-xl flex items-center gap-2 text-sm font-bold animate-fade-in">
                                    <CheckCircle size={18} />
                                    Saved! (Simulated)
                                </div>
                            )}
                        </div>

                        <div className="bg-gradient-to-br from-purple-600 to-indigo-700 rounded-[2rem] p-8 text-white shadow-lg">
                            <div className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-6">
                                <TrendingUp size={24} className="text-white" />
                            </div>
                            <h3 className="text-xl font-bold mb-2">Premium Savings</h3>
                            <p className="text-purple-100 mb-6 text-sm">Unlock up to 5.25% APY with our Premium Metal plan. Join thousands of savers today.</p>
                            <button className="w-full py-3 bg-white text-indigo-900 font-bold rounded-xl hover:bg-purple-50 transition-colors">
                                Upgrade Plan
                            </button>
                        </div>

                        <div className="bg-white rounded-[2rem] p-6 shadow-sm border border-slate-100">
                            <h3 className="font-bold text-slate-900 mb-4 flex items-center gap-2">
                                <Lock size={18} className="text-slate-400" />
                                Locked Savings
                            </h3>
                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 text-center">
                                <PiggyBank size={32} className="text-slate-400 mx-auto mb-2" />
                                <p className="text-sm text-slate-500 font-medium">No active locked vaults.</p>
                                <button className="mt-3 text-xs font-bold text-brand-600 hover:underline">Create Vault</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Savings;
