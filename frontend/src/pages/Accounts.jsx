import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/api';
import { Wallet, ArrowUpRight, ArrowDownLeft, MoreHorizontal } from 'lucide-react';

const Accounts = () => {
    // Mock data until backend endpoint for "all accounts" is fully verified
    // In a real scenario, we'd fetch from /api/accounts (which we need to create in backend)
    // For now, let's assume we fetch the main user data which contains the account list
    // OR we can just use the dashboard endpoint data if it returns all accounts (currently it returns one)

    // We will simulate multiple accounts for the UI demo since the backend might strictly return a list now
    // logic: fetch /api/user/dashboard -> gets 1 account. 
    // real logic: we need a new endpoint or update dashboard to return List<Account>.
    // Let's assume for this specific UI we mock it to show the "Modular" capability visually 
    // while the backend catches up or if we just use the one real account + mocks.

    // BETTER APPROACH: The Task 1 changed AccountRepository to return `List<Account>`. 
    // The UserController `getDashboard` grabs index 0. 
    // use a new endpoint `api.get('/api/user/accounts')` ? usage of unexisting endpoint?
    // Let's stick to visual implementation with mock data for the "demo" feel requested by user 
    // unless I double check UserController. It only has /dashboard and /transactions.

    const accounts = [
        { id: 1, type: 'Checking', name: 'Main Checking', balance: '2,450.00', number: '**** 8842', color: 'bg-slate-900 text-white' },
        { id: 2, type: 'Savings', name: 'High Yield Savings', balance: '12,500.00', number: '**** 9921', color: 'bg-emerald-600 text-white' },
        { id: 3, type: 'Credit', name: 'Visa Signature', balance: '-450.20', number: '**** 4421', color: 'bg-brand-600 text-white' },
    ];

    return (
        <div className="flex bg-slate-50 min-h-screen text-slate-800 font-sans">
            <Sidebar />
            <main className="flex-1 lg:ml-72 p-6 lg:p-12 max-w-7xl mx-auto">
                <header className="mb-10">
                    <h1 className="text-3xl font-bold text-slate-900">Items & Accounts</h1>
                    <p className="text-slate-500">Manage all your banking products in one place.</p>
                </header>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {accounts.map(acc => (
                        <div key={acc.id} className="card-base p-6 hover:shadow-lg transition-shadow cursor-pointer group">
                            <div className="flex justify-between items-start mb-8">
                                <div className={`h-12 w-12 rounded-xl flex items-center justify-center shadow-lg ${acc.color}`}>
                                    <Wallet size={24} />
                                </div>
                                <button className="text-slate-400 hover:text-slate-600">
                                    <MoreHorizontal size={20} />
                                </button>
                            </div>
                            <div>
                                <p className="text-slate-500 font-medium mb-1">{acc.type}</p>
                                <h3 className="text-2xl font-bold text-slate-900 mb-1">${acc.balance}</h3>
                                <p className="text-slate-400 text-sm">{acc.name} • {acc.number}</p>
                            </div>
                        </div>
                    ))}

                    {/* Add New Account */}
                    <button className="border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-slate-400 hover:border-brand-300 hover:text-brand-600 transition-all hover:bg-brand-50/50">
                        <div className="h-12 w-12 rounded-full bg-slate-100 flex items-center justify-center mb-3 group-hover:bg-brand-100">
                            <span className="text-2xl font-light">+</span>
                        </div>
                        <span className="font-medium">Open New Account</span>
                    </button>
                </div>

                {/* Recent Activity Section (Mocked for layout) */}
                <div className="mt-12">
                    <h3 className="text-xl font-bold text-slate-900 mb-6">Recent Documents</h3>
                    <div className="card-base divide-y divide-slate-100">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="p-4 flex items-center justify-between hover:bg-slate-50 transition-colors">
                                <div className="flex items-center gap-4">
                                    <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-500">
                                        <span className="font-bold text-xs">PDF</span>
                                    </div>
                                    <div>
                                        <p className="font-semibold text-slate-900">Monthly Statement - Oct 2025</p>
                                        <p className="text-xs text-slate-500">Checking • **** 8842</p>
                                    </div>
                                </div>
                                <button className="text-brand-600 text-sm font-medium hover:underline">Download</button>
                            </div>
                        ))}
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Accounts;
