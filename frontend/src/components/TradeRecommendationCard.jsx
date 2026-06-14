// Inline card shown in the AI chat when the advisor suggests a trade,
// with a one-click execute action.
import React from 'react';
import { TrendingUp, CheckCircle, X } from 'lucide-react';

const TradeRecommendationCard = ({ suggestion, onExecute }) => {
    return (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-2">
            <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                    <TrendingUp size={20} />
                </div>
                <div>
                    <h4 className="font-bold text-slate-900 text-sm">Trade Opportunity</h4>
                    <p className="text-xs text-slate-500">AI Analysis Suggestion</p>
                </div>
            </div>

            <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Symbol</span>
                    <span className="font-bold text-slate-900">{suggestion.symbol}</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Action</span>
                    <span className="font-bold text-emerald-600">BUY</span>
                </div>
                <div className="flex justify-between text-sm">
                    <span className="text-slate-500">Current Price</span>
                    <span className="font-mono font-bold text-slate-700">${suggestion.current_price}</span>
                </div>
            </div>

            <button
                onClick={onExecute}
                className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-lg text-xs transition-colors shadow-sm shadow-emerald-200"
            >
                Execute Trade
            </button>
        </div>
    );
};

export default TradeRecommendationCard;
