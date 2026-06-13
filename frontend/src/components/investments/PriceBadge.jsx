// Price tag with a live/delayed indicator (based on the data timestamp) and
// crypto-vs-stock decimal precision.
import React from 'react';
import { Wifi, AlertTriangle, Info } from 'lucide-react';

const PriceBadge = ({ symbol, price, timestamp, provider = "AlphaVantage" }) => {
    // 30 seconds threshold for delayed data
    const now = Date.now();
    const dataTime = new Date(timestamp).getTime();
    const isLive = (now - dataTime) < 30000; // < 30s considered live for this demo

    // Dynamic Precision
    const isCrypto = ['BTC', 'ETH', 'SOL', 'XRP'].includes(symbol?.toUpperCase());
    const decimals = isCrypto ? 8 : 2;

    // Check if price is valid number
    const numericPrice = Number(price);
    const displayPrice = !isNaN(numericPrice)
        ? numericPrice.toLocaleString('en-US', { minimumFractionDigits: decimals, maximumFractionDigits: decimals })
        : '--.--';

    return (
        <div className="flex items-end gap-3 font-mono group cursor-default">
            {/* Price */}
            <h2 className="text-4xl font-bold text-slate-900 tracking-tighter">
                ${displayPrice}
            </h2>

            {/* Live/Delayed Badge */}
            <div className="relative mb-1.5 peer">
                <div className={`flex items-center gap-1.5 px-2 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider border ${isLive
                        ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                        : 'bg-amber-50 text-amber-600 border-amber-100'
                    }`}>
                    {isLive ? (
                        <>
                            <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                            </span>
                            Live
                        </>
                    ) : (
                        <>
                            <AlertTriangle size={10} />
                            Delayed (15m)
                        </>
                    )}
                </div>
            </div>

            {/* Tooltip */}
            <div className="absolute opacity-0 group-hover:opacity-100 transition-opacity top-full mt-2 left-0 bg-slate-900 text-slate-200 text-xs p-3 rounded-lg shadow-xl w-64 z-50 pointer-events-none">
                <div className="flex items-center gap-2 mb-1 text-white font-bold">
                    <Info size={12} /> Data Source Info
                </div>
                <p>Prices sourced from <span className="text-white">{provider}</span>.</p>
                {!isLive && <p className="mt-1 text-slate-400">Delayed quotes are standard for free-tier accounts. Upgrade for real-time SIPC feeds.</p>}
                <div className="absolute -top-1 left-4 w-2 h-2 bg-slate-900 rotate-45"></div>
            </div>
        </div>
    );
};

export default PriceBadge;
