import React from 'react';
import { FileText, Download, Folder } from 'lucide-react';

const Files = () => {
    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in">
            <div className="max-w-7xl mx-auto space-y-8">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Files & Documents</h1>
                        <p className="text-slate-500 mt-1">Access your statements, tax documents, and legal notifications.</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {/* Folder 1 */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 group cursor-pointer hover:shadow-md transition-all">
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-blue-50 text-blue-600 rounded-xl group-hover:bg-blue-600 group-hover:text-white transition-colors">
                                <Folder size={24} />
                            </div>
                            <span className="text-xs font-bold text-slate-400">3 items</span>
                        </div>
                        <h3 className="font-bold text-slate-900 mb-1">Monthly Statements</h3>
                        <p className="text-sm text-slate-500 mb-4">December 2025 available</p>
                    </div>

                    {/* Folder 2 */}
                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 group cursor-pointer hover:shadow-md transition-all">
                        <div className="flex items-start justify-between mb-4">
                            <div className="p-3 bg-purple-50 text-purple-600 rounded-xl group-hover:bg-purple-600 group-hover:text-white transition-colors">
                                <Folder size={24} />
                            </div>
                            <span className="text-xs font-bold text-slate-400">1 item</span>
                        </div>
                        <h3 className="font-bold text-slate-900 mb-1">Tax Documents</h3>
                        <p className="text-sm text-slate-500 mb-4">2024 Tax Forms</p>
                    </div>

                    {/* Empty State / Upload Placeholder */}
                    <div className="bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl p-6 flex flex-col items-center justify-center text-center cursor-pointer hover:border-brand-300 hover:bg-slate-100 transition-colors">
                        <div className="p-3 bg-white text-slate-400 rounded-full mb-3 shadow-sm">
                            <Download size={20} />
                        </div>
                        <h4 className="font-bold text-slate-700 text-sm">Download All</h4>
                        <p className="text-xs text-slate-400 mt-1">Export your data archive</p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Files;
