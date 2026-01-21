import React, { useState } from 'react';
import {
    FileText,
    Download,
    Folder,
    Plus,
    Search,
    Eye,
    Trash2,
    FileSpreadsheet,
    File as FileIcon,
    Filter
} from 'lucide-react';

const Files = () => {
    // Mock Data for Stats
    const stats = [
        { label: 'Total Documents', value: '24', icon: FileText, color: 'brand' },
        { label: 'Last Update', value: '2 hours ago', icon: FileIcon, color: 'blue' },
        { label: 'Storage Used', value: '12MB / 100MB', icon: Folder, color: 'purple' },
    ];

    // Mock Data for Categories
    const categories = [
        { name: 'Banking', count: 8, date: 'Oct 24, 2025', color: 'blue' },
        { name: 'Investments', count: 5, date: 'Jan 15, 2026', color: 'purple' },
        { name: 'Credit Cards', count: 4, date: 'Dec 02, 2025', color: 'emerald' },
        { name: 'Tax Forms', count: 7, date: 'Jan 20, 2026', color: 'amber' },
    ];

    // Mock Data for Files
    const initialFiles = [
        { id: 1, name: 'Chase_Statement_Oct2025.pdf', type: 'PDF', category: 'Banking', date: 'Oct 24, 2025', size: '2.4 MB' },
        { id: 2, name: 'Investment_Portfolio_Q4.xlsx', type: 'XLS', category: 'Investments', date: 'Jan 15, 2026', size: '1.1 MB' },
        { id: 3, name: 'Amex_Transaction_History.csv', type: 'CSV', category: 'Credit Cards', date: 'Dec 02, 2025', size: '450 KB' },
        { id: 4, name: '1099_DIV_2024.pdf', type: 'PDF', category: 'Tax Forms', date: 'Jan 20, 2026', size: '890 KB' },
        { id: 5, name: 'Mortgage_Agreement_Signed.pdf', type: 'PDF', category: 'Banking', date: 'Sep 10, 2025', size: '5.2 MB' },
        { id: 6, name: 'Stock_Analysis_Report.pdf', type: 'PDF', category: 'Investments', date: 'Jan 10, 2026', size: '3.5 MB' },
    ];

    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');

    // Filter Logic
    const filteredFiles = initialFiles.filter(file => {
        const matchesSearch = file.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || file.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const getFileIcon = (type) => {
        switch (type) {
            case 'XLS': return <FileSpreadsheet className="text-green-600" size={20} />;
            case 'CSV': return <FileSpreadsheet className="text-green-600" size={20} />;
            case 'PDF': return <FileText className="text-red-500" size={20} />;
            default: return <FileIcon className="text-slate-400" size={20} />;
        }
    };

    const getCategoryBadgeColor = (category) => {
        switch (category) {
            case 'Banking': return 'bg-blue-100 text-blue-700';
            case 'Investments': return 'bg-purple-100 text-purple-700';
            case 'Credit Cards': return 'bg-emerald-100 text-emerald-700';
            case 'Tax Forms': return 'bg-amber-100 text-amber-700';
            default: return 'bg-slate-100 text-slate-700';
        }
    };

    return (
        <div className="min-h-screen bg-slate-50 p-8 animate-fade-in font-sans">
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Document Center</h1>
                        <p className="text-slate-500 mt-1">Manage, organize, and track your financial documents.</p>
                    </div>
                    <div className="flex gap-3">
                        <button className="flex items-center gap-2 px-4 py-2 bg-white border border-slate-200 text-slate-700 rounded-xl hover:bg-slate-50 transition-colors shadow-sm font-medium">
                            <Download size={18} />
                            <span className="hidden sm:inline">Export Data Archive</span>
                        </button>
                        <button className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/20 font-medium">
                            <Plus size={18} />
                            <span className="hidden sm:inline">Upload New Document</span>
                        </button>
                    </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {stats.map((stat, idx) => (
                        <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm flex items-center gap-4">
                            <div className={`p-4 rounded-xl bg-${stat.color === 'brand' ? 'brand-50' : stat.color + '-50'} text-${stat.color === 'brand' ? 'brand-600' : stat.color + '-600'}`}>
                                <stat.icon size={24} />
                            </div>
                            <div>
                                <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
                                <p className="text-2xl font-bold text-slate-900">{stat.value}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Category Grid (Quick Access) */}
                <div>
                    <h2 className="text-lg font-bold text-slate-900 mb-4">Quick Access</h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                        {categories.map((cat, idx) => (
                            <div key={idx} className="bg-white p-5 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                                <div className="flex justify-between items-start mb-3">
                                    <div className={`p-3 rounded-xl bg-${cat.color}-50 text-${cat.color}-600 group-hover:bg-${cat.color}-600 group-hover:text-white transition-colors`}>
                                        <Folder size={20} />
                                    </div>
                                    <span className="text-xs font-bold text-slate-400 bg-slate-50 px-2 py-1 rounded-lg">{cat.count} items</span>
                                </div>
                                <h3 className="font-bold text-slate-900">{cat.name}</h3>
                                <p className="text-xs text-slate-400 mt-1">Updated {cat.date}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Detailed Files Table Section */}
                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                    {/* Toolbar */}
                    <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <h2 className="text-lg font-bold text-slate-900">Recent Files</h2>
                        <div className="flex gap-3 w-full sm:w-auto">
                            <div className="relative flex-1 sm:max-w-xs">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search files..."
                                    className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all placeholder:text-slate-400"
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                            <div className="relative">
                                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
                                <select
                                    className="pl-10 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all appearance-none cursor-pointer text-slate-700 font-medium"
                                    value={selectedCategory}
                                    onChange={(e) => setSelectedCategory(e.target.value)}
                                >
                                    <option value="All">All Categories</option>
                                    {categories.map(c => <option key={c.name} value={c.name}>{c.name}</option>)}
                                </select>
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">File Name</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Added</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Size</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredFiles.length > 0 ? (
                                    filteredFiles.map((file) => (
                                        <tr key={file.id} className="group hover:bg-slate-50/60 transition-colors">
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className="p-2 bg-white border border-slate-100 rounded-lg shadow-sm">
                                                        {getFileIcon(file.type)}
                                                    </div>
                                                    <div>
                                                        <p className="text-sm font-medium text-slate-900 group-hover:text-brand-600 transition-colors">{file.name}</p>
                                                        <p className="text-xs text-slate-400">{file.type}</p>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-6 py-4">
                                                <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${getCategoryBadgeColor(file.category)}`}>
                                                    {file.category}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500">
                                                {file.date}
                                            </td>
                                            <td className="px-6 py-4 text-sm text-slate-500 font-mono">
                                                {file.size}
                                            </td>
                                            <td className="px-6 py-4 text-right">
                                                <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                    <button className="p-2 text-slate-400 hover:text-brand-600 hover:bg-brand-50 rounded-lg transition-all" title="Preview">
                                                        <Eye size={18} />
                                                    </button>
                                                    <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all" title="Download">
                                                        <Download size={18} />
                                                    </button>
                                                    <button className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all" title="Delete">
                                                        <Trash2 size={18} />
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan="5" className="px-6 py-12 text-center text-slate-400">
                                            <p>No files found matching your criteria.</p>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Files;
