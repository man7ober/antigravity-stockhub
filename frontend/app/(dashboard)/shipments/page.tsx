"use client";

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { Truck, Search, Plus, Filter, Navigation, CheckCircle, Clock } from 'lucide-react';
import { ShipmentFormDialog } from '@/components/shipments/ShipmentFormDialog';
import { ShipmentDetailsDialog } from '@/components/shipments/ShipmentDetailsDialog';

function ShipmentsContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get('orderId');
  const shipmentId = searchParams.get('id') || searchParams.get('shipmentId');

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

  // Handle opening specific shipment when navigated with ?orderId= or ?id=
  useEffect(() => {
    if (orderId) {
      const loadShipmentByOrder = async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/v1/shipments/by-order/${orderId}`, {
            credentials: 'include'
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data._id) {
              setSelectedShipment(data);
              setIsDetailsOpen(true);
            }
          }
        } catch (err) {
          console.error('Failed to load shipment for order:', err);
        }
      };
      loadShipmentByOrder();
    } else if (shipmentId) {
      const loadShipmentById = async () => {
        try {
          const res = await fetch(`http://localhost:5000/api/v1/shipments/${shipmentId}`, {
            credentials: 'include'
          });
          if (res.ok) {
            const data = await res.json();
            if (data && data._id) {
              setSelectedShipment(data);
              setIsDetailsOpen(true);
            }
          }
        } catch (err) {
          console.error('Failed to load shipment by id:', err);
        }
      };
      loadShipmentById();
    }
  }, [orderId, shipmentId]);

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
    const displayStatus = (status === 'Delayed' || status === 'delayed' || status === 'in-delayed') ? 'In Transit' : status;
    const styles: Record<string, string> = {
      'Preparing': 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      'In Transit': 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      'Delivered': 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
      'Cancelled': 'bg-rose-500/20 text-rose-400 border border-rose-500/30',
    };
    return (
      <span className={`px-3 py-1 rounded-md text-sm font-medium ${styles[displayStatus] || 'bg-gray-800 text-gray-300'}`}>
        {displayStatus}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Shipments</h1>
          <p className="text-base text-gray-400">Manage order fulfillment and track deliveries.</p>
        </div>
        <button 
          onClick={() => setIsDialogOpen(true)}
          className="bg-primary hover:bg-primary/90 text-white px-4.5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> Create Shipment
        </button>
      </div>

      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search shipments..." 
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
              <option className="bg-card text-white cursor-pointer" value="Preparing">Preparing</option>
              <option className="bg-card text-white cursor-pointer" value="In Transit">In Transit</option>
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
                <th className="px-5 py-4 font-semibold">Shipment #</th>
                <th className="px-5 py-4 font-semibold">Order #</th>
                <th className="px-5 py-4 font-semibold">Customer</th>
                <th className="px-5 py-4 font-semibold">Carrier</th>
                <th className="px-5 py-4 font-semibold">Tracking #</th>
                <th className="px-5 py-4 font-semibold text-center">Status</th>
                <th className="px-5 py-4 font-semibold">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400 text-base">Loading shipments...</td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-10 text-gray-400 text-base">No shipments found.</td>
                </tr>
              ) : shipments.map((shipment) => {
                const date = shipment.createdAt ? new Date(shipment.createdAt).toLocaleDateString() : '-';
                return (
                  <tr 
                    key={shipment._id} 
                    onClick={() => { setSelectedShipment(shipment); setIsDetailsOpen(true); }}
                    className="hover:bg-white/[0.02] transition-colors cursor-pointer group"
                  >
                    <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                      <div className="w-9 h-9 rounded-lg bg-white/5 text-gray-400 flex items-center justify-center shrink-0 group-hover:bg-primary/20 group-hover:text-primary transition-colors">
                        <Truck className="w-4.5 h-4.5 text-primary" />
                      </div>
                      <span className="truncate group-hover:text-primary transition-colors font-medium text-base">{shipment.shipmentNumber}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-300 font-mono text-sm whitespace-nowrap">
                      {shipment.orderId?.orderNumber || 'N/A'}
                    </td>
                    <td className="px-5 py-4 text-gray-300 whitespace-nowrap">
                      <div className="flex flex-col">
                        <span className="font-medium text-white text-base">{shipment.orderId?.customerName || 'N/A'}</span>
                        {(shipment.orderId?.phoneNumber || shipment.orderId?.phone) && (
                          <span className="text-sm text-gray-400 font-mono mt-0.5">{shipment.orderId?.phoneNumber || shipment.orderId?.phone}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-gray-300 whitespace-nowrap text-base">{shipment.carrier}</td>
                    <td className="px-5 py-4 text-gray-300 font-mono text-sm whitespace-nowrap">{shipment.trackingNumber || '-'}</td>
                    <td className="px-5 py-4 text-center">
                      <StatusBadge status={shipment.status} />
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

      <ShipmentFormDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        onSave={handleSaveShipment}
      />

      <ShipmentDetailsDialog 
        isOpen={isDetailsOpen} 
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedShipment(null);
          if (orderId || shipmentId) {
            window.history.replaceState({}, '', '/shipments');
          }
        }} 
        shipment={selectedShipment}
        onStatusChange={handleStatusChange}
      />

      {confirmConfig?.isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-2">Confirm Status Update</h3>
            <p className="text-gray-400 mb-6 text-base">
              Are you sure you want to mark this shipment as <span className="font-medium text-white">{confirmConfig.newStatus}</span>?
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

export default function ShipmentsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-gray-400">Loading shipments...</div>}>
      <ShipmentsContent />
    </Suspense>
  );
}
