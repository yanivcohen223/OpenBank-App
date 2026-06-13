// Admin-only page: displays the backend audit log trail (logins, transfers, etc.).
import React, { useEffect, useState } from 'react';
import Sidebar from '../components/Sidebar';
import api from '../api/api';
import { ShieldAlert, RefreshCw } from 'lucide-react';

const AdminAudit = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const response = await api.get('/admin/logs');
                setLogs(response.data);
            } catch (error) {
                console.error("Failed to fetch logs", error);
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    if (loading) return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
            <RefreshCw className="animate-spin text-brand-600" size={32} />
        </div>
    );

    return (
        <div className="flex bg-slate-50 min-h-screen font-sans">
            <Sidebar />
            <div className="flex-1 lg:ml-72 p-6 lg:p-12 w-full max-w-7xl mx-auto">
                <header className="flex items-center gap-4 mb-10">
                    <div className="bg-red-50 p-3 rounded-full text-red-600 shadow-sm border border-red-100">
                        <ShieldAlert size={32} />
                    </div>
                    <div>
                        <h1 className="text-3xl font-bold text-slate-900">System Audit Log</h1>
                        <p className="text-slate-500">Monitoring all critical system events (Admin Only)</p>
                    </div>
                </header>

                <div className="card-base overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full">
                            <thead className="bg-slate-50 border-b border-slate-100">
                                <tr>
                                    <th className="text-left px-6 py-4 font-semibold text-slate-500 text-sm">Timestamp</th>
                                    <th className="text-left px-6 py-4 font-semibold text-slate-500 text-sm">Action</th>
                                    <th className="text-left px-6 py-4 font-semibold text-slate-500 text-sm">User</th>
                                    <th className="text-left px-6 py-4 font-semibold text-slate-500 text-sm">Details</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {logs.map((log) => (
                                    <tr key={log.id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-6 py-4 text-sm text-slate-500 whitespace-nowrap">
                                            {new Date(log.timestamp).toLocaleString()}
                                        </td>
                                        <td className="px-6 py-4">
                                            <span className={`px-2 py-1 rounded-full text-xs font-bold ${log.action.includes('FAILED') ? 'bg-red-50 text-red-700' :
                                                    log.action.includes('SUCCESS') ? 'bg-emerald-50 text-emerald-700' :
                                                        'bg-brand-50 text-brand-700'
                                                }`}>
                                                {log.action}
                                            </span>
                                        </td>
                                        <td className="px-6 py-4 text-sm font-medium text-slate-700">
                                            {log.username}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-slate-500">
                                            {log.details}
                                        </td>
                                    </tr>
                                ))}
                                {logs.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="px-6 py-12 text-center text-slate-400">
                                            No audit logs found.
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

export default AdminAudit;
