"use client";

import { useState, useEffect, useCallback } from 'react';
import {
  Bike,
  Truck,
  Plane,
  Car,
  Search,
  Plus,
  Mail,
  Phone,
  Edit,
  Trash2,
  Info,
  Clock,
  ChevronDown
} from 'lucide-react';
import {
  DeliveryPartnerFormDialog,
  DeliveryPartnerData
} from '@/components/delivery-partners/DeliveryPartnerFormDialog';
import { DeliveryPartnerDetailsDialog } from '@/components/delivery-partners/DeliveryPartnerDetailsDialog';

const initialMockPartners: DeliveryPartnerData[] = [
  {
    _id: 'mock-1',
    name: 'FedEx Express',
    code: 'FDX',
    contactPerson: 'David Miller',
    email: 'support@fedex.com',
    phone: '+1 800-463-3339',
    vehicleType: 'Van',
    status: 'Active',
    rating: 4.9,
    estimatedSpeed: '1-2 Days',
    coverageArea: 'National & Global',
  },
  {
    _id: 'mock-2',
    name: 'DHL Express',
    code: 'DHL',
    contactPerson: 'Elena Rostova',
    email: 'dispatch@dhl.com',
    phone: '+1 800-225-5345',
    vehicleType: 'Flight',
    status: 'Active',
    rating: 4.8,
    estimatedSpeed: '1-3 Days',
    coverageArea: 'International & Air',
  },
  {
    _id: 'mock-3',
    name: 'UPS Logistics',
    code: 'UPS',
    contactPerson: 'Marcus Vance',
    email: 'logistics@ups.com',
    phone: '+1 800-742-5877',
    vehicleType: 'Truck',
    status: 'Active',
    rating: 4.7,
    estimatedSpeed: '2-4 Days',
    coverageArea: 'Interstate Ground',
  },
  {
    _id: 'mock-4',
    name: 'Shadowfax Hyperlocal',
    code: 'SFX',
    contactPerson: 'Aarav Sharma',
    email: 'partners@shadowfax.in',
    phone: '+91 80-6817-2500',
    vehicleType: 'Bike',
    status: 'Active',
    rating: 4.9,
    estimatedSpeed: 'Same Day (<4 hrs)',
    coverageArea: 'Metro Hyperlocal',
  },
  {
    _id: 'mock-5',
    name: 'Blue Dart Express',
    code: 'BLUEDART',
    contactPerson: 'Priya Nair',
    email: 'customersupport@bluedart.com',
    phone: '+91 1860-233-1234',
    vehicleType: 'Hybrid',
    status: 'Active',
    rating: 4.6,
    estimatedSpeed: '1-2 Days',
    coverageArea: 'Domestic Express',
  }
];

