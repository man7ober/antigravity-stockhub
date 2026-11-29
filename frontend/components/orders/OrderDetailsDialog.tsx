"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { 
  X, 
  ShoppingCart, 
  Calendar, 
  User, 
  Package, 
  DollarSign, 
  Copy, 
  Check, 
  Phone, 
  Mail,
  Pencil, 
  PackageOpen, 
  XCircle,
  Clock,
  Truck,
  MapPin
} from 'lucide-react';

interface OrderDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  order: any;
  onEdit?: (order: any) => void;
  onStatusChange?: (orderId: string, newStatus: string) => void;
}

export function OrderDetailsDialog({ 
  isOpen, 
  onClose, 
  order, 
  onEdit, 
  onStatusChange 
}: OrderDetailsDialogProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !order) return null;

  const handleCopyOrderId = () => {
    if (order?.orderNumber) {
      navigator.clipboard.writeText(order.orderNumber);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const statusStyles: Record<string, { badge: string; dot: string }> = {
    Created: {
      badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      dot: 'bg-amber-400'
    },
    Processing: {
      badge: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      dot: 'bg-blue-400'
    },
    Shipped: {
      badge: 'bg-indigo-500/20 text-indigo-400 border border-indigo-500/30',
      dot: 'bg-indigo-400'
    },
    Delayed: {
      badge: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      dot: 'bg-amber-400'
    },
    Delivered: {
      badge: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
      dot: 'bg-emerald-400'
    },
    Cancelled: {
      badge: 'bg-red-500/20 text-red-400 border border-red-500/30',
      dot: 'bg-red-400'
    },
  };

  const currentStatusStyle = statusStyles[order.status] || {
    badge: 'bg-gray-800 text-gray-300 border border-gray-700',
    dot: 'bg-gray-400'
  };

  const formattedDate = order.createdAt 
    ? new Date(order.createdAt).toLocaleDateString('en-US', {
        weekday: 'short',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      })
    : '-';

  const items = Array.isArray(order.items) ? order.items : [];
  const totalUnits = items.reduce((sum: number, item: any) => sum + (Number(item.quantity) || 0), 0);
  const totalAmount = Number(order.totalAmount || 0);

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div 
        className="bg-card border border-white/10 rounded-2xl w-full max-w-2xl lg:max-w-3xl shadow-2xl overflow-hidden flex flex-col my-8 transition-all"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-start justify-between bg-background/50">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center shrink-0">
              <ShoppingCart className="w-6 h-6 text-primary" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white tracking-wide">
                  {order.orderNumber}
                </h2>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  title="Copy Order ID"
                  className="p-1 rounded text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold ${currentStatusStyle.badge}`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${currentStatusStyle.dot}`}></span>
                  {order.status}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-1 flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-gray-500" />
                Placed on {formattedDate}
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
          {/* Customer & Delivery Address Card */}
          <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 space-y-3">
            <div className="flex items-center gap-3.5">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <User className="w-4 h-4 text-blue-400" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400 mb-1">Customer</p>
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-sm">
                  <span className="font-semibold text-white" title={order.customerName}>
                    {order.customerName || 'N/A'}
                  </span>
                  {order.customerEmail && (
                    <span className="text-xs sm:text-sm text-blue-400 flex items-center gap-1.5" title={order.customerEmail}>
                      <Mail className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{order.customerEmail}</span>
                    </span>
                  )}
                  {(order.phoneNumber || order.phone) && (
                    <span className="text-xs sm:text-sm text-blue-400 font-mono flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span>{order.phoneNumber || order.phone}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {(order.customerAddress || order.address || order.city || order.state || order.pincode || order.pinCode) && (
              <div className="pt-2.5 border-t border-white/5 flex items-start gap-2.5 text-xs sm:text-sm text-gray-300">
                <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <span className="font-medium text-gray-400 mr-1.5">Delivery Address:</span>
                  <span className="text-white">{order.customerAddress || order.address || ''}</span>
                  {(order.city || order.state || order.pincode || order.pinCode) && (
                    <span className="text-gray-400">
                      {order.customerAddress || order.address ? ' • ' : ''}
                      {[order.city, order.state].filter(Boolean).join(', ')}
                      {(order.pincode || order.pinCode) ? ` - ${order.pincode || order.pinCode}` : ''}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 2x1 Grid for Total Units & Total Amount */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <Package className="w-4 h-4 text-amber-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">Total Units</p>
                <p className="text-sm font-semibold text-white truncate">
                  {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} ({items.length} {items.length === 1 ? 'item' : 'items'})
                </p>
              </div>
            </div>

            <div className="bg-background/60 border border-white/5 rounded-xl p-3.5 flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-white/5 flex items-center justify-center shrink-0 text-gray-400">
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-medium uppercase tracking-wider text-gray-400">Total Amount</p>
                <p className="text-sm font-bold text-emerald-400 truncate">
                  ${totalAmount.toFixed(2)}
                </p>
              </div>
            </div>
          </div>


          {/* Order Items Table */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
                <span>Ordered Items</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-white/10 text-gray-300">
                  {items.length}
                </span>
              </h3>
              <span className="text-xs text-gray-400">
                {totalUnits} total quantity
              </span>
            </div>

            <div className="border border-white/10 rounded-xl overflow-hidden bg-background/30">
              <table className="w-full text-left text-sm">
                <thead className="bg-background/80 text-xs font-medium uppercase text-gray-400 border-b border-white/10">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Product Name / SKU</th>
                    <th className="px-4 py-3 text-right">Unit Price</th>
                    <th className="px-4 py-3 text-center">Quantity</th>
                    <th className="px-4 py-3 text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {items.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                        No items found in this order.
                      </td>
                    </tr>
                  ) : (
                    items.map((item: any, idx: number) => {
                      const populated = typeof item.inventoryItemId === 'object' && item.inventoryItemId !== null;
                      const productName = populated ? item.inventoryItemId.name : (item.inventoryItemId || 'Item');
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
                          <td className="px-4 py-3 text-right text-gray-300 font-mono text-xs whitespace-nowrap">
                            ${unitPrice.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-center whitespace-nowrap">
                            <span className="inline-block px-2.5 py-0.5 rounded-md bg-white/5 border border-white/5 text-xs font-medium text-white">
                              {quantity}
                            </span>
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

              {/* Order Items Footer Total */}
              {items.length > 0 && (
                <div className="p-4 bg-background/70 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm">
                  <span className="text-xs text-gray-400">
                    Showing all {items.length} order line {items.length === 1 ? 'item' : 'items'}
                  </span>
                  <div className="flex items-center gap-4">
                    <span className="text-gray-400 text-xs uppercase tracking-wider">Total Payable:</span>
                    <span className="text-lg font-bold text-white font-mono">
                      ${totalAmount.toFixed(2)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Modal Actions Footer */}
        <div className="p-5 border-t border-white/10 bg-background/50 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {order.status === 'Created' && onEdit && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEdit(order);
                }}
                className="px-3.5 py-2 rounded-lg text-sm font-medium bg-white/5 hover:bg-white/10 text-white border border-white/10 transition-colors flex items-center gap-2"
              >
                <Pencil className="w-3.5 h-3.5 text-gray-400" />
                Edit Order
              </button>
            )}

            {order.status === 'Created' && onStatusChange && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStatusChange(order._id, 'Processing');
                }}
                className="px-3.5 py-2 rounded-lg text-sm font-medium bg-blue-500/10 hover:bg-blue-500/20 text-blue-400 border border-blue-500/30 transition-colors flex items-center gap-1.5"
              >
                <PackageOpen className="w-3.5 h-3.5" />
                Mark Processing
              </button>
            )}



            {(order.status === 'Shipped' || order.status === 'Delayed') && (
              <Link
                href={`/shipments?orderId=${order._id}`}
                onClick={onClose}
                className="px-3.5 py-2 rounded-lg text-sm font-medium bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 transition-colors flex items-center gap-1.5"
              >
                <Truck className="w-3.5 h-3.5" />
                Manage in Shipments
              </Link>
            )}

            {(order.status === 'Created' || order.status === 'Processing' || order.status === 'Shipped' || order.status === 'Delayed') && onStatusChange && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onStatusChange(order._id, 'Cancelled');
                }}
                className="px-3 py-2 rounded-lg text-sm font-medium text-red-400 hover:bg-red-500/10 border border-red-500/20 transition-colors flex items-center gap-1.5"
              >
                <XCircle className="w-3.5 h-3.5" />
                Cancel Order
              </button>
            )}

            {order.status === 'Delivered' && (
              <span className="text-xs text-emerald-400/80 bg-emerald-500/10 px-3 py-1.5 rounded-lg border border-emerald-500/20">
                Delivered — Completed
              </span>
            )}

            {order.status === 'Cancelled' && (
              <span className="text-xs text-rose-400/80 bg-rose-500/10 px-3 py-1.5 rounded-lg border border-rose-500/20">
                Cancelled — Order & Shipment Cancelled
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
