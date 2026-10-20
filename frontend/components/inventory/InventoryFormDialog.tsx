"use client";

import { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface InventoryFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => Promise<void>;
  initialData?: any;
}

export function InventoryFormDialog({ isOpen, onClose, onSave, initialData }: InventoryFormDialogProps) {
  const [formData, setFormData] = useState({
    name: '',
    SKU: '',
    category: '',
    description: '',
    quantity: 0,
    reorderThreshold: 10,
    unitCost: 0,
    supplierId: '',
  });
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    // Fetch suppliers for the dropdown
    fetch('http://localhost:5000/api/v1/suppliers?limit=100', { credentials: 'include' })
      .then(res => res.json())
      .then(data => setSuppliers(data.suppliers || []))
      .catch(err => console.error('Failed to load suppliers', err));
  }, []);

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name || '',
        SKU: initialData.SKU || '',
        category: initialData.category || '',
        description: initialData.description || '',
        quantity: initialData.quantity || 0,
        reorderThreshold: initialData.reorderThreshold || 10,
        unitCost: initialData.unitCost || 0,
        supplierId: (typeof initialData.supplierId === 'object' && initialData.supplierId !== null)
          ? (initialData.supplierId._id || '')
          : (initialData.supplierId || ''),
      });
    } else {
      setFormData({
        name: '', SKU: '', category: '', description: '', quantity: 0, reorderThreshold: 10, unitCost: 0, supplierId: ''
      });
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    
    // Clean data
    const submitData: any = { ...formData };
    submitData.supplierId = submitData.supplierId ? submitData.supplierId : null;

    // Convert numeric fields
    submitData.quantity = Number(submitData.quantity) || 0;
    submitData.reorderThreshold = Number(submitData.reorderThreshold) || 0;
    submitData.unitCost = Number(submitData.unitCost) || 0;

    try {
      await onSave(submitData);
      onClose();
    } catch (err: any) {
      setError(err.message || 'Failed to save item');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">{initialData ? 'Edit Item' : 'Add New Item'}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">{error}</div>}
          
          <form id="inventory-form" onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-400 mb-1">Item Name</label>
                <input required name="name" value={formData.name} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">SKU</label>
                <input required name="SKU" value={formData.SKU} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Category</label>
                <input required name="category" value={formData.category} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-400 mb-1">Supplier (Optional)</label>
                <select name="supplierId" value={formData.supplierId} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50">
                  <option value="">No Supplier Assigned</option>
                  {suppliers.map(sup => (
                    <option key={sup._id} value={sup._id}>{sup.name}</option>
                  ))}
                </select>
              </div>
              <div className="col-span-2">
                <label className="block text-sm font-medium text-gray-400 mb-1">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 h-20 resize-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Quantity</label>
                <input type="number" min="0" required name="quantity" value={formData.quantity} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Reorder Threshold</label>
                <input type="number" min="0" required name="reorderThreshold" value={formData.reorderThreshold} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-1">Unit Cost ($)</label>
                <input type="number" min="0" step="0.01" required name="unitCost" value={formData.unitCost} onChange={handleChange} className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50" />
              </div>
            </div>
          </form>
        </div>
        
        <div className="px-6 py-4 border-t border-white/10 bg-background flex justify-end gap-3 mt-auto">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors">
            Cancel
          </button>
          <button type="submit" form="inventory-form" disabled={loading} className="px-4 py-2 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50">
            {loading ? 'Saving...' : 'Save Item'}
          </button>
        </div>
      </div>
    </div>
  );
}
