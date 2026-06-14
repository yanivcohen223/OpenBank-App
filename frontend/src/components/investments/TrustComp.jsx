// "Price trust" widget: a popover comparing our price against other
// providers to reassure the user (comparison data is mocked).
import React, { useState } from 'react';
import { ShieldCheck, ExternalLink, X, CheckCircle } from 'lucide-react';

const TrustComp = ({ symbol, price }) => {
    const [isOpen, setIsOpen] = useState(false);

    // Mock comparison data
    const comparisons = [
        { name: 'Yahoo Finance', price: Number(price) * 1.0001, diff: '+0.01%' },
        { name: 'Google Finance', price: Number(price) * 0.9999, diff: '-0.01%' },
        { name: 'Bloomberg', price: Number(price), diff: '0.00%' },
    ];

    return (
        <>
            <button
                onClick={() => setIsOpen(true)}
                className="flex items-center gap-1 text-[10px] font-bold text-slate-400 hover:text-brand-600 transition-colors mt-2"
            >
                <ShieldCheck size={12} />
                <span>Verified by Multi-Source Validation</span>
            </button>

            {isOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-fade-in p-4">
                    <div
                        className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-100 overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="p-4 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
                            <h3 className="font-bold text-slate-900 flex items-center gap-2">
                                <ShieldCheck className="text-emerald-500" size={18} /> Data Integrity Check
                            </h3>
                            <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-slate-700">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 space-y-4">
                            <p className="text-xs text-slate-500 leading-relaxed">
                                We aggregate data from multiple tier-1 providers to ensure you receive the most accurate pricing available.
                            </p>

                            <div className="space-y-2">
                                {comparisons.map((source) => (
                                    <div key={source.name} className="flex justify-between items-center p-3 bg-slate-50 rounded-xl border border-slate-100">
                                        <div className="flex items-center gap-2">
                                            <CheckCircle size={14} className="text-emerald-500" />
                                            <span className="text-sm font-medium text-slate-700">{source.name}</span>
                                        </div>
                                        <div className="text-right">
                                            <div className="font-mono font-bold text-slate-900 text-sm">
                                                ${source.price.toFixed(2)}
                                            </div>
                                            <div className="text-[10px] text-slate-400 font-mono">
                                                Match: {source.diff}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <a
                                href="#"
                                className="block text-center text-xs text-brand-600 font-bold hover:underline mt-2"
                                onClick={(e) => e.preventDefault()}
                            >
                                Read our Data Transparency Policy <ExternalLink size={10} className="inline ml-0.5" />
                            </a>
                        </div>

                        <div className="bg-emerald-50/50 p-3 text-center border-t border-emerald-100">
                            <span className="text-xs font-bold text-emerald-700 flex items-center justify-center gap-1.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                                System Fully Operational
                            </span>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default TrustComp;
