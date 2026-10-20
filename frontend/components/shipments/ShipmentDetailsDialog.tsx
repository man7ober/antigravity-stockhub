"use client";

import { useEffect, useState } from 'react';
import { 
  X, 
  Truck, 
  Calendar, 
  User, 
  Copy, 
  Check, 
  Navigation, 
  CheckCircle, 
  Clock, 
  XCircle, 
  ShoppingCart,
  Phone,
  Package
} from 'lucide-react';

interface ShipmentDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shipment: any;
  onStatusChange?: (shipmentId: string, newStatus: string) => void;
}

export function ShipmentDetailsDialog({ 
  isOpen, 
  onClose, 
  shipment, 
  onStatusChange 
}: ShipmentDetailsDialogProps) {
  const [copiedShipment, setCopiedShipment] = useState(false);
  const [copiedTracking, setCopiedTracking] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !shipment) return null;

  const handleCopyShipmentNumber = () => {
    if (shipment?.shipmentNumber) {
      navigator.clipboard.writeText(shipment.shipmentNumber);
      setCopiedShipment(true);
      setTimeout(() => setCopiedShipment(false), 2000);
    }
  };

  const handleCopyTrackingNumber = () => {
    if (shipment?.trackingNumber) {
      navigator.clipboard.writeText(shipment.trackingNumber);
      setCopiedTracking(true);
      setTimeout(() => setCopiedTracking(false), 2000);
    }
  };

  const statusStyles: Record<string, { badge: string; dot: string }> = {
    'Preparing': {
      badge: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      dot: 'bg-blue-400'
    },
    'In Transit': {
      badge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      dot: 'bg-emerald-400'
    },
    'Delivered': {
      badge: 'bg-gray-500/20 text-gray-400 border border-gray-500/30',
      dot: 'bg-gray-400'
    },
    'Delayed': {
      badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      dot: 'bg-amber-400'
    },
    'Cancelled': {
      badge: 'bg-rose-500/20 text-rose-400 border border-rose-500/30',
      dot: 'bg-rose-400'
    },
  };

  const currentStatusStyle = statusStyles[shipment.status] || {
    badge: 'bg-gray-800 text-gray-300 border border-gray-700',
    dot: 'bg-gray-400'
  };

  const formattedDate = shipment.createdAt 
    ? new Date(shipment.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '-';

  const dispatchDate = shipment.dispatchDate
    ? new Date(shipment.dispatchDate).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Pending Dispatch';

  const deliveredDate = shipment.deliveredAt
    ? new Date(shipment.deliveredAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : (shipment.status === 'Delivered' ? 'Delivered' : 'Pending Delivery');

  const order = shipment.orderId && typeof shipment.orderId === 'object' ? shipment.orderId : null;
  const orderNumber = order?.orderNumber || (typeof shipment.orderId === 'string' ? shipment.orderId : 'N/A');
  const customerName = order?.customerName || 'N/A';
  const customerPhone = order?.phoneNumber || order?.phone || '';
  const orderItems = Array.isArray(order?.items) ? order.items : [];

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-card border border-white/10 rounded-2xl w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col my-8 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-start justify-between bg-background/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <Truck className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-wide">
                  {shipment.shipmentNumber}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyShipmentNumber}
                  title="Copy Shipment Number"
                  className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {copiedShipment ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${currentStatusStyle.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${currentStatusStyle.dot}`}></span>
                  {shipment.status}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
                Created on {formattedDate}
              </p>
            </div>
          </div>
          <button 
            type="button"
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-6 max-h-[calc(85vh-180px)] overflow-y-auto custom-scrollbar">
          {/* Key Information Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-[1.5fr_1fr_1fr] gap-3">
            {/* Card 1: Linked Order & Customer */}
            <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <ShoppingCart className="w-4 h-4 text-blue-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">Order & Customer</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-sm font-semibold text-white truncate">{orderNumber}</span>
                  <span className="text-xs text-gray-400">({customerName})</span>
                </div>
                {customerPhone && (
                  <p className="text-xs text-blue-400 font-mono whitespace-nowrap mt-0.5 flex items-center gap-1.5">
                    <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                    <span>{customerPhone}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Card 2: Carrier & Tracking */}
            <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <Navigation className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">Carrier & Tracking</p>
                <p className="text-sm font-semibold text-white truncate">{shipment.carrier || 'Standard'}</p>
                <div className="flex items-center gap-1 mt-0.5">
                  <span className="text-xs font-mono text-gray-300 truncate">
                    {shipment.trackingNumber || 'No tracking'}
                  </span>
                  {shipment.trackingNumber && (
                    <button
                      type="button"
                      onClick={handleCopyTrackingNumber}
                      title="Copy Tracking Number"
                      className="text-gray-400 hover:text-white p-0.5 transition-colors"
                    >
                      {copiedTracking ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Card 3: Dispatch & Delivery Date */}
            <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <Calendar className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">Fulfillment Dates</p>
                <p className="text-xs text-gray-300 mt-0.5">
                  <span className="text-gray-400">Dispatched: </span>
                  <span className="font-medium text-white">{dispatchDate}</span>
                </p>
                <p className="text-xs text-gray-300 mt-0.5 truncate">
                  <span className="text-gray-400">Delivery: </span>
                  <span className="font-medium text-emerald-400">{deliveredDate}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Shipment Progress Timeline Bar */}
          <div className="bg-background/40 border border-white/5 rounded-xl p-4">
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-4">Fulfillment Journey</h3>
            <div className="relative">
              {/* Background Connecting Line - positioned precisely at top-4 to hit circle center */}
              <div className="absolute left-6 right-6 top-4 -translate-y-1/2 h-0.5 bg-white/10 z-0"></div>
              
              {/* Active Progress Line */}
              <div 
                className={`absolute left-6 top-4 -translate-y-1/2 h-0.5 z-0 transition-all duration-300 ${
                  shipment.status === 'Delivered'
                    ? 'right-6 bg-emerald-500'
                    : ['In Transit', 'Delayed'].includes(shipment.status)
                    ? 'right-1/2 bg-primary'
                    : 'w-0'
                }`}
              ></div>

              <div className="relative z-10 flex items-start justify-between">
                {/* Step 1: Preparing */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-[#0f172a] ${
                    ['Preparing', 'In Transit', 'Delivered'].includes(shipment.status)
                      ? 'border-primary text-primary shadow-[0_0_12px_rgba(30,96,240,0.3)]'
                      : 'border-white/10 text-gray-500'
                  }`}>
                    1
                  </div>
                  <span className="text-xs text-gray-300 mt-1.5 font-medium">Preparing</span>
                </div>

                {/* Step 2: In Transit */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-[#0f172a] ${
                    ['In Transit', 'Delivered'].includes(shipment.status)
                      ? 'border-primary text-primary shadow-[0_0_12px_rgba(30,96,240,0.3)]'
                      : shipment.status === 'Delayed'
                      ? 'border-amber-500 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.3)]'
                      : 'border-white/10 text-gray-500'
                  }`}>
                    2
                  </div>
                  <span className="text-xs text-gray-300 mt-1.5 font-medium">
                    {shipment.status === 'Delayed' ? 'Delayed' : 'In Transit'}
                  </span>
                </div>

                {/* Step 3: Delivered */}
                <div className="flex flex-col items-center">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors bg-[#0f172a] ${
                    shipment.status === 'Delivered'
                      ? 'border-emerald-500 text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                      : shipment.status === 'Cancelled'
                      ? 'border-rose-500 text-rose-400'
                      : 'border-white/10 text-gray-500'
                  }`}>
                    3
                  </div>
                  <span className="text-xs text-gray-300 mt-1.5 font-medium">
                    {shipment.status === 'Cancelled' ? 'Cancelled' : 'Delivered'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Associated Order Items Section */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <span>Shipment Package Contents</span>
                {orderItems.length > 0 && (
                  <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                    {orderItems.length} {orderItems.length === 1 ? 'item' : 'items'}
                  </span>
                )}
              </h3>
              <span className="text-xs text-gray-400 font-mono">
                Order #{orderNumber}
              </span>
            </div>

            <div className="border border-white/10 rounded-xl overflow-hidden bg-background/30">
              <table className="w-full text-left text-sm">
                <thead className="bg-background/80 text-xs font-medium uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Product Name / SKU</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {orderItems.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-6 text-center text-gray-400">
                        <div className="flex flex-col items-center justify-center gap-1">
                          <Package className="w-5 h-5 text-gray-500" />
                          <span>Standard warehouse dispatch package linked to {orderNumber}</span>
                        </div>
                      </td>
                    </tr>
                  ) : (
                    orderItems.map((item: any, idx: number) => {
                      const populated = typeof item.inventoryItemId === 'object' && item.inventoryItemId !== null;
                      const productName = populated ? item.inventoryItemId.name : (item.name || 'Package Item');
                      const sku = populated ? item.inventoryItemId.SKU : '';
                      const category = populated ? item.inventoryItemId.category : '';
                      const unitPrice = Number(item.unitPrice || 0);
                      const quantity = Number(item.quantity || 1);
                      const lineTotal = unitPrice * quantity;

                      return (
                        <tr key={item._id || idx} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-4 py-3 text-gray-500 text-xs font-mono">
                            {idx + 1}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex flex-col">
                              <span className="font-medium text-white">{productName}</span>
                              <div className="flex items-center gap-2 mt-0.5">
                                {sku && (
                                  <span className="text-[11px] font-mono text-gray-400 bg-white/5 px-1.5 py-0.5 rounded border border-white/5">
                                    SKU: {sku}
                                  </span>
                                )}
                                {category && (
                                  <span className="text-[10px] text-gray-400 bg-primary/10 text-primary px-1.5 py-0.5 rounded">
                                    {category}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/5 border border-white/5 text-xs font-medium text-white">
                              {quantity}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right text-gray-300 font-mono text-xs whitespace-nowrap">
                            ${unitPrice.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right font-medium text-white font-mono text-xs whitespace-nowrap">
                            ${lineTotal.toFixed(2)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>

              {order?.totalAmount && (
                <div className="p-4 bg-background/70 border-t border-white/10 flex items-center justify-between text-sm">
                  <span className="text-xs text-gray-400">Total Order Valuation:</span>
                  <span className="text-base font-bold text-emerald-400 font-mono">
                    ${Number(order.totalAmount).toFixed(2)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer - Update status options at the bottom */}
        <div className="p-5 border-t border-white/10 bg-background/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {shipment.status === 'Preparing' && onStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'In Transit');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition-colors flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Mark In Transit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Cancelled');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Shipment
                </button>
              </>
            )}

            {shipment.status === 'In Transit' && onStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Delivered');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Mark Delivered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Delayed');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 transition-colors flex items-center gap-1.5"
                >
                  <Clock className="w-3.5 h-3.5" />
                  Mark Delayed
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Cancelled');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Shipment
                </button>
              </>
            )}

            {shipment.status === 'Delayed' && onStatusChange && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'In Transit');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition-colors flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  Resume Transit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Delivered');
                  }}
                  className="px-3.5 py-2 rounded-lg text-sm font-medium bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 transition-colors flex items-center gap-1.5"
                >
                  <CheckCircle className="w-3.5 h-3.5" />
                  Mark Delivered
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onStatusChange(shipment._id, 'Cancelled');
                  }}
                  className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors flex items-center gap-1.5"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  Cancel Shipment
                </button>
              </>
            )}

            {shipment.status === 'Delivered' && (
              <span className="text-xs text-emerald-400/80 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20 flex items-center gap-1.5">
                <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                Delivered — Completed
              </span>
            )}

            {shipment.status === 'Cancelled' && (
              <span className="text-xs text-rose-400/80 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20 flex items-center gap-1.5">
                <XCircle className="w-3.5 h-3.5 text-rose-400" />
                Cancelled — Shipment Terminated
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 rounded-lg text-sm font-medium bg-primary hover:bg-primary/90 text-white transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
