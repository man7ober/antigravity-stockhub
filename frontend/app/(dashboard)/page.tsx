"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { 
  Package, 
  ShoppingCart, 
  Truck, 
  Users, 
  ArrowUp, 
  ArrowDown,
  Calendar,
  MoreHorizontal
} from 'lucide-react';
import { BarChart, Bar, ResponsiveContainer, Cell } from 'recharts';

const StatusBadge = ({ status }: { status: string }) => {
  const styles: Record<string, string> = {
    Created: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    Processing: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
    Shipped: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
    Delayed: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    Delivered: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    Cancelled: 'bg-red-500/20 text-red-400 border border-red-500/30',
    Low: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
    Critical: 'bg-red-500/20 text-red-400 border border-red-500/30',
  };
  return (
    <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${styles[status] || 'bg-gray-800 text-gray-300'}`}>
      {status}
    </span>
  );
};

export default function Dashboard() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [today, setToday] = useState('');

  useEffect(() => {
    setToday(new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }));
    
    const fetchDashboard = async (showLoading = true) => {
      if (showLoading) setLoading(true);
      try {
        const res = await fetch(`http://localhost:5000/api/v1/dashboard?t=${Date.now()}`, { credentials: 'include' });
        if (res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (e) {
        console.error(e);
      } finally {
        if (showLoading) setLoading(false);
      }
    };
    
    // Initial fetch
    fetchDashboard(true);
    
    // Setup polling for live updates every 5 seconds
    const intervalId = setInterval(() => {
      fetchDashboard(false);
    }, 5000);

    const handleProfileUpdate = () => fetchDashboard(false);
    window.addEventListener('profileUpdated', handleProfileUpdate);
    
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('profileUpdated', handleProfileUpdate);
    };
  }, []);

  const kpiData = [
    { 
      title: 'Total Stock', 
      value: data?.kpiData?.totalStock || 0, 
      change: '+ 8%', 
      isPositive: true, 
      icon: Package,
      color: '#1e60f0',
      chart: [40, 50, 45, 60, 70, 80]
    },
    { 
      title: 'Processing Orders', 
      value: data?.kpiData?.processingOrders || data?.kpiData?.pendingOrders || 0, 
      change: '+ 12%', 
      isPositive: true, 
      icon: ShoppingCart, 
      color: '#10b981',
      chart: [30, 40, 45, 55, 65, 75]
    },
    { 
      title: 'Active Shipments', 
      value: data?.kpiData?.activeShipments || 0, 
      change: '+ 20%', 
      isPositive: true, 
      icon: Truck,
      color: '#f59e0b',
      chart: [10, 15, 12, 18, 22, 25]
    },
    { 
      title: 'Active Suppliers', 
      value: data?.kpiData?.activeSuppliers || 0, 
      change: '- 6%', 
      isPositive: false, 
      icon: Users,
      color: '#8b5cf6',
      chart: [35, 34, 34, 33, 32, 32]
    },
  ];

  const getActionText = (type: string, quantity: number) => {
    switch (type) {
      case 'IN': return `Stock In: ${quantity} units`;
      case 'OUT': return `Stock Out: ${quantity} units`;
      case 'ADJUST': return `Stock Adjusted: ${quantity} units`;
      case 'RESERVE': return `Stock Reserved: ${quantity} units`;
      case 'UNRESERVE': return `Stock Unreserved: ${quantity} units`;
      default: return `${type} ${quantity} units`;
    }
  };

  const getShortType = (type: string) => {
    switch (type) {
      case 'IN': return 'IN';
      case 'OUT': return 'OUT';
      case 'ADJUST': return 'ADJ';
      case 'RESERVE': return 'RSV';
      case 'UNRESERVE': return 'UNR';
      default: return type.substring(0, 3).toUpperCase();
    }
  };

  const recentActivity = (data?.recentActivity || [])
    .filter((act: any) => act.inventoryItemId?.name || act.itemName)
    .map((act: any) => {
      const name = act.inventoryItemId?.name || act.itemName;
      const sku = act.inventoryItemId?.SKU || act.itemSKU;
      const desc = sku ? `SKU: ${sku} (${name})` : name;
      return {
        id: act._id,
        type: getShortType(act.type),
        action: getActionText(act.type, act.quantity),
        desc,
        time: new Date(act.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        date: new Date(act.createdAt).toLocaleDateString(),
        color: ['IN', 'UNRESERVE'].includes(act.type) ? 'text-emerald-500' : (act.type === 'OUT' ? 'text-blue-500' : 'text-amber-500'),
        bg: ['IN', 'UNRESERVE'].includes(act.type) ? 'bg-emerald-500/20' : (act.type === 'OUT' ? 'bg-blue-500/20' : 'bg-amber-500/20')
      };
    });

  const recentOrders = (data?.recentOrders || []).slice(0, 5).map((order: any) => ({
    id: order.orderNumber,
    customer: order.customerName,
    items: order.items?.length || 0,
    status: order.status,
    price: order.totalAmount || 0,
    date: new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })
  }));

  const lowStockItems = (data?.lowStockItems || []).map((item: any) => ({
    product: item.name,
    sku: item.SKU,
    stock: item.quantity,
    threshold: item.reorderThreshold,
    status: item.quantity <= 0 ? 'Critical' : 'Low'
  }));

  if (loading) {
    return <div className="text-white">Loading dashboard...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="flex items-center justify-between">
        <div>
          <p className="text-primary font-medium text-sm mb-1 uppercase tracking-wider">Welcome back, {data?.user?.firstName || 'User'}</p>
          <h1 className="text-3xl font-bold text-white mb-2">Warehouse Overview</h1>
          <p className="text-gray-400">Track inventory, manage orders and keep your warehouse running smoothly.</p>
        </div>
        <div className="flex items-center gap-2 bg-card border border-card/50 px-4 py-2 rounded-lg text-sm text-gray-300">
          <Calendar className="w-4 h-4 text-gray-400" />
          <span>{today}</span>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi, index) => (
          <div 
            key={index} 
            className="bg-card rounded-xl p-4 border border-white/5 relative overflow-hidden flex items-center gap-3.5 hover:border-white/10 transition-colors"
          >
            {/* Left: Icon Box */}
            <div className="w-12 h-12 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center shrink-0">
              <kpi.icon className="w-6 h-6" style={{ color: kpi.color }} />
            </div>

            {/* Right: Text Information */}
            <div className="min-w-0 flex-1">
              <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-gray-400 truncate" title={kpi.title}>
                {kpi.title}
              </p>
              <h3 className="text-3xl font-bold text-white tracking-tight leading-none mt-1">
                {kpi.value.toLocaleString()}
              </h3>
            </div>
          </div>
        ))}
      </div>

      {/* Middle Section: Low Stock & Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Low Stock Items */}
        <div className="lg:col-span-2 bg-card rounded-xl border border-white/5 flex flex-col">
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-amber-500"></div>
              <h2 className="text-lg font-semibold text-white">Low Stock Items</h2>
            </div>
            <Link href="/reports" className="text-primary text-sm font-medium hover:underline">View All</Link>
          </div>
          <div className="p-0 overflow-x-auto flex-1">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 uppercase bg-background/50 border-b border-white/5">
                <tr>
                  <th className="px-5 py-3 font-medium">Product</th>
                  <th className="px-5 py-3 font-medium">SKU</th>
                  <th className="px-5 py-3 font-medium text-right">Current Stock</th>
                  <th className="px-5 py-3 font-medium text-right">Threshold</th>
                  <th className="px-5 py-3 font-medium text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {lowStockItems.length > 0 ? lowStockItems.map((item: any) => (
                  <tr key={item.sku} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-background flex items-center justify-center">
                        <Package className="w-4 h-4 text-gray-400" />
                      </div>
                      {item.product}
                    </td>
                    <td className="px-5 py-4 text-gray-400">{item.sku}</td>
                    <td className="px-5 py-4 text-right font-medium text-red-400">{item.stock}</td>
                    <td className="px-5 py-4 text-right text-gray-400">{item.threshold}</td>
                    <td className="px-5 py-4 text-center"><StatusBadge status={item.status} /></td>
                  </tr>
                )) : <tr><td colSpan={5} className="px-5 py-4 text-center text-gray-400">All stocks are healthy</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="bg-card rounded-xl border border-white/5 flex flex-col">
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
              <h2 className="text-lg font-semibold text-white">Recent Activity</h2>
            </div>
          </div>
          <div className="p-5 space-y-6 overflow-y-auto max-h-[340px] custom-scrollbar">
            {recentActivity.length > 0 ? recentActivity.map((activity: any) => (
              <div key={activity.id} className="flex gap-4">
                <div className={`mt-1 shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-xs font-bold ${activity.bg} ${activity.color}`}>
                  {activity.type}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{activity.action}</p>
                  <p className="text-xs text-gray-400 truncate mt-0.5">{activity.desc}</p>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xs text-gray-400">{activity.time}</p>
                  <p className="text-[10px] text-gray-500 mt-0.5">{activity.date}</p>
                </div>
              </div>
            )) : <div className="text-sm text-gray-400">No recent activity</div>}
          </div>
        </div>
      </div>

      {/* Bottom Section: Tables */}
      <div className="grid grid-cols-1 gap-6">
        {/* Recent Orders */}
        <div className="bg-card rounded-xl border border-white/5">
          <div className="p-5 border-b border-white/5 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Package className="w-5 h-5 text-gray-400" />
              <h2 className="text-lg font-semibold text-white">Recent Orders</h2>
            </div>
            <Link href="/reports" className="text-primary text-sm font-medium hover:underline">View All</Link>
          </div>
          <div className="p-0 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-xs text-gray-400 uppercase bg-background/50 border-b border-white/5">
                <tr>
                  <th className="px-5 py-3 font-medium">Order ID</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Items</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="px-5 py-3 font-medium">Date</th>
                  <th className="px-5 py-3 text-right">Price</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {recentOrders.length > 0 ? recentOrders.map((order: any) => (
                  <tr key={order.id} className="hover:bg-white/[0.02] transition-colors">
                    <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-background flex items-center justify-center">
                        <Package className="w-4 h-4 text-orange-400" />
                      </div>
                      {order.id}
                    </td>
                    <td className="px-5 py-4 text-gray-300">{order.customer}</td>
                    <td className="px-5 py-4 text-gray-300">{order.items}</td>
                    <td className="px-5 py-4"><StatusBadge status={order.status} /></td>
                    <td className="px-5 py-4 text-gray-400">{order.date}</td>
                    <td className="px-5 py-4 text-right text-white font-medium">
                      ${Number(order.price).toFixed(2)}
                    </td>
                  </tr>
                )) : <tr><td colSpan={6} className="px-5 py-4 text-center text-gray-400">No recent orders</td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
