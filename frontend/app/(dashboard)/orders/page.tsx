"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ShoppingCart, Search, Plus, Filter } from 'lucide-react';
import { OrderFormDialog } from '@/components/orders/OrderFormDialog';
import { OrderDetailsDialog } from '@/components/orders/OrderDetailsDialog';

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState<any>(null);
  const [confirmConfig, setConfirmConfig] = useState<{isOpen: boolean; id: string; newStatus: string} | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ page: page.toString() });
      if (search) queryParams.append('search', search);
      if (filterStatus) queryParams.append('status', filterStatus);
      
      const res = await fetch(`http://localhost:5000/api/v1/orders?${queryParams.toString()}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setOrders(data.orders);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch orders:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, filterStatus]);

  const handleSaveOrder = async (data: any) => {
    const isEdit = !!editingOrder;
    const url = isEdit ? `http://localhost:5000/api/v1/orders/${editingOrder._id}` : `http://localhost:5000/api/v1/orders`;
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Error saving order');
    }

    fetchOrders();
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    setConfirmConfig({ isOpen: true, id, newStatus });
  };

  const confirmStatusChange = async () => {
    if (!confirmConfig) return;
    const { id, newStatus } = confirmConfig;
    setConfirmConfig(null);
    try {
      const res = await fetch(`http://localhost:5000/api/v1/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!res.ok) {
        const err = await res.json();
        alert(`Error: ${err.message}`);
        return;
      }
      
      if (selectedOrder && selectedOrder._id === id) {
        setSelectedOrder((prev: any) => prev ? { ...prev, status: newStatus } : null);
      }
      fetchOrders();
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
      Created: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      Processing: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      Shipped: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
      Delayed: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      Delivered: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      Cancelled: 'bg-red-500/20 text-red-400 border border-red-500/30',
    };
    return (
      <span className={`px-3 py-1 rounded-md text-sm font-medium ${styles[status] || 'bg-gray-800 text-gray-300'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Orders</h1>
          <p className="text-base text-gray-400">Manage customer orders and track fulfillment status.</p>
        </div>
        <Link 
          href="/orders/new"
          className="bg-primary hover:bg-primary/90 text-white px-4.5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2 shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" /> Create Order
        </Link>
      </div>

      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by Order ID or Customer..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-base transition-all"
            />
          </div>
          <div className="relative cursor-pointer">
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              className="appearance-none flex items-center gap-2 text-base font-medium text-gray-300 bg-background border border-white/10 px-4 py-2.5 pr-9 rounded-lg hover:bg-white/5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
            >
              <option className="bg-card text-white cursor-pointer" value="">All Statuses</option>
              <option className="bg-card text-white cursor-pointer" value="Created">Created</option>
              <option className="bg-card text-white cursor-pointer" value="Processing">Processing</option>
              <option className="bg-card text-white cursor-pointer" value="Shipped">Shipped</option>
              <option className="bg-card text-white cursor-pointer" value="Delivered">Delivered</option>
              <option className="bg-card text-white cursor-pointer" value="Cancelled">Cancelled</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-base text-left">
            <thead className="text-sm font-semibold text-gray-400 uppercase tracking-wider bg-background/50 border-b border-white/5">
              <tr>
                <th className="px-5 py-4 font-semibold">Order ID</th>
                <th className="px-5 py-4 font-semibold">Customer</th>
                <th className="px-5 py-4 font-semibold">Total Items</th>
                <th className="px-5 py-4 font-semibold text-right">Amount</th>
                <th className="px-5 py-4 font-semibold text-center">Status</th>
                <th className="px-5 py-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400 text-base">Loading orders...</td>
                </tr>
              )}
              {!loading && orders.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400 text-base">No orders found.</td>
                </tr>
              )}
              {!loading && orders.map((order) => {
                const totalItems = order.items.reduce((sum: number, item: any) => sum + item.quantity, 0);
                const date = new Date(order.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                
                return (
                  <tr 
                    key={order._id} 
                    onClick={() => { setSelectedOrder(order); setIsDetailsOpen(true); }}
                    className="hover:bg-white/[0.04] transition-colors group cursor-pointer"
                  >
                    <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-background border border-white/5 flex items-center justify-center shrink-0">
                        <ShoppingCart className="w-4.5 h-4.5 text-primary" />
                      </div>
                      <span className="truncate group-hover:text-primary transition-colors text-base font-medium">{order.orderNumber}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-300 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-medium text-white text-base">{order.customerName}</span>
                        {(order.phoneNumber || order.phone) && (
                          <span className="text-sm text-gray-400 font-mono mt-0.5">{order.phoneNumber || order.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-400">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white/5 border border-white/5 text-sm font-medium text-gray-300">
                        {totalItems} {totalItems === 1 ? 'item' : 'items'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-right text-gray-200 font-medium whitespace-nowrap font-mono text-base">
                      ${order.totalAmount.toFixed(2)}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-sm whitespace-nowrap">{date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between bg-background/30">
          <p className="text-base text-gray-400">
            Page <span className="font-semibold text-white">{page}</span> of <span className="font-semibold text-white">{totalPages || 1}</span>
          </p>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-4 py-2 text-sm sm:text-base font-medium bg-card border border-white/10 rounded-lg hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Previous
            </button>
            <button 
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-4 py-2 text-sm sm:text-base font-medium bg-card border border-white/10 rounded-lg hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <OrderDetailsDialog 
        isOpen={isDetailsOpen} 
        onClose={() => { setIsDetailsOpen(false); setSelectedOrder(null); }} 
        order={selectedOrder}
        onEdit={(order) => {
          setEditingOrder(order);
          setIsDialogOpen(true);
        }}
        onStatusChange={handleStatusChange}
      />

      <OrderFormDialog 
        isOpen={isDialogOpen} 
        onClose={() => { setIsDialogOpen(false); setEditingOrder(null); }} 
        onSave={handleSaveOrder}
        order={editingOrder}
      />

      {confirmConfig?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-2">Confirm Status Update</h3>
            <p className="text-gray-400 mb-6 text-base">
              {confirmConfig.newStatus === 'Cancelled' ? (
                <>
                  Are you sure you want to <span className="font-medium text-rose-400">Cancel</span> this order? Any associated shipment will also be marked as <span className="font-medium text-rose-400">Cancelled</span> and items will be restocked to inventory.
                </>
              ) : (
                <>
                  Are you sure you want to mark this order as <span className="font-medium text-white">{confirmConfig.newStatus}</span>?
                </>
              )}
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmConfig(null)}
                className="px-4 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmStatusChange}
                className="px-4.5 py-2 rounded-lg text-base font-medium bg-primary text-white hover:bg-primary/90 transition-colors"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
