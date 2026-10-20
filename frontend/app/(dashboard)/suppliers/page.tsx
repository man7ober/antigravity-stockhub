"use client";

import { useState, useEffect } from 'react';
import { Users, Search, Plus, Mail, Phone, Edit, Trash2, Package } from 'lucide-react';
import { SupplierFormDialog } from '@/components/suppliers/SupplierFormDialog';
import { SupplierProductsDialog } from '@/components/suppliers/SupplierProductsDialog';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<any>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  
  const [isProductsOpen, setIsProductsOpen] = useState(false);
  const [selectedSupplierId, setSelectedSupplierId] = useState<string | null>(null);
  const [selectedSupplierName, setSelectedSupplierName] = useState('');

  const fetchSuppliers = async () => {
    setLoading(true);
    try {
      const res = await fetch(`http://localhost:5000/api/v1/suppliers?page=${page}&search=${search}`, {
        credentials: 'include'
      });
      if (res.ok) {
        const data = await res.json();
        setSuppliers(data.suppliers);
        setTotalPages(data.totalPages);
      }
    } catch (error) {
      console.error('Failed to fetch suppliers:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSuppliers();
  }, [page, search]);

  const handleSave = async (data: any) => {
    const url = editingSupplier 
      ? `http://localhost:5000/api/v1/suppliers/${editingSupplier._id}`
      : `http://localhost:5000/api/v1/suppliers`;
    
    const method = editingSupplier ? 'PUT' : 'POST';

    const res = await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const errorData = await res.json();
      throw new Error(errorData.message || 'Error saving supplier');
    }

    fetchSuppliers();
  };

  const handleDelete = (id: string) => {
    setConfirmDeleteId(id);
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      const res = await fetch(`http://localhost:5000/api/v1/suppliers/${confirmDeleteId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      if (res.ok) {
        fetchSuppliers();
      }
    } catch (error) {
      console.error('Failed to delete supplier', error);
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const openNewSupplierDialog = () => {
    setEditingSupplier(null);
    setIsFormOpen(true);
  };

  const openEditDialog = (supplier: any) => {
    setEditingSupplier(supplier);
    setIsFormOpen(true);
  };

  const openProductsDialog = (id: string, name: string) => {
    setSelectedSupplierId(id);
    setSelectedSupplierName(name);
    setIsProductsOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white mb-2">Suppliers</h1>
          <p className="text-gray-400">Manage vendor details and view supplied inventory.</p>
        </div>
        <button 
          onClick={openNewSupplierDialog}
          className="bg-primary hover:bg-primary/90 text-white px-4 py-2 rounded-lg text-sm font-medium transition-colors flex items-center gap-2"
        >
          <Plus className="w-4 h-4" /> Add Supplier
        </button>
      </div>

      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        <div className="p-5 border-b border-white/5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-96">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input 
              type="text" 
              placeholder="Search by name or contact..." 
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              className="w-full bg-background border border-white/10 rounded-lg pl-9 pr-4 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm transition-all"
            />
          </div>
        </div>

        <div className="overflow-x-auto min-h-[400px]">
          <table className="w-full text-sm text-left">
            <thead className="text-xs text-gray-400 uppercase bg-background/50 border-b border-white/5">
              <tr>
                <th className="px-5 py-4 font-medium">Company Name</th>
                <th className="px-5 py-4 font-medium">Contact Person</th>
                <th className="px-5 py-4 font-medium">Contact Details</th>
                <th className="px-5 py-4 text-center">Products</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 relative">
              {loading && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-400">Loading suppliers...</td>
                </tr>
              )}
              {!loading && suppliers.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-gray-400">No suppliers found.</td>
                </tr>
              )}
              {!loading && suppliers.map((supplier) => (
                <tr key={supplier._id} className="hover:bg-white/[0.02] transition-colors group">
                  <td className="px-5 py-4 font-medium text-white flex items-center gap-3">
                    <div className="w-8 h-8 rounded bg-background border border-white/5 flex items-center justify-center shrink-0">
                      <Users className="w-4 h-4 text-primary" />
                    </div>
                    <span className="truncate">{supplier.name}</span>
                  </td>
                  <td className="px-5 py-4 text-gray-300">{supplier.contactPerson || '-'}</td>
                  <td className="px-5 py-4">
                    <div className="flex flex-col gap-1">
                      {supplier.email && (
                        <div className="flex items-center gap-2 text-gray-400 text-xs">
                          <Mail className="w-3 h-3" /> {supplier.email}
                        </div>
                      )}
                      {supplier.phone && (
                        <div className="flex items-center gap-2 text-gray-400 text-xs">
                          <Phone className="w-3 h-3" /> {supplier.phone}
                        </div>
                      )}
                      {!supplier.email && !supplier.phone && <span className="text-gray-500">-</span>}
                    </div>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <button 
                      onClick={() => openProductsDialog(supplier._id, supplier.name)}
                      className="px-3 py-1.5 bg-background border border-white/10 rounded-lg text-xs font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center gap-2 mx-auto"
                    >
                      <Package className="w-3.5 h-3.5" /> View
                    </button>
                  </td>
                  <td className="px-5 py-4 text-center">
                    <div className="flex items-center justify-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditDialog(supplier)} className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded">
                        <Edit className="w-4 h-4" />
                      </button>
                      <button onClick={() => handleDelete(supplier._id)} className="p-1.5 text-red-400/70 hover:text-red-400 hover:bg-red-400/10 rounded">
                        <Trash2 className="w-4 h-4" />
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

      <SupplierFormDialog 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSave={handleSave}
        initialData={editingSupplier}
      />

      <SupplierProductsDialog
        isOpen={isProductsOpen}
        onClose={() => setIsProductsOpen(false)}
        supplierId={selectedSupplierId}
        supplierName={selectedSupplierName}
      />

      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6">
            <h3 className="text-lg font-semibold text-white mb-2">Confirm Delete</h3>
            <p className="text-gray-400 mb-6 text-sm">
              Are you sure you want to delete this supplier? This action cannot be undone.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500/90 text-white hover:bg-red-500 transition-colors"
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
