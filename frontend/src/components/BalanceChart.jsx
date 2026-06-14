// Small area chart of transaction amounts over time, theme-aware.
import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

const BalanceChart = ({ transactions, theme = 'light' }) => {
    // Reverse to chronological order and index each point for the x-axis.
    const data = transactions.slice().reverse().map((tx, index) => ({
        name: index + 1,
        amount: tx.amount
    }));

    const isLight = theme === 'light';
    const gridColor = isLight ? '#e2e8f0' : '#334155';
    const strokeColor = '#0ea5e9';
    const tooltipBg = isLight ? '#ffffff' : '#1e293b';
    const tooltipText = isLight ? '#1e293b' : '#ffffff';

    return (
        <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 10, right: 0, left: -20, bottom: 0 }}>
                <defs>
                    <linearGradient id="colorBalance" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor={strokeColor} stopOpacity={0.2} />
                        <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
                    </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="name" hide />
                <YAxis hide />
                <Tooltip
                    contentStyle={{
                        borderRadius: '12px',
                        border: 'none',
                        backgroundColor: tooltipBg,
                        color: tooltipText,
                        boxShadow: '0 4px 20px -2px rgba(0, 0, 0, 0.1)'
                    }}
                />
                <Area
                    type="monotone"
                    dataKey="amount"
                    stroke={strokeColor}
                    fillOpacity={1}
                    fill="url(#colorBalance)"
                    strokeWidth={3}
                    activeDot={{ r: 6, strokeWidth: 0, fill: strokeColor }}
                />
            </AreaChart>
        </ResponsiveContainer>
    );
};

export default BalanceChart;
