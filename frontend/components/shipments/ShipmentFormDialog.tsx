"use client";

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface ShipmentFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
}

export function ShipmentFormDialog({ isOpen, onClose, onSave }: ShipmentFormDialogProps) {
  const [orderId, setOrderId] = useState('');
  const [carrier, setCarrier] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      setOrderId('');
      setCarrier('');
      setTrackingNumber('');
      setError('');
      // Fetch only Processing orders as they are ready to ship
      fetch('http://localhost:5000/api/v1/orders?status=Processing&limit=100', { credentials: 'include' })
        .then(res => res.json())
        .then(data => setOrders(data.orders || []))
        .catch(() => setError('Failed to load orders for selection'));

      // Fetch auto-generated next tracking number
      fetch('http://localhost:5000/api/v1/shipments/next-tracking-number', { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (data?.trackingNumber) {
            setTrackingNumber(data.trackingNumber);
          }
        })
        .catch(err => console.error('Failed to get next tracking number', err));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderId) {
      setError('Please select an order');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSave({ orderId, carrier, trackingNumber });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create shipment');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Create Shipment</h2>
          <button onClick={onClose} className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
          {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">{error}</div>}
          
          <form id="shipment-form" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Select Order (Processing only)</label>
              <select 
                required
                value={orderId} 
                onChange={(e) => setOrderId(e.target.value)}
                className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
              >
                <option value="">Select order...</option>
                {orders.map(order => (
                  <option key={order._id} value={order._id}>
                    {order.orderNumber} - {order.customerName}
                  </option>
                ))}
              </select>
              {orders.length === 0 && (
                <p className="text-xs text-amber-500 mt-1">No orders currently in Processing state.</p>
              )}
            </div>
            
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1">Carrier</label>
              <input 
                required 
                value={carrier} 
                onChange={(e) => setCarrier(e.target.value)} 
                placeholder="e.g. FedEx, DHL, Local"
                className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" 
              />
            </div>
            
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium text-gray-400">Tracking Number</label>
                <span className="text-[11px] text-primary bg-primary/10 border border-primary/20 px-2 py-0.5 rounded font-medium">
                  Auto-assigned
                </span>
              </div>
              <input 
                value={trackingNumber} 
                onChange={(e) => setTrackingNumber(e.target.value)} 
                placeholder="Auto-generated if blank (e.g. TRK1000032)"
                className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white font-mono text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 placeholder:text-gray-600" 
              />
              <p className="text-xs text-gray-500 mt-1">Automatically assigned. You can customize or change it if desired.</p>
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-white/10 bg-background flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="shipment-form" disabled={loading || orders.length === 0} className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? 'Creating...' : 'Create Shipment'}
          </button>
        </div>
      </div>
    </div>
  );
}
