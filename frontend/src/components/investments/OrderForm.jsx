// Buy/sell order form: BUY is entered as a dollar amount (shares derived),
// SELL as a share quantity, with live cost/fee/buying-power estimates.
import React, { useState, useEffect } from 'react';
import { DollarSign, Clock, AlertCircle, ArrowRight, Zap } from 'lucide-react';

const OrderForm = ({ symbol, price, buyingPower, onExecute, side, setSide, ownedQuantity }) => {
    const [orderType, setOrderType] = useState('MARKET'); // MARKET, LIMIT, STOP
    // side is now controlled by parent
    const [amount, setAmount] = useState(''); // Invest Amount (USD) OR Quantity (Shares)
    const [targetPrice, setTargetPrice] = useState(''); // For Limit/Stop

    // Derived values
    const numericPrice = Number(price) || 0;
    const numericAmount = Number(amount) || 0;
    const numericTarget = Number(targetPrice) || 0;

    // Estimation Logic
    let estimatedShares = 0;
    let estimatedCost = 0;

    if (side === 'BUY') {
        estimatedCost = numericAmount;
        estimatedShares = numericPrice > 0 ? (numericAmount / (orderType === 'MARKET' ? numericPrice : numericTarget || numericPrice)) : 0;
    } else {
        estimatedShares = numericAmount;
        estimatedCost = numericShares * (orderType === 'MARKET' ? numericPrice : numericTarget || numericPrice);
    }

    const fee = side === 'BUY' ? Math.max(1.00, estimatedCost * 0.001) : Math.max(1.00, estimatedCost * 0.001); // Min $1 or 0.1%
    const totalCost = side === 'BUY' ? estimatedCost + fee : estimatedCost - fee;
    const remainingPower = buyingPower - (side === 'BUY' ? totalCost : 0);

    // Proximity Indicator (for Limit)
    const proximity = numericTarget > 0 && numericPrice > 0
        ? ((numericTarget - numericPrice) / numericPrice) * 100
        : 0;

    // Auto-fill max sell amount when switching to SELL if we own shares
    useEffect(() => {
        if (side === 'SELL' && ownedQuantity > 0) {
            setAmount(ownedQuantity.toString());
        } else if (side === 'BUY') {
            // Optional: clear amount when switching back to buy? Or keep it? keeping for now.
            // setAmount('');
        }
    }, [side, ownedQuantity]);

    const handleSubmit = () => {
        if (!amount || (orderType !== 'MARKET' && !targetPrice)) return;

        onExecute({
            symbol,
            type: side,
            orderType,
            amount: side === 'BUY' ? numericAmount : 0,
            quantity: side === 'SELL' ? numericAmount : 0,
            price: orderType === 'MARKET' ? numericPrice : numericTarget
        });
    };

    const setPercentage = (pct) => {
        if (side === 'BUY') {
            setAmount((buyingPower * pct).toFixed(2));
        } else {
            if (ownedQuantity) {
                setAmount((ownedQuantity * pct).toString()); // Sell % of holdings
            }
        }
    };

    return (
        <div className="bg-white p-6 rounded-[2rem] shadow-sm border border-slate-100 flex flex-col h-full">
            {/* Header / Tabs */}
            <div className="flex bg-slate-100 p-1 rounded-xl mb-6">
                <button
                    onClick={() => setSide('BUY')}
                    className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${side === 'BUY' ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                >
                    Buy
                </button>
                {/* Only show Sell tab if we actually own this asset or if specifically enabled. 
                    User requested: "Remove the 'Sell' option from the main/general trading form." 
                    BUT also "Ensure that the 'Sell' tab in the trading form is only accessible or active when a specific owned asset is selected"
                  */}
                {ownedQuantity > 0 ? (
                    <button
                        onClick={() => setSide('SELL')}
                        className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${side === 'SELL' ? 'bg-white text-red-600 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}
                    >
                        Sell
                    </button>
                ) : (
                    <div className="flex-1 py-2 text-center text-xs font-bold text-slate-300 select-none cursor-not-allowed" title="You do not own this asset">
                        Sell
                    </div>
                )}
            </div>

            {/* Order Type Toggle */}
            <div className="flex gap-4 mb-6 border-b border-slate-100 pb-4">
                {['MARKET', 'LIMIT', 'STOP'].map(type => (
                    <button
                        key={type}
                        onClick={() => setOrderType(type)}
                        className={`text-xs font-bold uppercase tracking-wider pb-2 border-b-2 transition-colors ${orderType === type ? 'border-brand-600 text-brand-600' : 'border-transparent text-slate-400 hover:text-slate-600'}`}
                    >
                        {type} Order
                    </button>
                ))}
            </div>

            {/* Inputs */}
            <div className="space-y-4 flex-1">
                {/* Target Price Input (Limit/Stop) */}
                {orderType !== 'MARKET' && (
                    <div className="animate-fade-in-up">
                        <label className="text-xs font-bold text-slate-500 uppercase">Target Price</label>
                        <div className="relative mt-1">
                            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">$</span>
                            <input
                                type="number"
                                value={targetPrice}
                                onChange={(e) => setTargetPrice(e.target.value)}
                                className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 pl-8 py-3 font-mono font-bold text-slate-900 focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 transition-all outline-none"
                                placeholder="0.00"
                            />
                        </div>
                        {numericTarget > 0 && (
                            <div className="mt-2 flex items-center justify-between text-[10px] font-bold">
                                <span className="text-slate-400">Proximity</span>
                                <span className={`${proximity > 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                                    {proximity > 0 ? '+' : ''}{proximity.toFixed(2)}% from current
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {/* Amount Input */}
                <div>
                    <label className="text-xs font-bold text-slate-500 uppercase">
                        {side === 'BUY' ? 'Investment Amount' : 'Shares to Sell'}
                    </label>
                    <div className="relative mt-1">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">
                            {side === 'BUY' ? '$' : '#'}
                        </span>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className={`w-full bg-slate-50 border rounded-xl px-4 pl-8 py-3 font-mono font-bold text-slate-900 focus:ring-2 transition-all outline-none ${side === 'SELL' && numericAmount > ownedQuantity
                                    ? 'border-red-300 focus:border-red-500 focus:ring-red-500/20'
                                    : 'border-slate-200 focus:border-brand-500 focus:ring-brand-500/20'
                                }`}
                            placeholder="0.00"
                        />
                    </div>

                    {/* Validation Error Message */}
                    {side === 'SELL' && numericAmount > ownedQuantity && (
                        <div className="mt-2 flex items-center gap-1 text-[10px] font-bold text-red-500 animate-fade-in">
                            <AlertCircle size={10} />
                            <span>Exceeds available quantity ({ownedQuantity})</span>
                        </div>
                    )}

                    {/* Quick Taps */}
                    <div className="flex gap-2 mt-2">
                        {[0.25, 0.50, 0.75, 1.0].map(pct => (
                            <button
                                key={pct}
                                onClick={() => setPercentage(pct)}
                                className="flex-1 py-1 bg-slate-50 hover:bg-slate-100 text-[10px] font-bold text-slate-500 rounded-lg transition-colors border border-slate-100"
                            >
                                {pct * 100}%
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Dynamic Summary */}
            <div className="mt-8 bg-slate-50 rounded-2xl p-4 border border-slate-100 space-y-3">
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Est. Shares</span>
                    <span className="font-mono font-bold text-slate-900">{estimatedShares.toFixed(4)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                    <span className="text-slate-500">Est. Fee</span>
                    <span className="font-mono font-bold text-slate-900 text-xs">
                        ${fee.toFixed(2)} <span className="text-slate-400">(Flat + 0.1%)</span>
                    </span>
                </div>
                <div className="border-t border-slate-200 mt-2 pt-2 flex justify-between items-center">
                    <span className="font-bold text-slate-700">Total</span>
                    <span className="font-mono font-bold text-xl text-slate-900">${totalCost.toLocaleString()}</span>
                </div>
            </div>

            {/* Impact Bar */}
            {side === 'BUY' && (
                <div className="mt-4">
                    <div className="flex justify-between text-[10px] uppercase font-bold text-slate-400 mb-1">
                        <span>Buying Power Impact</span>
                        <span>${remainingPower.toLocaleString()} Left</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden flex">
                        <div className="h-full bg-slate-300" style={{ width: `${(remainingPower / buyingPower) * 100}%` }}></div>
                        <div className="h-full bg-brand-500 relative" style={{ width: `${(totalCost / buyingPower) * 100}%` }}>
                            <div className="absolute inset-0 bg-white/20 animate-pulse"></div>
                        </div>
                    </div>
                </div>
            )}

            {/* Execute Button */}
            <button
                onClick={handleSubmit}
                disabled={!amount || numericAmount <= 0 || (side === 'SELL' && numericAmount > ownedQuantity)}
                className={`w-full mt-6 py-4 rounded-xl font-bold text-white shadow-lg transition-all flex items-center justify-center gap-2 ${(!amount || numericAmount <= 0 || (side === 'SELL' && numericAmount > ownedQuantity))
                        ? 'bg-slate-300 cursor-not-allowed transform-none shadow-none'
                        : side === 'BUY'
                            ? 'bg-slate-900 hover:bg-slate-800 shadow-brand-900/20 hover:scale-[1.02]'
                            : 'bg-red-600 hover:bg-red-700 shadow-red-900/20 hover:scale-[1.02]'
                    }`}
            >
                {orderType === 'MARKET' ? <Zap size={18} /> : <Clock size={18} />}
                {orderType === 'MARKET' ? 'Execute Now' : `Place ${orderType} Order`}
            </button>
            <p className="text-center text-[10px] text-slate-400 mt-3 flex items-center justify-center gap-1">
                <AlertCircle size={10} /> Market is Open • Immediate Execution
            </p>
        </div>
    );
};

export default OrderForm;
