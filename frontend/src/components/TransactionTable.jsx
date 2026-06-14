// Compact transaction list table with per-type icons and counterparty display.
import React from 'react';
import { ArrowDownLeft, ArrowUpRight, Repeat } from 'lucide-react';

const TransactionTable = ({ transactions }) => {
    return (
        <div className="overflow-x-auto">
            <table className="w-full">
                <thead className="text-left text-xs text-slate-500 uppercase tracking-wider border-b border-slate-100">
                    <tr>
                        <th className="pb-3 pl-2 font-semibold">Transaction</th>
                        <th className="pb-3 font-semibold">Counterparty</th>
                        <th className="pb-3 font-semibold">Date</th>
                        <th className="pb-3 pr-2 text-right font-semibold">Amount</th>
                    </tr>
                </thead>
                <tbody className="text-sm">
                    {transactions.map((tx) => (
                        <tr key={tx.id} className="group hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-0">
                            <td className="py-4 pl-2">
                                <div className="flex items-center gap-3">
                                    <div className={`p-2 rounded-full ${tx.type === 'DEPOSIT' ? 'bg-emerald-100 text-emerald-600' :
                                        tx.type === 'TRANSFER' ? 'bg-indigo-100 text-indigo-600' :
                                            'bg-slate-100 text-slate-600'
                                        }`}>
                                        {tx.type === 'DEPOSIT' && <ArrowDownLeft size={16} />}
                                        {tx.type === 'TRANSFER' && <Repeat size={16} />}
                                        {tx.type === 'WITHDRAWAL' && <ArrowUpRight size={16} />}
                                    </div>
                                    <span className="font-semibold text-slate-700">
                                        {tx.type.charAt(0) + tx.type.slice(1).toLowerCase()}
                                    </span>
                                </div>
                            </td>
                            {/* Seeded welcome bonus shows a friendly label; otherwise show the other party's account. */}
                            <td className="py-4 text-slate-600 font-medium">
                                {tx.senderAccountNumber === 'BANK_INIT' ? 'Open Bank Bonus' :
                                    tx.type === 'TRANSFER' ? tx.receiverAccountNumber : tx.senderAccountNumber}
                            </td>
                            <td className="py-4 text-slate-500">
                                {new Date(tx.timestamp).toLocaleDateString()}
                            </td>
                            <td className={`py-4 pr-2 text-right font-bold ${tx.type === 'DEPOSIT' || tx.type === 'INCOME' ? 'text-emerald-600' : 'text-slate-900'
                                }`}>
                                {tx.type === 'DEPOSIT' ? '+' : ''}${tx.amount}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};

export default TransactionTable;
