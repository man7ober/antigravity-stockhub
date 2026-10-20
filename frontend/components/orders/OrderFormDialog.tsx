"use client";

import { useState, useEffect } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';

interface OrderFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  order?: any;
}

export function OrderFormDialog({ isOpen, onClose, onSave, order }: OrderFormDialogProps) {
  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [items, setItems] = useState<{ inventoryItemId: string; quantity: number; unitPrice: number; _id?: string }[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen) {
      if (order) {
        setCustomerName(order.customerName || '');
        setCustomerEmail(order.customerEmail || '');
        setPhoneNumber(order.phoneNumber || order.phone || '');
        setItems(
          (order.items || []).map((i: any) => ({
            inventoryItemId: i.inventoryItemId?._id || i.inventoryItemId,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            _id: i._id
          }))
        );
      } else {
        setCustomerName('');
        setCustomerEmail('');
        setPhoneNumber('');
        setItems([]);
      }
      setError('');
      // Fetch available inventory items to populate the dropdown
      fetch('http://localhost:5000/api/v1/inventory?limit=100', { credentials: 'include' })
        .then(res => res.json())
        .then(data => setInventory(data.items || []))
        .catch(() => setError('Failed to load inventory for selection'));
    }
  }, [isOpen, order]);

  if (!isOpen) return null;

  const handleAddItem = () => {
    setItems([...items, { inventoryItemId: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems(items.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: string, value: any) => {
    const newItems = [...items];
    const item = newItems[index] as any;
    item[field] = value;
    
    // Auto-fill price when product is selected
    if (field === 'inventoryItemId') {
      const selected = inventory.find(i => i._id === value);
      if (selected) {
        item.unitPrice = selected.unitCost;
      }
    }
    
    setItems(newItems);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) {
      setError('Please add at least one item');
      return;
    }
    if (items.some(i => !i.inventoryItemId)) {
      setError('Please select a product for all items');
      return;
    }

    setLoading(true);
    setError('');
    try {
      await onSave({ customerName, customerEmail, phoneNumber, phone: phoneNumber, items });
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to create order');
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{order ? 'Edit Order' : 'Create New Order'}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1">
          {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">{error}</div>}
          
          <form id="order-form" onSubmit={handleSubmit} className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Customer Name *</label>
                <input required value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Customer Email</label>
                <input 
                  type="email"
                  placeholder="customer@example.com"
                  value={customerEmail} 
                  onChange={(e) => setCustomerEmail(e.target.value)} 
                  className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" 
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Phone Number</label>
                <input 
                  type="tel"
                  placeholder="e.g. +1 (555) 019-2834"
                  value={phoneNumber} 
                  onChange={(e) => setPhoneNumber(e.target.value)} 
                  className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" 
                />
              </div>
            </div>

            <div className="border border-white/5 rounded-xl p-4 bg-background/50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white">Order Items</h3>
                <button type="button" onClick={handleAddItem} className="text-sm flex items-center gap-1 text-primary hover:text-primary/80 transition-colors">
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>

              {items.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No items added yet.</p>
              ) : (
                <div className="space-y-3">
                  {items.map((item, index) => (
                    <div key={index} className="flex items-end gap-3">
                      <div className="flex-1">
                        <label className="block text-xs text-gray-400 mb-1">Product</label>
                        <select 
                          required
                          value={item.inventoryItemId} 
                          onChange={(e) => handleItemChange(index, 'inventoryItemId', e.target.value)}
                          className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50"
                        >
                          <option value="">Select product...</option>
                          {inventory.map(inv => {
                            const available = inv.quantity - inv.reservedQuantity;
                            return (
                              <option key={inv._id} value={inv._id} disabled={available <= 0}>
                                {inv.name} (Available: {available})
                              </option>
                            );
                          })}
                        </select>
                      </div>
                      <div className="w-24">
                        <label className="block text-xs text-gray-400 mb-1">Qty</label>
                        <input type="number" min="1" required value={item.quantity} onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <div className="w-28">
                        <label className="block text-xs text-gray-400 mb-1">Price ($)</label>
                        <input type="number" min="0" step="0.01" required value={item.unitPrice} onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
                      </div>
                      <button type="button" onClick={() => handleRemoveItem(index)} className="p-2 mb-[1px] rounded-lg text-red-400 hover:bg-red-400/10 transition-colors">
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  <div className="text-right text-sm text-white font-medium pt-2 border-t border-white/10">
                    Total: ${totalAmount.toFixed(2)}
                  </div>
                </div>
              )}
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-white/10 bg-background flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="order-form" disabled={loading} className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? (order ? 'Updating...' : 'Creating...') : (order ? 'Update Order' : 'Create Order')}
          </button>
        </div>
      </div>
    </div>
  );
}
