"use client";

import { useState, useEffect } from 'react';
import { X, Package } from 'lucide-react';

interface SupplierProductsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  supplierId: string | null;
  supplierName: string;
}

export function SupplierProductsDialog({ isOpen, onClose, supplierId, supplierName }: SupplierProductsDialogProps) {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (isOpen && supplierId) {
      setLoading(true);
      fetch(`http://localhost:5000/api/v1/suppliers/${supplierId}/products`, { credentials: 'include' })
        .then(res => {
          if (!res.ok) throw new Error('Failed to fetch products');
          return res.json();
        })
        .then(data => setProducts(data))
        .catch(err => setError(err.message))
        .finally(() => setLoading(false));
    } else {
      setProducts([]);
      setError('');
    }
  }, [isOpen, supplierId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-white">Products from {supplierName}</h2>
          <button onClick={onClose} className="p-1 rounded-md text-gray-400 hover:text-white hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-6 overflow-y-auto custom-scrollbar">
          {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">{error}</div>}
          
          {loading ? (
            <div className="py-8 text-center text-gray-400">Loading products...</div>
          ) : products.length === 0 ? (
            <div className="py-8 text-center text-gray-400">No products assigned to this supplier yet.</div>
          ) : (
            <div className="space-y-3">
              {products.map(product => (
                <div key={product._id} className="flex items-center justify-between p-4 bg-background border border-white/5 rounded-xl hover:border-white/10 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded bg-card border border-white/5 flex items-center justify-center shrink-0">
                      <Package className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-white">{product.name}</p>
                      <p className="text-xs text-gray-400">SKU: {product.SKU} • {product.category}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-white">${product.unitCost.toFixed(2)}</p>
                    <p className="text-xs text-gray-400">Stock: {product.quantity}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
