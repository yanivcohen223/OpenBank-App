// Presentational gradient "credit card" tile showing name, masked number, and balance.
import React from 'react';
import { Wifi } from 'lucide-react';

const VirtualCard = ({ name, accountNumber, balance, type = 'Classic' }) => {
    return (
        <div className="relative h-56 w-full rounded-2xl p-6 text-white overflow-hidden shadow-lg transform transition-transform hover:scale-[1.02] bg-gradient-brand">

            {/* Patterns */}
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-2xl -translate-y-1/2 translate-x-1/3"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-2xl translate-y-1/2 -translate-x-1/3"></div>

            <div className="relative z-10 flex flex-col justify-between h-full">
                <div className="flex justify-between items-start">
                    <span className="font-bold tracking-widest text-lg opacity-90">OPEN BANK</span>
                    <Wifi className="rotate-90 opacity-80" size={24} />
                </div>

                <div className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-8 bg-yellow-400/90 rounded-md shadow-sm border border-yellow-500/50"></div>
                        <div className="text-xl font-mono tracking-widest text-shadow-sm opacity-90">
                            **** **** **** <span className="text-white font-bold">{accountNumber ? accountNumber.slice(-4) : '0000'}</span>
                        </div>
                    </div>

                    <div className="flex justify-between items-end">
                        <div>
                            <p className="text-[10px] opacity-70 uppercase tracking-widest mb-0.5">Card Holder</p>
                            <p className="text-sm font-medium tracking-wide uppercase">{name}</p>
                        </div>
                        <div className="text-right">
                            <p className="text-[10px] opacity-70 uppercase tracking-widest mb-0.5">Expires</p>
                            <p className="text-sm font-medium">12/28</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default VirtualCard;
