// Files page: document vault — upload, search, download user documents and
// generate PDF account statements.
import React, { useState, useEffect, useRef } from 'react';
import api from '../api/api';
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
import { useTheme } from '../context/ThemeContext';

const Files = () => {
    const { isDark } = useTheme();
    const [files, setFiles] = useState([]);
    const [searchTerm, setSearchTerm] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('All');
    const fileInputRef = useRef(null);

    useEffect(() => {
        fetchFiles();
    }, []);

    const fetchFiles = async () => {
        try {
            console.log("Fetching files...");
            const response = await api.get('http://localhost:9090/api/documents');
            const data = response.data.map(doc => ({
                id: doc.id,
                name: doc.fileName,
                type: doc.fileType ? doc.fileType.split('/')[1].toUpperCase() : 'FILE',
                category: 'General', // Backend doesn't fully support categories yet, default to General
                date: new Date(doc.uploadedAt).toLocaleDateString(),
                size: (doc.fileSize / 1024 / 1024).toFixed(2) + ' MB',
                fileUrl: doc.fileUrl || doc.firebaseUrl // Fallback for old records
            }));
            console.log("RAW DATA:", data);
            setFiles(data);
        } catch (error) {
            console.error("Error fetching files:", error);
        }
    };

    const handleFileUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('file', file);

        try {
            await api.post('http://localhost:9090/api/documents/upload', formData, {
                headers: {
                    'Content-Type': 'multipart/form-data',
                },
            });
            fetchFiles(); // Refresh list
        } catch (error) {
            console.error("Error uploading file:", error);
            alert("Failed to upload file");
        }
    };

    const handleDownload = async (file) => {
        if (file.fileUrl || file.firebaseUrl) {
            window.open(file.fileUrl || file.firebaseUrl, '_blank');
        } else {
            // Fallback to backend proxy if needed
            try {
                const response = await api.get(`/documents/download/${file.id}`, { responseType: 'blob' });
                const url = window.URL.createObjectURL(new Blob([response.data]));
                const link = document.createElement('a');
                link.href = url;
                link.setAttribute('download', file.name);
                document.body.appendChild(link);
                link.click();
            } catch (error) {
                console.error("Error downloading file:", error);
            }
        }
    };

    const handleGenerateStatement = async () => {
        try {
            const response = await api.get('http://localhost:9090/api/documents/statement/pdf', { responseType: 'blob' });
            const url = window.URL.createObjectURL(new Blob([response.data]));
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', 'Monthly_Statement.pdf');
            document.body.appendChild(link);
            link.click();
        } catch (error) {
            console.error("Error generating statement:", error);
            alert("Failed to generate statement");
        }
    };

    const stats = [
        { label: 'Total Documents', value: files.length.toString(), icon: FileText, color: 'brand' },
        { label: 'Storage Used', value: files.reduce((acc, f) => acc + parseFloat(f.size), 0).toFixed(1) + ' MB', icon: Folder, color: 'purple' },
        // Placeholder for Last Update
        { label: 'Last Update', value: 'Just now', icon: FileIcon, color: 'blue' },
    ];

    const categories = [
        { name: 'General', count: files.length, date: new Date().toLocaleDateString(), color: 'blue' },
    ];

    // Filter Logic
    const filteredFiles = files.filter(file => {
        const matchesSearch = file.name.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = selectedCategory === 'All' || file.category === selectedCategory;
        return matchesSearch && matchesCategory;
    });

    const getFileIcon = (type) => {
        if (type.includes('XLS') || type.includes('SHEET')) return <FileSpreadsheet className="text-green-600" size={20} />;
        if (type.includes('CSV')) return <FileSpreadsheet className="text-green-600" size={20} />;
        if (type.includes('PDF')) return <FileText className="text-red-500" size={20} />;
        return <FileIcon className="text-slate-400" size={20} />;
    };

    const getCategoryBadgeColor = (category) => {
        switch (category) {
            case 'General': return isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-100 text-blue-700';
            default: return isDark ? 'bg-slate-700 text-slate-300' : 'bg-slate-100 text-slate-700';
        }
    };

    return (
        <div className={`min-h-screen p-8 animate-fade-in font-sans ${isDark ? 'bg-slate-900 text-white' : 'bg-slate-50 text-slate-900'}`}>
            <div className="max-w-7xl mx-auto space-y-8">

                {/* Header Section */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                        <h1 className={`text-3xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>Document Center</h1>
                        <p className={`mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Manage, organize, and track your financial documents.</p>
                    </div>
                    <div className="flex gap-3">
                        <button
                            onClick={handleGenerateStatement}
                            className={`flex items-center gap-2 px-4 py-2 border rounded-xl transition-colors shadow-sm font-medium ${isDark ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}>
                            <Download size={18} />
                            <span className="hidden sm:inline">Get Monthly Statement</span>
                        </button>
                        <button
                            onClick={() => fileInputRef.current.click()}
                            className="flex items-center gap-2 px-4 py-2 bg-brand-600 text-white rounded-xl hover:bg-brand-700 transition-colors shadow-lg shadow-brand-500/20 font-medium">
                            <Plus size={18} />
                            <span className="hidden sm:inline">Upload New Document</span>
                        </button>
                        <input
                            type="file"
                            ref={fileInputRef}
                            className="hidden"
                            onChange={handleFileUpload}
                        />
                    </div>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {stats.map((stat, idx) => (
                        <div key={idx} className={`p-5 rounded-2xl border shadow-sm flex items-center gap-4 ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                            <div className={`p-4 rounded-xl ${isDark ? 'bg-slate-700 text-brand-400' : `bg-${stat.color === 'brand' ? 'brand-50' : stat.color + '-50'} text-${stat.color === 'brand' ? 'brand-600' : stat.color + '-600'}`}`}>
                                <stat.icon size={24} />
                            </div>
                            <div>
                                <p className={`text-sm font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{stat.label}</p>
                                <p className={`text-2xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{stat.value}</p>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Detailed Files Table Section */}
                <div className={`rounded-2xl border shadow-sm overflow-hidden ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-100'}`}>
                    {/* Toolbar */}
                    <div className={`p-5 border-b flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${isDark ? 'border-slate-700' : 'border-slate-100'}`}>
                        <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Recent Files</h2>
                        <div className="flex gap-3 w-full sm:w-auto">
                            <div className="relative flex-1 sm:max-w-xs">
                                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                                <input
                                    type="text"
                                    placeholder="Search files..."
                                    className={`w-full pl-10 pr-4 py-2 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-brand-100 focus:border-brand-500 transition-all placeholder:text-slate-400 ${isDark ? 'bg-slate-700 border-slate-600 text-white' : 'bg-slate-50 border-slate-200 text-slate-900'}`}
                                    value={searchTerm}
                                    onChange={(e) => setSearchTerm(e.target.value)}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Table */}
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className={`border-b ${isDark ? 'bg-slate-700/50 border-slate-700' : 'bg-slate-50/50 border-slate-100'}`}>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">File Name</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Category</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Date Added</th>
                                    <th className="px-6 py-4 text-xs font-semibold text-slate-500 uppercase tracking-wider">Size</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-slate-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className={`divide-y ${isDark ? 'divide-slate-700' : 'divide-slate-100'}`}>
                                {filteredFiles.length > 0 ? (
                                    filteredFiles.map((file) => (
                                        <tr key={file.id} className={`group transition-colors ${isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-50/60'}`}>
                                            <td className="px-6 py-4">
                                                <div className="flex items-center gap-3">
                                                    <div className={`p-2 border rounded-lg shadow-sm ${isDark ? 'bg-slate-700 border-slate-600' : 'bg-white border-slate-100'}`}>
                                                        {getFileIcon(file.type)}
                                                    </div>
                                                    <div>
                                                        <p className={`text-sm font-medium transition-colors ${isDark ? 'text-white group-hover:text-brand-400' : 'text-slate-900 group-hover:text-brand-600'}`}>{file.name}</p>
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
                                                    <button
                                                        onClick={() => {
                                                            const url = file.fileUrl || file.firebaseUrl || file.url;
                                                            console.log("Opening URL:", url);
                                                            window.open(url, '_blank');
                                                        }}
                                                        className={`p-2 rounded-lg transition-all ${isDark ? 'text-slate-400 hover:text-blue-400 hover:bg-blue-500/10' : 'text-slate-400 hover:text-blue-600 hover:bg-blue-50'}`} title="View">
                                                        <Eye size={18} />
                                                    </button>
                                                    <button
                                                        onClick={() => handleDownload(file)}
                                                        className={`p-2 rounded-lg transition-all ${isDark ? 'text-slate-400 hover:text-brand-400 hover:bg-brand-500/10' : 'text-slate-400 hover:text-brand-600 hover:bg-brand-50'}`} title="Download">
                                                        <Download size={18} />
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
