"use client";

import { X, Bike, Truck, Plane, Car, Phone, Mail, ShieldCheck } from 'lucide-react';
import { DeliveryPartnerData } from './DeliveryPartnerFormDialog';

interface DeliveryPartnerDetailsDialogProps {
  isOpen: boolean;
  onClose: () => void;
  partner: DeliveryPartnerData | null;
}

export function DeliveryPartnerDetailsDialog({
  isOpen,
  onClose,
  partner,
}: DeliveryPartnerDetailsDialogProps) {
  if (!isOpen || !partner) return null;

  const getVehicleIcon = (type?: string) => {
    switch (type) {
      case 'Bike':
        return <Bike className="w-5 h-5 text-emerald-400" />;
      case 'Truck':
        return <Truck className="w-5 h-5 text-indigo-400" />;
      case 'Flight':
        return <Plane className="w-5 h-5 text-sky-400" />;
      default:
        return <Car className="w-5 h-5 text-amber-400" />;
    }
  };

  const getStatusBadge = (status?: string) => {
    if (status === 'Active') {
      return (
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
          Active
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-500/10 text-gray-400 border border-gray-500/20">
        <span className="w-1.5 h-1.5 rounded-full bg-gray-400"></span>
        Inactive
      </span>
    );
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-card border border-white/10 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="p-6 border-b border-white/10 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-primary/20 border border-primary/30 flex items-center justify-center text-primary">
              {getVehicleIcon(partner.vehicleType)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-bold text-white">{partner.name}</h2>
                <span className="px-2 py-0.5 rounded text-xs font-mono font-bold bg-white/10 text-primary border border-primary/20">
                  {partner.code}
                </span>
              </div>
              <p className="text-xs text-gray-400 mt-0.5">{partner.coverageArea || 'National Coverage'}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white p-2 rounded-lg hover:bg-white/5 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Quick Metrics */}
          <div className="grid grid-cols-3 gap-3">
            <div className="bg-background/60 border border-white/5 p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                Fleet Mode
              </span>
              <span className="text-sm font-semibold text-white">{partner.vehicleType || 'Van'}</span>
            </div>
            <div className="bg-background/60 border border-white/5 p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                Speed
              </span>
              <span className="text-sm font-semibold text-white">{partner.estimatedSpeed || '1-2 Days'}</span>
            </div>
            <div className="bg-background/60 border border-white/5 p-3.5 rounded-xl text-center">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 block mb-1">
                Status
              </span>
              <div className="flex justify-center mt-0.5">{getStatusBadge(partner.status)}</div>
            </div>
          </div>

          {/* Contact Details */}
          <div className="bg-background/40 border border-white/5 rounded-xl p-4 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Partner Contact & Logistics
            </h3>

            {partner.contactPerson && (
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <ShieldCheck className="w-4 h-4 text-primary shrink-0" />
                <span className="text-gray-400">Contact:</span>
                <span className="font-medium text-white">{partner.contactPerson}</span>
              </div>
            )}

            {partner.email && (
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Mail className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="text-gray-400">Email:</span>
                <a href={`mailto:${partner.email}`} className="text-primary hover:underline truncate">
                  {partner.email}
                </a>
              </div>
            )}

            {partner.phone && (
              <div className="flex items-center gap-3 text-sm text-gray-300">
                <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                <span className="text-gray-400">Phone:</span>
                <a href={`tel:${partner.phone}`} className="text-white hover:underline">
                  {partner.phone}
                </a>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-white/10 flex justify-end bg-background/30">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-primary hover:bg-primary/90 text-white text-sm font-medium transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
