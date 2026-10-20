"use client";

import { useState, useEffect } from 'react';
import { Truck, Search, Plus, Filter, Navigation, CheckCircle, Clock } from 'lucide-react';
import { ShipmentFormDialog } from '@/components/shipments/ShipmentFormDialog';
import { ShipmentDetailsDialog } from '@/components/shipments/ShipmentDetailsDialog';

export default function ShipmentsPage() {
  const [shipments, setShipments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedShipment, setSelectedShipment] = useState<any>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [confirmConfig, setConfirmConfig] = useState<{isOpen: boolean; id: string; newStatus: string} | null>(null);

  const fetchShipments = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ page: page.toString() });
      if (search) queryParams.append('search', search);
      if (filterStatus) queryParams.append('status', filterStatus);

      const res = await fetch(`http://localhost:5000/api/v1/shipments?${queryParams.toString()}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setShipments(data.shipments);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch shipments:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchShipments();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, filterStatus]);

  const handleSaveShipment = async (data: any) => {
    const res = await fetch(`http://localhost:5000/api/v1/shipments`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Error saving shipment');
    }

    fetchShipments();
  };

  const handleStatusChange = (id: string, newStatus: string) => {
    setConfirmConfig({ isOpen: true, id, newStatus });
  };

  const confirmStatusChange = async () => {
    if (!confirmConfig) return;
    const { id, newStatus } = confirmConfig;
    setConfirmConfig(null);
    try {
      const res = await fetch(`http://localhost:5000/api/v1/shipments/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus }),
      });
      
      if (!res.ok) {
        const err = await res.json();
        console.error(`Error: ${err.message}`);
        return;
      }
      
      if (selectedShipment && selectedShipment._id === id) {
        setSelectedShipment((prev: any) => prev ? { ...prev, status: newStatus } : null);
      }
      fetchShipments();
    } catch (error) {
      console.error('Failed to update status', error);
    }
  };

  const StatusBadge = ({ status }: { status: string }) => {
    const styles: Record<string, string> = {
      'Preparing': 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      'In Transit': 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      'Delivered': 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
      'Delayed': 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      'Cancelled': 'bg-rose-500/20 text-rose-400 border border-rose-500/30',
    };
    return (
      <span className={`px-2.5 py-1 rounded-md text-xs font-medium ${styles[status] || 'bg-gray-800 text-gray-300'}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Shipments</h1>
          <p className="text-gray-400">Manage order fulfillment and track deliveries.</p>
        </div>
        <button 
          onClick={() => setIsDialogOpen(true)}
          className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Create Shipment
        </button>
      </div>

      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search shipments..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-white/10 rounded-lg pl-9 pr-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm transition-all"
            />
          </div>
          <div className="relative cursor-pointer">
            <select
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value); setPage(1); }}
              className="appearance-none flex items-center gap-2 text-sm font-medium text-gray-300 bg-background border border-white/10 px-4 py-2 pr-8 rounded-lg hover:bg-white/5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
            >
              <option className="bg-card text-white cursor-pointer" value="">All Statuses</option>
              <option className="bg-card text-white cursor-pointer" value="Preparing">Preparing</option>
              <option className="bg-card text-white cursor-pointer" value="In Transit">In Transit</option>
              <option className="bg-card text-white cursor-pointer" value="Delivered">Delivered</option>
              <option className="bg-card text-white cursor-pointer" value="Delayed">Delayed</option>
              <option className="bg-card text-white cursor-pointer" value="Cancelled">Cancelled</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-background/50 border-b border-white/5">
              <tr>
                <th className="px-5 py-4 font-medium">Shipment #</th>
                <th className="px-5 py-4 font-medium">Order Ref</th>
                <th className="px-5 py-4 font-medium">Customer</th>
                <th className="px-5 py-4 font-medium">Carrier</th>
                <th className="px-5 py-4 font-medium">Tracking</th>
                <th className="px-5 py-4 font-medium text-center">Status</th>
                <th className="px-5 py-4 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-gray-400">Loading shipments...</td>
                </tr>
              )}
              {!loading && shipments.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-gray-400">No shipments found.</td>
                </tr>
              )}
              {!loading && shipments.map((shipment) => {
                const date = new Date(shipment.createdAt).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
                return (
                  <tr 
                    key={shipment._id} 
                    onClick={() => { setSelectedShipment(shipment); setIsDetailsOpen(true); }}
                    className="hover:bg-white/[0.04] transition-colors group cursor-pointer"
                  >
                    <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                      <div className="w-8 h-8 rounded bg-background border border-white/5 flex items-center justify-center shrink-0">
                        <Truck className="w-4 h-4 text-primary" />
                      </div>
                      <span className="truncate group-hover:text-primary transition-colors">{shipment.shipmentNumber}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-300 font-mono text-xs whitespace-nowrap">
                      {shipment.orderId?.orderNumber || 'N/A'}
                    </td>
                    <td className="px-5 py-4 text-gray-300 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-medium text-white">{shipment.orderId?.customerName || 'N/A'}</span>
                        {(shipment.orderId?.phoneNumber || shipment.orderId?.phone) && (
                          <span className="text-xs text-gray-400 font-mono mt-0.5">{shipment.orderId?.phoneNumber || shipment.orderId?.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-300 whitespace-nowrap">{shipment.carrier}</td>
                    <td className="px-5 py-4 text-gray-300 font-mono text-xs whitespace-nowrap">{shipment.trackingNumber || '-'}</td>
                    <td className="px-5 py-4 text-center">
                      <StatusBadge status={shipment.status} />
                    </td>
                    <td className="px-5 py-4 text-gray-400 text-xs whitespace-nowrap">{date}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between bg-background/30">
          <p className="text-sm text-gray-400">
            Page <span className="font-medium text-white">{page}</span> of <span className="font-medium text-white">{totalPages || 1}</span>
          </p>
          <div className="flex gap-2">
            <button 
              disabled={page === 1}
              onClick={() => setPage(p => p - 1)}
              className="px-3 py-1.5 text-sm font-medium bg-card border border-white/10 rounded hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Previous
            </button>
            <button 
              disabled={page >= totalPages}
              onClick={() => setPage(p => p + 1)}
              className="px-3 py-1.5 text-sm font-medium bg-card border border-white/10 rounded hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      <ShipmentFormDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        onSave={handleSaveShipment}
      />

      <ShipmentDetailsDialog 
        isOpen={isDetailsOpen} 
        onClose={() => { setIsDetailsOpen(false); setSelectedShipment(null); }} 
        shipment={selectedShipment}
        onStatusChange={handleStatusChange}
      />

      {confirmConfig?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Confirm Status Update</h3>
            <p className="text-gray-400 mb-6 text-sm">
              Are you sure you want to mark this shipment as <span className="font-medium text-white">{confirmConfig.newStatus}</span>?
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmConfig(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmStatusChange}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-primary text-white hover:bg-primary/90 transition-colors"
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