export default function DeliveryPartnersPage() {
  const [partners, setPartners] = useState<DeliveryPartnerData[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [vehicleFilter, setVehicleFilter] = useState('All');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Dialog states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingPartner, setEditingPartner] = useState<DeliveryPartnerData | null>(null);
  const [selectedPartnerDetails, setSelectedPartnerDetails] = useState<DeliveryPartnerData | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const fallbackFilter = useCallback(() => {
    let filtered = [...initialMockPartners];
    if (search) {
      const q = search.toLowerCase();
      filtered = filtered.filter(
        p =>
          p.name.toLowerCase().includes(q) ||
          p.code.toLowerCase().includes(q) ||
          (p.contactPerson && p.contactPerson.toLowerCase().includes(q))
      );
    }
    if (statusFilter !== 'All') {
      filtered = filtered.filter(p => p.status === statusFilter);
    }
    if (vehicleFilter !== 'All') {
      filtered = filtered.filter(p => p.vehicleType === vehicleFilter);
    }
    setPartners(filtered);
    setTotalPages(1);
  }, [search, statusFilter, vehicleFilter]);

  const fetchPartners = useCallback(async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        page: page.toString(),
        limit: '10'
      });
      if (search) queryParams.append('search', search);
      if (statusFilter !== 'All') queryParams.append('status', statusFilter);
      if (vehicleFilter !== 'All') queryParams.append('vehicleType', vehicleFilter);

      const res = await fetch(`http://localhost:5000/api/v1/delivery-partners?${queryParams.toString()}`, {
        credentials: 'include'
      });

      if (res.ok) {
        const data = await res.json();
        setPartners(data.partners || []);
        setTotalPages(data.totalPages || 1);
      } else {
        fallbackFilter();
      }
    } catch {
      fallbackFilter();
    } finally {
      setLoading(false);
    }
  }, [page, search, statusFilter, vehicleFilter, fallbackFilter]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchPartners();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchPartners]);

  const handleSave = async (data: DeliveryPartnerData) => {
    const isEdit = Boolean(editingPartner?._id);
    const url = isEdit
      ? `http://localhost:5000/api/v1/delivery-partners/${editingPartner?._id}`
      : `http://localhost:5000/api/v1/delivery-partners`;
    const method = isEdit ? 'PUT' : 'POST';

    try {
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(data)
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.message || 'Failed to save delivery partner');
      }

      await fetchPartners();
    } catch {
      // If backend was unreachable, update local state
      if (isEdit) {
        setPartners(prev =>
          prev.map(p => (p._id === editingPartner?._id ? { ...p, ...data } : p))
        );
      } else {
        const newPartner: DeliveryPartnerData = {
          ...data,
          _id: `partner-${Date.now()}`
        };
        setPartners(prev => [newPartner, ...prev]);
      }
    }
  };

  const confirmDelete = async () => {
    if (!confirmDeleteId) return;
    try {
      await fetch(`http://localhost:5000/api/v1/delivery-partners/${confirmDeleteId}`, {
        method: 'DELETE',
        credentials: 'include'
      });
      await fetchPartners();
    } catch {
      setPartners(prev => prev.filter(p => p._id !== confirmDeleteId));
    } finally {
      setConfirmDeleteId(null);
    }
  };

  const getVehicleBadge = (type: string) => {
    switch (type) {
      case 'Bike':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
            <Bike className="w-3.5 h-3.5" /> Bike / Express
          </span>
        );
      case 'Truck':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Truck className="w-3.5 h-3.5" /> Truck / Freight
          </span>
        );
      case 'Flight':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-sky-500/10 text-sky-400 border border-sky-500/20">
            <Plane className="w-3.5 h-3.5" /> Flight / Cargo
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <Car className="w-3.5 h-3.5" /> Van / Ground
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    if (status === 'Active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-500/10 text-gray-400 border border-gray-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
        Inactive
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-primary/20 border border-primary/30 text-primary">
              <Bike className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white leading-tight">Delivery Partners</h1>
              <p className="text-base text-gray-400">
                Manage logistics partners, express courier fleets, and dispatch carriers.
              </p>
            </div>
          </div>
        </div>
        <button
          onClick={() => {
            setEditingPartner(null);
            setIsFormOpen(true);
          }}
          className="bg-primary hover:bg-primary/90 text-white px-5 py-2.5 rounded-lg text-base font-medium transition-colors flex items-center gap-2 shadow-lg shadow-primary/20"
        >
          <Plus className="w-5 h-5" /> Add Delivery Partner
        </button>
      </div>

      {/* Main Table Card */}
      <div className="bg-card rounded-xl border border-white/5 overflow-hidden flex flex-col">
        {/* Search & Filters */}
        <div className="p-5 border-b border-white/5 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4.5 h-4.5 text-gray-400" />
            <input
              type="text"
              placeholder="Search partner name, code, contact..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              className="w-full bg-background border border-white/10 rounded-lg pl-10 pr-4 py-2.5 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm transition-all"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Fleet Filter with Down Icon */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-400 uppercase">Fleet:</span>
              <div className="relative">
                <select
                  value={vehicleFilter}
                  onChange={(e) => {
                    setVehicleFilter(e.target.value);
                    setPage(1);
                  }}
                  className="appearance-none bg-background border border-white/10 rounded-lg pl-3 pr-8 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
                >
                  <option value="All">All Fleets</option>
                  <option value="Bike">Bike / Hyperlocal</option>
                  <option value="Van">Van / Ground</option>
                  <option value="Truck">Truck / Freight</option>
                  <option value="Flight">Flight / Air</option>
                  <option value="Hybrid">Hybrid</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>

            {/* Status Filter with Down Icon */}
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-gray-400 uppercase">Status:</span>
              <div className="relative">
                <select
                  value={statusFilter}
                  onChange={(e) => {
                    setStatusFilter(e.target.value);
                    setPage(1);
                  }}
                  className="appearance-none bg-background border border-white/10 rounded-lg pl-3 pr-8 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 cursor-pointer"
                >
                  <option value="All">All Statuses</option>
                  <option value="Active">Active</option>
                  <option value="Inactive">Inactive</option>
                </select>
                <ChevronDown className="absolute right-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto min-h-[380px]">
          <table className="w-full text-base text-left">
            <thead className="text-xs font-semibold text-gray-400 uppercase tracking-wider bg-background/50 border-b border-white/5">
              <tr>
                <th className="px-5 py-4">Delivery Partner</th>
                <th className="px-5 py-4">Fleet / Vehicle</th>
                <th className="px-5 py-4">Coverage & Speed</th>
                <th className="px-5 py-4">Contact Person</th>
                <th className="px-5 py-4 text-center">Status</th>
                <th className="px-5 py-4 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {loading && (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400 text-base">
                    Loading delivery partners...
                  </td>
                </tr>
              )}
              {!loading && partners.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-5 py-14 text-center">
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Bike className="w-10 h-10 text-gray-500 mb-1" />
                      <p className="text-white font-medium text-lg">No delivery partners found</p>
                      <p className="text-sm text-gray-400">
                        Try adjusting your search filters or click &quot;Add Delivery Partner&quot; to register a new carrier.
                      </p>
                    </div>
                  </td>
                </tr>
              )}
              {!loading &&
                partners.map((partner) => (
                  <tr
                    key={partner._id}
                    className="hover:bg-white/[0.02] transition-colors group cursor-pointer"
                    onClick={() => setSelectedPartnerDetails(partner)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-background border border-white/10 flex items-center justify-center shrink-0 text-primary">
                          {partner.vehicleType === 'Bike' ? (
                            <Bike className="w-5 h-5 text-emerald-400" />
                          ) : partner.vehicleType === 'Truck' ? (
                            <Truck className="w-5 h-5 text-indigo-400" />
                          ) : partner.vehicleType === 'Flight' ? (
                            <Plane className="w-5 h-5 text-sky-400" />
                          ) : (
                            <Car className="w-5 h-5 text-amber-400" />
                          )}
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-white text-base truncate">
                              {partner.name}
                            </span>
                            <span className="px-1.5 py-0.5 rounded text-[11px] font-mono font-bold bg-white/10 text-primary border border-primary/20">
                              {partner.code}
                            </span>
                          </div>
                          <p className="text-xs text-gray-400 truncate max-w-xs">
                            {partner.coverageArea || 'National Coverage'}
                          </p>
                        </div>
                      </div>
                    </td>

                    <td className="px-5 py-4">{getVehicleBadge(partner.vehicleType)}</td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-medium text-white flex items-center gap-1.5">
                          <Clock className="w-3.5 h-3.5 text-gray-400" />
                          {partner.estimatedSpeed || '1-2 Days'}
                        </span>
                        <span className="text-xs text-gray-400">{partner.coverageArea || 'National'}</span>
                      </div>
                    </td>

                    <td className="px-5 py-4">
                      <div className="flex flex-col gap-1">
                        <span className="text-sm font-medium text-gray-200">
                          {partner.contactPerson || '-'}
                        </span>
                        {partner.email && (
                          <span className="text-xs text-gray-400 flex items-center gap-1 truncate max-w-xs">
                            <Mail className="w-3 h-3 text-gray-500" /> {partner.email}
                          </span>
                        )}
                        {partner.phone && (
                          <span className="text-xs text-gray-400 flex items-center gap-1">
                            <Phone className="w-3 h-3 text-gray-500" /> {partner.phone}
                          </span>
                        )}
                      </div>
                    </td>

                    <td className="px-5 py-4 text-center">{getStatusBadge(partner.status)}</td>

                    <td
                      className="px-5 py-4 text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => setSelectedPartnerDetails(partner)}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                          title="View Details"
                        >
                          <Info className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditingPartner(partner);
                            setIsFormOpen(true);
                          }}
                          className="p-1.5 text-gray-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                          title="Edit Partner"
                        >
                          <Edit className="w-4.5 h-4.5" />
                        </button>
                        <button
                          onClick={() => setConfirmDeleteId(partner._id || null)}
                          className="p-1.5 text-red-400/70 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors"
                          title="Delete Partner"
                        >
                          <Trash2 className="w-4.5 h-4.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="p-4 border-t border-white/5 flex items-center justify-between bg-background/30">
          <p className="text-sm text-gray-400">
            Page <span className="font-semibold text-white">{page}</span> of{' '}
            <span className="font-semibold text-white">{totalPages || 1}</span>
          </p>
          <div className="flex gap-2">
            <button
              disabled={page === 1}
              onClick={() => setPage((p) => Math.max(p - 1, 1))}
              className="px-3.5 py-1.5 text-sm font-medium bg-card border border-white/10 rounded-lg hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="px-3.5 py-1.5 text-sm font-medium bg-card border border-white/10 rounded-lg hover:bg-white/5 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-white"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Form Dialog */}
      <DeliveryPartnerFormDialog
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        onSave={handleSave}
        initialData={editingPartner}
      />

      {/* Details Dialog */}
      <DeliveryPartnerDetailsDialog
        isOpen={Boolean(selectedPartnerDetails)}
        onClose={() => setSelectedPartnerDetails(null)}
        partner={selectedPartnerDetails}
      />

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="bg-card border border-white/10 rounded-2xl w-full max-w-sm shadow-2xl p-6 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="text-xl font-semibold text-white mb-2">Delete Delivery Partner</h3>
            <p className="text-gray-400 mb-6 text-sm">
              Are you sure you want to remove this delivery partner? This partner will be archived from dispatch options.
            </p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setConfirmDeleteId(null)}
                className="px-4 py-2 rounded-lg border border-white/10 text-gray-300 hover:text-white hover:bg-white/5 text-sm font-medium transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                className="px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors"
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
