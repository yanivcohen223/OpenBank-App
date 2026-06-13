// Price chart for a selected asset with timeframe switching. Data is
// mock-generated client-side (no historical price API wired up).
import React, { useState, useEffect } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const ActiveChart = ({ symbol, currentPrice }) => {
    const [timeframe, setTimeframe] = useState('1D');
    const [loading, setLoading] = useState(false);
    const [data, setData] = useState([]);

    // Mock Data Generator based on timeframe
    useEffect(() => {
        setLoading(true);
        // Simulate API delay for "Senior Feel"
        const timer = setTimeout(() => {
            const points = timeframe === '1D' ? 24 : timeframe === '1W' ? 7 : 30;
            const mockData = [];
            let basePrice = currentPrice || 150;

            for (let i = 0; i < points; i++) {
                const change = (Math.random() - 0.5) * (basePrice * 0.02);
                basePrice += change;
                mockData.push({
                    time: i,
                    price: basePrice
                });
            }
            setData(mockData);
            setLoading(false);
        }, 800);
        return () => clearTimeout(timer);
    }, [timeframe, symbol, currentPrice]);

    const formatXAxis = (tick) => {
        if (timeframe === '1D') return `${tick}h`;
        if (timeframe === '1W') return `Day ${tick + 1}`;
        return tick;
    };

    return (
        <div className="bg-white rounded-[2rem] shadow-sm border border-slate-100 p-6 md:p-8 h-[400px] flex flex-col relative overflow-hidden">
            {/* Header / Tabs */}
            <div className="flex justify-between items-center mb-6 z-10">
                <h3 className="font-bold text-slate-900 flex items-center gap-2">
                    Market Performance
                </h3>
                <div className="flex bg-slate-50 p-1 rounded-xl border border-slate-100">
                    {['1D', '1W', '1M', '1Y', 'ALL'].map(tf => (
                        <button
                            key={tf}
                            onClick={() => setTimeframe(tf)}
                            className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${timeframe === tf ? 'bg-white shadow text-slate-900 scale-105' : 'text-slate-400 hover:text-slate-600'}`}
                        >
                            {tf}
                        </button>
                    ))}
                </div>
            </div>

            {/* Chart Area */}
            <div className="flex-1 w-full min-h-0 relative">
                {loading ? (
                    // Skeleton Loader
                    <div className="absolute inset-0 animate-pulse flex items-end gap-2 px-4 pb-4">
                        {[...Array(12)].map((_, i) => (
                            <div
                                key={i}
                                className="bg-slate-100 rounded-t-lg w-full"
                                style={{ height: `${Math.random() * 60 + 20}%` }}
                            ></div>
                        ))}
                    </div>
                ) : (
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={data}>
                            <defs>
                                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                            <XAxis
                                dataKey="time"
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={formatXAxis}
                                tick={{ fontSize: 10, fill: '#94a3b8', fontWeight: 'bold' }}
                                dy={10}
                            />
                            <YAxis
                                domain={['auto', 'auto']}
                                hide={true}
                            />
                            <Tooltip
                                contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                itemStyle={{ color: '#0f172a', fontWeight: 'bold' }}
                                formatter={(value) => [`$${value.toFixed(2)}`, 'Price']}
                            />
                            <Area
                                type="monotone"
                                dataKey="price"
                                stroke="#10b981"
                                strokeWidth={3}
                                fillOpacity={1}
                                fill="url(#colorPrice)"
                            />
                        </AreaChart>
                    </ResponsiveContainer>
                )}
            </div>
        </div>
    );
};

export default ActiveChart;
