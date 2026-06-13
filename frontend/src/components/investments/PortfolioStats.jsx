// Stats panel for a selected holding (position weight, P&L) plus a mock
// market-session countdown timer.
import React, { useState, useEffect } from 'react';
import { Target, TrendingUp, TrendingDown, Clock } from 'lucide-react';

const PortfolioStats = ({ asset, portfolioTotal }) => {
    // Market Session Logic (Mocked for NASDAQ 9:30-16:00 EST)
    const [timeLeft, setTimeLeft] = useState('');

    useEffect(() => {
        const updateTimer = () => {
            const now = new Date();
            // Simple mockup: Assume market closes at 4 PM local time for demo purposes or convert to EST
            // Real logic would be complex time zone math
            const closeTime = new Date();
            closeTime.setHours(16, 0, 0, 0);

            const diff = closeTime - now;
            if (diff > 0) {
                const hrs = Math.floor(diff / (1000 * 60 * 60));
                const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                setTimeLeft(`${hrs}h ${mins}m until Close`);
            } else {
                setTimeLeft('Market Closed');
            }
        };
        const interval = setInterval(updateTimer, 60000);
        updateTimer();
        return () => clearInterval(interval);
    }, []);

    if (!asset) return (
        <div className="bg-slate-50 border border-slate-200 border-dashed rounded-2xl p-8 flex items-center justify-center text-slate-400 font-bold text-sm">
            Select an asset to view advanced position analytics.
        </div>
    );

    const weight = ((asset.currentValue / portfolioTotal) * 100).toFixed(1);
    const isHighExposure = weight > 20;
    const breakEven = asset.averagePrice; // Simplified, usually includes fees
    const pnl = asset.currentValue - (asset.quantity * asset.averagePrice);
    const isProfitable = pnl >= 0;

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-1 gap-4">

            {/* Context Badge */}
            <div className={`p-4 rounded-xl border flex items-start gap-3 ${isHighExposure ? 'bg-amber-50 border-amber-100' : 'bg-blue-50 border-blue-100'}`}>
                <div className={`p-2 rounded-full ${isHighExposure ? 'bg-amber-100 text-amber-600' : 'bg-blue-100 text-blue-600'}`}>
                    <Target size={18} />
                </div>
                <div>
                    <h4 className={`text-sm font-bold ${isHighExposure ? 'text-amber-900' : 'text-blue-900'}`}>
                        {isHighExposure ? 'High Portfolio Exposure' : 'Balanced Position'}
                    </h4>
                    <p className={`text-xs mt-1 leading-relaxed ${isHighExposure ? 'text-amber-700' : 'text-blue-700'}`}>
                        {asset.symbol} makes up <span className="font-bold">{weight}%</span> of your total holdings.
                        {isHighExposure && " Consider diversifying to reduce risk."}
                    </p>
                </div>
            </div>

            {/* Metrics Grid */}
            <div className="bg-white rounded-xl border border-slate-100 p-4 shadow-sm grid grid-cols-3 gap-4">
                <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Avg Cost</p>
                    <p className="text-lg font-bold text-slate-900">${asset.averagePrice.toFixed(2)}</p>
                </div>
                <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Unrealized P/L</p>
                    <p className={`text-lg font-bold flex items-center gap-1 ${isProfitable ? 'text-emerald-500' : 'text-red-500'}`}>
                        {isProfitable ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                        ${Math.abs(pnl).toFixed(2)}
                    </p>
                </div>
                <div>
                    <p className="text-[10px] uppercase font-bold text-slate-400">Break-Even</p>
                    <p className="text-lg font-bold text-slate-700">${breakEven.toFixed(2)}</p>
                </div>
            </div>

            {/* Market Timer */}
            <div className="bg-slate-900 text-white rounded-xl p-4 flex items-center justify-between shadow-lg shadow-slate-900/10">
                <div className="flex items-center gap-2">
                    <Clock size={16} className="text-brand-400" />
                    <span className="text-xs font-bold uppercase tracking-wider">NASDAQ Session</span>
                </div>
                <span className="font-mono font-bold text-sm text-brand-200">{timeLeft}</span>
            </div>

        </div>
    );
};

export default PortfolioStats;
