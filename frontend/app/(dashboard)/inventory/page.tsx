"use client";

import { useState, useEffect } from 'react';
import { Package, Search, Plus, Filter, MoreHorizontal, Edit, Trash2 } from 'lucide-react';
import { InventoryFormDialog } from '@/components/inventory/InventoryFormDialog';

export default function InventoryPage() {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fetchItems = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({ page: page.toString() });
      if (search) queryParams.append('search', search);
      if (filterCategory) queryParams.append('category', filterCategory);
      
      const res = await fetch(`http://localhost:5000/api/v1/inventory?${queryParams.toString()}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setItems(data.items);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch inventory:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 300);
    return () => clearTimeout(timer);
  }, [page, search, filterCategory]);

  const handleSave = async (data: any) => {
    const url = editingItem 
      ? `http://localhost:5000/api/v1/inventory/${editingItem._id}`
      : `http://localhost:5000/api/v1/inventory`;
    
    const method = editingItem ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Error saving item');
    }

    fetchItems();
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      const res = await fetch(`http://localhost:5000/api/v1/inventory/${confirmDeleteId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        fetchItems();
      }
    } catch (error) {
      console.error('Failed to delete item', error);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const openNewItemDialog = () => {
    setEditingItem(null);
    setIsDialogOpen(true);
  };

  const openEditDialog = (item: any) => {
    setEditingItem(item);
    setIsDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Inventory</h1>
          <p className="text-base text-gray-400">Manage your warehouse stock, categories, and thresholds.</p>
        </div>
        <button 
          onClick={openNewItemDialog}
          className="bg-primary hover:bg-primary/90 text-white px-4.5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-5 h-5" /> Add Item
        </button>
      </div>

      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name or SKU..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-base transition-all"
            />
          </div>
          <div className="relative cursor-pointer">
            <select
              value={filterCategory}
              onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}
              className="appearance-none flex items-center gap-2 text-base font-medium text-gray-300 bg-background border border-white/10 px-4 py-2.5 pr-9 rounded-lg hover:bg-white/5 transition-colors focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
            >
              <option className="bg-card text-white cursor-pointer" value="">All Categories</option>
              <option className="bg-card text-white cursor-pointer" value="Electronics">Electronics</option>
              <option className="bg-card text-white cursor-pointer" value="Accessories">Accessories</option>
              <option className="bg-card text-white cursor-pointer" value="Components">Components</option>
              <option className="bg-card text-white cursor-pointer" value="Audio">Audio</option>
              <option className="bg-card text-white cursor-pointer" value="Office">Office</option>
              <option className="bg-card text-white cursor-pointer" value="Gaming">Gaming</option>
            </select>
            <Filter className="absolute right-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400 pointer-events-none" />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-base text-left">
            <thead className="text-sm font-semibold text-gray-400 uppercase tracking-wider bg-background/50 border-b border-white/5">
              <tr>
                <th className="px-5 py-4 font-semibold">Product Name</th>
                <th className="px-5 py-4 font-semibold">SKU</th>
                <th className="px-5 py-4 font-semibold">Category</th>
                <th className="px-5 py-4 font-semibold text-right">Available Stock</th>
                <th className="px-5 py-4 font-semibold text-right">Unit Cost</th>
                <th className="px-5 py-4 font-semibold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 relative">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400 text-base">Loading inventory...</td>
                </tr>
              )}
              {!loading && items.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-10 text-center text-gray-400 text-base">No items found.</td>
                </tr>
              )}
              {!loading && items.map((item) => (
                <tr key={item._id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-background border border-white/5 flex items-center justify-center shrink-0">
                      <Package className="w-4.5 h-4.5 text-primary" />
                    </div>
                    <div>
                      <span className="truncate block font-medium text-white text-base">{item.name}</span>
                      {item.supplierId?.name && (
                        <span className="text-sm text-gray-400 font-normal block">Supplier: {item.supplierId.name}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-gray-300 font-mono text-sm whitespace-nowrap">{item.SKU}</td>
                  <td className="px-5 py-4">
                    <span className="px-3 py-1 bg-white/5 rounded-md text-sm font-medium text-gray-300">
                      {item.category}
                    </span>
                  </td>
                  <td className="px-5 py-4 text-right">
                    <div className="flex flex-col items-end">
                      <span className={`font-semibold text-base ${item.quantity <= item.reorderThreshold ? 'text-red-400' : 'text-emerald-400'}`}>
                        {item.quantity - item.reservedQuantity}
                      </span>
                      {item.reservedQuantity > 0 && (
                        <span className="text-xs text-gray-400 font-medium">{item.reservedQuantity} reserved</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-right text-gray-200 font-mono whitespace-nowrap font-medium text-base">
                    ${item.unitCost.toFixed(2)}
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditDialog(item)} className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded">
                        <Edit className="w-4.5 h-4.5" />
                      </button>
                      <button onClick={() => handleDelete(item._id)} className="p-1.5 text-red-400/70 hover:text-red-400 hover:bg-red-400/10 rounded">
                        <Trash2 className="w-4.5 h-4.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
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

      <InventoryFormDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
        onSave={handleSave}
        initialData={editingItem}
      />

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-xl font-semibold text-white mb-2">Confirm Delete</h3>
            <p className="text-gray-400 mb-6 text-base">
              Are you sure you want to delete this item? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg text-base font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4.5 py-2 rounded-lg text-base font-medium bg-red-500/90 text-white hover:bg-red-500 transition-colors"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
