"use client";

import { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer,
  LineChart, Line
} from 'recharts';
import { Download, AlertTriangle, TrendingUp, Package, Truck } from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export default function ReportsPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch(`${API_BASE_URL}/reports/summary`, { credentials: 'include' })
      .then(async res => {
        const d = await res.json();
        if (!res.ok) throw new Error(d.message || 'Failed to fetch report data');
        return d;
      })
      .then(d => {
        setData(d);
        setLoading(false);
      })
      .catch(err => {
        console.error('Failed to fetch report data', err);
        setData({ message: err.message });
        setLoading(false);
      });
  }, []);

  const exportLowStockCSV = () => {
    if (!data?.lowStockItems) return;
    const headers = ['Name', 'SKU', 'Category', 'Stock', 'Threshold', 'Unit Cost'];
    const rows = data.lowStockItems.map((i: any) => 
      [i.name, i.SKU, i.category, i.quantity, i.reorderThreshold, i.unitCost].join(',')
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'low_stock_report.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) {
    return <div className="p-8 text-center text-base text-gray-400">Loading reports...</div>;
  }

  if (!data || data.message) {
    return <div className="p-8 text-center text-base text-red-400">{data?.message || 'Error loading reports.'}</div>;
  }

  const { stockByCategory = [], lowStockItems = [], shipmentSummary = [], orderTrends = [] } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Reports & Analytics</h1>
          <p className="text-base text-gray-400">Gain insights into inventory health, orders, and shipments.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Orders Trend */}
        <div className="bg-card border border-white/5 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 text-white font-medium">
            <TrendingUp className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-white">Order Trends (Last 30 Days)</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={orderTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" />
                <XAxis dataKey="date" stroke="#ffffff50" fontSize={12} tickMargin={10} />
                <YAxis stroke="#ffffff50" fontSize={12} tickMargin={10} />
                <RechartsTooltip 
                  cursor={{ stroke: 'rgba(255, 255, 255, 0.1)', strokeWidth: 1 }}
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#ffffff20', color: '#fff', borderRadius: '8px', boxShadow: 'none' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Line type="monotone" dataKey="count" name="Orders" stroke="#3b82f6" strokeWidth={3} dot={false} activeDot={{ r: 8 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock By Category */}
        <div className="bg-card border border-white/5 rounded-xl p-6 shadow-sm">
          <div className="flex items-center gap-2 mb-6 text-white font-medium">
            <Package className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-white">Stock Value by Category</h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockByCategory} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#ffffff10" horizontal={false} />
                <XAxis type="number" stroke="#ffffff50" fontSize={12} tickFormatter={(v) => `$${v}`} />
                <YAxis dataKey="category" type="category" stroke="#ffffff50" fontSize={12} />
                <RechartsTooltip 
                  cursor={{ fill: 'transparent' }}
                  contentStyle={{ backgroundColor: '#1e293b', borderColor: '#ffffff20', color: '#fff', borderRadius: '8px', boxShadow: 'none' }}
                  itemStyle={{ color: '#fff' }}
                  formatter={(value) => [`$${value}`, 'Total Value']}
                />
                <Bar dataKey="value" fill="#3b82f6" radius={[0, 4, 4, 0]} barSize={20} activeBar={{ fill: '#60a5fa', stroke: '#2563eb', strokeWidth: 2 }} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Low Stock Items */}
        <div className="bg-card border border-white/5 rounded-xl flex flex-col shadow-sm lg:col-span-2 overflow-hidden">
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2 text-white font-medium">
              <AlertTriangle className="w-5 h-5 text-amber-500" />
              <h3 className="text-lg font-semibold text-white">Low Stock Alerts</h3>
              <span className="px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-400 text-xs font-bold">{lowStockItems.length}</span>
            </div>
            <button onClick={exportLowStockCSV} className="flex items-center gap-2 text-sm font-medium text-gray-300 hover:text-white bg-white/5 hover:bg-white/10 px-3.5 py-1.5 rounded-lg transition-colors cursor-pointer">
              <Download className="w-4 h-4" /> Export CSV
            </button>
          </div>
          <div className="overflow-auto max-h-80 custom-scrollbar relative">
            <table className="w-full text-base text-left">
              <thead className="text-sm font-semibold text-gray-400 uppercase tracking-wider bg-background/50 border-b border-white/5 sticky top-0 z-10">
                <tr>
                  <th className="px-5 py-4 font-semibold">Item</th>
                  <th className="px-5 py-4 font-semibold text-right">Stock</th>
                  <th className="px-5 py-4 font-semibold text-right">Threshold</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {lowStockItems.length === 0 ? (
                  <tr><td colSpan={3} className="px-5 py-10 text-center text-base text-gray-400">All items are well stocked!</td></tr>
                ) : (
                  lowStockItems.map((item: any) => (
                    <tr key={item._id} className="hover:bg-white/[0.02] transition-colors">
                      <td className="px-5 py-4">
                        <p className="font-medium text-white text-base">{item.name}</p>
                        <p className="text-sm text-gray-400 mt-0.5">{item.SKU}</p>
                      </td>
                      <td className="px-5 py-4 text-right font-medium text-red-400 text-base">{item.quantity}</td>
                      <td className="px-5 py-4 text-right text-gray-300 text-base">{item.reorderThreshold}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Shipment Status Summary */}
        <div className="bg-card border border-white/5 rounded-xl shadow-sm flex flex-col overflow-hidden">
          <div className="p-5 border-b border-white/5 flex items-center gap-2 text-white font-medium">
            <Truck className="w-5 h-5 text-primary" />
            <h3 className="text-lg font-semibold text-white">Shipment Overview</h3>
          </div>
          <div className="p-5 flex-1 flex flex-col justify-around gap-4">
            {['Preparing', 'In Transit', 'Delivered', 'Cancelled'].map(status => {
              const count = shipmentSummary.find((s: any) => s.status === status)?.count || 0;
              const total = shipmentSummary.reduce((sum: number, s: any) => sum + s.count, 0) || 1;
              const percentage = Math.round((count / total) * 100);
              
              const colorMap: Record<string, string> = {
                'Preparing': 'bg-blue-500',
                'In Transit': 'bg-primary',
                'Delivered': 'bg-emerald-500',
                'Cancelled': 'bg-rose-500',
              };

              return (
                <div key={status}>
                  <div className="flex justify-between text-base mb-1">
                    <span className="text-gray-300">{status}</span>
                    <span className="text-white font-medium">{count}</span>
                  </div>
                  <div className="w-full bg-background rounded-full h-2 overflow-hidden border border-white/5">
                    <div className={`h-full ${colorMap[status]}`} style={{ width: `${percentage}%` }}></div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
