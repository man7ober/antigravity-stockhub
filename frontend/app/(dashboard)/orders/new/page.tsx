"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Plus,
  Trash2,
  Check,
  AlertCircle,
  ShoppingCart,
  User,
  Package,
  Loader2,
  MapPin,
  Building2
} from 'lucide-react';
import { validateEmail, validatePhoneNumber } from '@/lib/validation';
import { SearchableProductSelect } from '@/components/orders/SearchableProductSelect';
import { INDIAN_STATES, getCitiesForState } from '@/lib/india-locations';

interface OrderItem {
  inventoryItemId: string;
  quantity: number;
  unitPrice: number;
}

export default function CreateOrderPage() {
  const router = useRouter();

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [state, setState] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');

  const [emailError, setEmailError] = useState<string | null>(null);
  const [phoneError, setPhoneError] = useState<string | null>(null);
  const [addressError, setAddressError] = useState<string | null>(null);
  const [stateError, setStateError] = useState<string | null>(null);
  const [cityError, setCityError] = useState<string | null>(null);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  const [emailTouched, setEmailTouched] = useState(false);
  const [phoneTouched, setPhoneTouched] = useState(false);
  const [addressTouched, setAddressTouched] = useState(false);
  const [stateTouched, setStateTouched] = useState(false);
  const [cityTouched, setCityTouched] = useState(false);
  const [pincodeTouched, setPincodeTouched] = useState(false);

  const [items, setItems] = useState<OrderItem[]>([
    { inventoryItemId: '', quantity: 1, unitPrice: 0 }
  ]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [loadingInventory, setLoadingInventory] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Fetch available inventory items
  useEffect(() => {
    fetch('http://localhost:5000/api/v1/inventory?limit=100', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        setInventory(data.items || []);
        setLoadingInventory(false);
      })
      .catch((err) => {
        console.error('Failed to load inventory', err);
        setError('Failed to load inventory items. Please refresh the page.');
        setLoadingInventory(false);
      });
  }, []);

  const handleEmailChange = (val: string) => {
    setCustomerEmail(val);
    if (emailTouched) {
      const res = validateEmail(val, true);
      setEmailError(res.isValid ? null : res.error || 'Customer email is required');
    }
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    const res = validateEmail(customerEmail, true);
    setEmailError(res.isValid ? null : res.error || 'Customer email is required');
  };

  const handlePhoneChange = (val: string) => {
    setPhoneNumber(val);
    if (phoneTouched) {
      const res = validatePhoneNumber(val, true);
      setPhoneError(res.isValid ? null : res.error || 'Phone number is required');
    }
  };

  const handlePhoneBlur = () => {
    setPhoneTouched(true);
    const res = validatePhoneNumber(phoneNumber, true);
    setPhoneError(res.isValid ? null : res.error || 'Phone number is required');
  };

  const handleAddressChange = (val: string) => {
    setCustomerAddress(val);
    if (addressTouched) {
      setAddressError(!val.trim() ? 'Customer address is required' : null);
    }
  };

  const handleAddressBlur = () => {
    setAddressTouched(true);
    setAddressError(!customerAddress.trim() ? 'Customer address is required' : null);
  };

  const handleStateChange = (selectedState: string) => {
    setState(selectedState);
    if (stateTouched) {
      setStateError(!selectedState.trim() ? 'Please select a state' : null);
    }
    const cities = getCitiesForState(selectedState);
    if (!cities.includes(city)) {
      setCity('');
      if (cityTouched) {
        setCityError('Please select a city');
      }
    }
  };

  const handleStateBlur = () => {
    setStateTouched(true);
    setStateError(!state.trim() ? 'Please select a state' : null);
  };

  const handleCityChange = (selectedCity: string) => {
    setCity(selectedCity);
    if (cityTouched) {
      setCityError(!selectedCity.trim() ? 'Please select a city' : null);
    }
  };

  const handleCityBlur = () => {
    setCityTouched(true);
    setCityError(!city.trim() ? 'Please select a city' : null);
  };

  const handlePincodeChange = (val: string) => {
    const cleaned = val.replace(/\D/g, '').slice(0, 6);
    setPincode(cleaned);
    if (pincodeTouched) {
      if (!cleaned) {
        setPincodeError('Pin code is required');
      } else if (cleaned.length !== 6) {
        setPincodeError('Pin code must be exactly 6 digits');
      } else {
        setPincodeError(null);
      }
    }
  };

  const handlePincodeBlur = () => {
    setPincodeTouched(true);
    if (!pincode.trim()) {
      setPincodeError('Pin code is required');
    } else if (pincode.trim().length !== 6) {
      setPincodeError('Pin code must be exactly 6 digits');
    } else {
      setPincodeError(null);
    }
  };

  const availableCities = state ? getCitiesForState(state) : [];

  const handleAddItem = () => {
    setItems((prev) => [...prev, { inventoryItemId: '', quantity: 1, unitPrice: 0 }]);
  };

  const handleRemoveItem = (index: number) => {
    setItems((prev) => prev.filter((_, i) => i !== index));
  };

  const handleItemChange = (index: number, field: keyof OrderItem, value: any) => {
    const updated = [...items];
    const current = { ...updated[index] };
    (current as any)[field] = value;

    // Auto-populate price when product is selected
    if (field === 'inventoryItemId') {
      const selectedProduct = inventory.find((p) => p._id === value);
      if (selectedProduct) {
        current.unitPrice = selectedProduct.unitCost ?? 0;
      }
    }

    updated[index] = current;
    setItems(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Verify Customer Email (mandatory)
    const emailValidation = validateEmail(customerEmail, true);
    if (!emailValidation.isValid) {
      setEmailTouched(true);
      setEmailError(emailValidation.error || 'Customer email is required');
      setError(emailValidation.error || 'Customer email is required');
      return;
    }

    // Verify Phone Number (mandatory)
    const phoneValidation = validatePhoneNumber(phoneNumber, true);
    if (!phoneValidation.isValid) {
      setPhoneTouched(true);
      setPhoneError(phoneValidation.error || 'Phone number is required');
      setError(phoneValidation.error || 'Phone number is required');
      return;
    }

    // Verify Customer Address (mandatory)
    if (!customerAddress.trim()) {
      setAddressTouched(true);
      setAddressError('Customer address is required');
      setError('Customer address is required');
      return;
    }

    // Verify State (mandatory)
    if (!state.trim()) {
      setStateTouched(true);
      setStateError('Please select a state');
      setError('Please select a state');
      return;
    }

    // Verify City (mandatory)
    if (!city.trim()) {
      setCityTouched(true);
      setCityError('Please select a city');
      setError('Please select a city');
      return;
    }

    // Verify Pin Code (mandatory 6-digits)
    if (!pincode.trim()) {
      setPincodeTouched(true);
      setPincodeError('Pin code is required');
      setError('Pin code is required');
      return;
    }
    if (pincode.trim().length !== 6 || !/^\d{6}$/.test(pincode.trim())) {
      setPincodeTouched(true);
      setPincodeError('Pin code must be exactly 6 digits');
      setError('Pin code must be exactly 6 digits');
      return;
    }

    // Check line items
    if (items.length === 0) {
      setError('Please add at least one line item to the order');
      return;
    }

    if (items.some((i) => !i.inventoryItemId)) {
      setError('Please select a product for all line items');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const res = await fetch('http://localhost:5000/api/v1/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          phoneNumber: phoneNumber.trim(),
          phone: phoneNumber.trim(),
          customerAddress: customerAddress.trim(),
          state: state.trim(),
          city: city.trim(),
          pincode: pincode.trim(),
          items: items.map((i) => ({
            inventoryItemId: i.inventoryItemId,
            quantity: Number(i.quantity),
            unitPrice: Number(i.unitPrice),
          })),
        }),
      });

      if (!res.ok) {
        const errData = await res.json();
        throw new Error(errData.message || 'Failed to create order');
      }

      // Navigate to orders listing page upon success
      router.push('/orders');
    } catch (err: any) {
      setError(err.message || 'Failed to create order. Please try again.');
      setSubmitting(false);
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12">
      {/* Top Navigation & Breadcrumbs */}
      <div className="flex items-center justify-between">
        <Link
          href="/orders"
          className="inline-flex items-center gap-2 text-sm text-gray-400 hover:text-white transition-colors group"
        >
          <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
          <span>Back to Orders</span>
        </Link>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-white/5">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">Create New Order</h1>
          <p className="text-sm text-gray-400 mt-1">
            Fill in the customer information and line items to place a new warehouse order.
          </p>
        </div>
      </div>

      {/* Error Banner */}
      {error && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 rounded-xl text-sm flex items-start gap-3">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-400" />
          <div className="flex-1">
            <p className="font-medium text-red-300">Cannot create order</p>
            <p className="text-xs text-red-400 mt-0.5">{error}</p>
          </div>
        </div>
      )}

      <form id="create-order-page-form" onSubmit={handleSubmit} className="space-y-6">
        {/* Customer Information Card */}
        <div className="bg-card rounded-2xl border border-white/10 p-6 shadow-xl">
          <div className="flex items-center gap-2.5 pb-4 mb-5 border-b border-white/5">
            <div className="p-2 rounded-lg bg-primary/10 border border-primary/20 text-primary">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-white">Customer Information</h2>
              <p className="text-xs text-gray-400">All customer details are mandatory for order fulfillment and tracking notifications.</p>
            </div>
          </div>

          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Customer Name */}
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1.5">
                  Customer Name <span className="text-red-400">*</span>
                </label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Acme Corporation or John Doe"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full bg-background border border-white/10 rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 transition-colors"
                />
              </div>

              {/* Customer Email */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">
                    Customer Email <span className="text-red-400">*</span>
                  </label>
                  {customerEmail.trim() && !emailError && emailTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input
                  required
                  type="email"
                  placeholder="customer@example.com"
                  value={customerEmail}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  onBlur={handleEmailBlur}
                  className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 transition-colors ${
                    emailError && emailTouched
                      ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                      : customerEmail.trim() && emailTouched && !emailError
                      ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                      : 'border-white/10 focus:ring-primary/50'
                  }`}
                />
                {emailError && emailTouched && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{emailError}</span>
                  </p>
                )}
              </div>

              {/* Phone Number */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">
                    Phone Number <span className="text-red-400">*</span>
                  </label>
                  {phoneNumber.trim() && !phoneError && phoneTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input
                  required
                  type="tel"
                  placeholder="e.g. +1 (555) 019-2834"
                  value={phoneNumber}
                  onChange={(e) => handlePhoneChange(e.target.value)}
                  onBlur={handlePhoneBlur}
                  className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 transition-colors ${
                    phoneError && phoneTouched
                      ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                      : phoneNumber.trim() && phoneTouched && !phoneError
                      ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                      : 'border-white/10 focus:ring-primary/50'
                  }`}
                />
                {phoneError && phoneTouched && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{phoneError}</span>
                  </p>
                )}
              </div>
            </div>

            {/* Customer Address - Full Row */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-sm font-medium text-gray-300">
                  Customer Address <span className="text-red-400">*</span>
                </label>
                {customerAddress.trim() && !addressError && addressTouched && (
                  <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                    <Check className="w-3 h-3" /> Valid
                  </span>
                )}
              </div>
              <input
                required
                type="text"
                placeholder="e.g. Building / Flat No., Street, Area, Landmark"
                value={customerAddress}
                onChange={(e) => handleAddressChange(e.target.value)}
                onBlur={handleAddressBlur}
                className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 text-sm focus:outline-none focus:ring-2 transition-colors ${
                  addressError && addressTouched
                    ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                    : customerAddress.trim() && addressTouched && !addressError
                    ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                    : 'border-white/10 focus:ring-primary/50'
                }`}
              />
              {addressError && addressTouched && (
                <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{addressError}</span>
                </p>
              )}
            </div>

            {/* State, City, Pin Code in 3x1 Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* State */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">
                    State <span className="text-red-400">*</span>
                  </label>
                  {state.trim() && !stateError && stateTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <div className="relative">
                  <select
                    required
                    value={state}
                    onChange={(e) => handleStateChange(e.target.value)}
                    onBlur={handleStateBlur}
                    className={`w-full appearance-none bg-background border rounded-lg px-3.5 py-2.5 pr-10 text-white text-sm focus:outline-none focus:ring-2 transition-colors cursor-pointer ${
                      stateError && stateTouched
                        ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                        : state.trim() && stateTouched && !stateError
                        ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                        : 'border-white/10 focus:ring-primary/50'
                    }`}
                  >
                    <option value="" className="bg-card text-gray-400">Select State *</option>
                    {INDIAN_STATES.map((s) => (
                      <option key={s} value={s} className="bg-card text-white">
                        {s}
                      </option>
                    ))}
                  </select>
                  <MapPin className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
                {stateError && stateTouched && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{stateError}</span>
                  </p>
                )}
              </div>

              {/* City */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">
                    City <span className="text-red-400">*</span>
                  </label>
                  {city.trim() && !cityError && cityTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <div className="relative">
                  <select
                    required
                    value={city}
                    onChange={(e) => handleCityChange(e.target.value)}
                    onBlur={handleCityBlur}
                    disabled={!state}
                    className={`w-full appearance-none bg-background border rounded-lg px-3.5 py-2.5 pr-10 text-white text-sm focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
                      cityError && cityTouched
                        ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                        : city.trim() && cityTouched && !cityError
                        ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                        : 'border-white/10 focus:ring-primary/50'
                    }`}
                  >
                    <option value="" className="bg-card text-gray-400">
                      {state ? 'Select City *' : 'Select State first'}
                    </option>
                    {availableCities.map((c) => (
                      <option key={c} value={c} className="bg-card text-white">
                        {c}
                      </option>
                    ))}
                    {city && !availableCities.includes(city) && (
                      <option value={city} className="bg-card text-white">
                        {city}
                      </option>
                    )}
                  </select>
                  <Building2 className="absolute right-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
                {cityError && cityTouched && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{cityError}</span>
                  </p>
                )}
              </div>

              {/* Pin Code */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-sm font-medium text-gray-300">
                    Pin Code <span className="text-red-400">*</span>
                  </label>
                  {pincode.trim().length === 6 && !pincodeError && pincodeTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input
                  required
                  type="text"
                  maxLength={6}
                  placeholder="e.g. 560001"
                  value={pincode}
                  onChange={(e) => handlePincodeChange(e.target.value)}
                  onBlur={handlePincodeBlur}
                  className={`w-full bg-background border rounded-lg px-3.5 py-2.5 text-white placeholder-gray-500 text-sm font-mono focus:outline-none focus:ring-2 transition-colors ${
                    pincodeError && pincodeTouched
                      ? 'border-red-500/70 focus:ring-red-500/30 text-red-100'
                      : pincode.trim().length === 6 && pincodeTouched && !pincodeError
                      ? 'border-emerald-500/50 focus:ring-emerald-500/20'
                      : 'border-white/10 focus:ring-primary/50'
                  }`}
                />
                {pincodeError && pincodeTouched && (
                  <p className="mt-1 text-xs text-red-400 flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{pincodeError}</span>
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Order Line Items Card */}
        <div className="bg-card rounded-2xl border border-white/10 p-6 shadow-xl">
          <div className="flex items-center justify-between pb-4 mb-5 border-b border-white/5">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-white">Order Line Items</h2>
                <p className="text-xs text-gray-400">
                  Search products by Product ID, SKU, or Name to add to this order.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAddItem}
              className="text-xs sm:text-sm flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-primary bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-colors font-medium"
            >
              <Plus className="w-4 h-4" /> Add Item
            </button>
          </div>

          {items.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-white/10 rounded-xl bg-background/30">
              <Package className="w-8 h-8 text-gray-500 mx-auto mb-2 opacity-60" />
              <p className="text-sm font-medium text-gray-300">No items added to this order yet</p>
              <p className="text-xs text-gray-500 mt-1 mb-3">Add at least one product to proceed with the order placement.</p>
              <button
                type="button"
                onClick={handleAddItem}
                className="inline-flex items-center gap-1.5 text-xs text-primary font-semibold hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> Click here to add a line item
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {items.map((item, index) => {
                const subtotal = item.quantity * item.unitPrice;

                return (
                  <div
                    key={index}
                    className="flex flex-col sm:flex-row sm:items-end gap-3 p-3.5 rounded-xl bg-background/50 border border-white/5 hover:border-white/10 transition-colors"
                  >
                    {/* Product Selection */}
                    <div className="flex-1 min-w-0">
                      <label className="block text-xs font-medium text-gray-400 mb-1">
                        Product Item <span className="text-red-400">*</span>
                      </label>
                      <SearchableProductSelect
                        value={item.inventoryItemId}
                        inventory={inventory}
                        onChange={(newId) => handleItemChange(index, 'inventoryItemId', newId)}
                        placeholder="Search & select product by ID, SKU, or Name..."
                      />
                    </div>

                    {/* Quantity */}
                    <div className="w-full sm:w-28 shrink-0">
                      <label className="block text-xs font-medium text-gray-400 mb-1">Quantity</label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={item.quantity}
                        onChange={(e) => handleItemChange(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                        className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-center font-medium"
                      />
                    </div>

                    {/* Unit Price ($) */}
                    <div className="w-full sm:w-32 shrink-0">
                      <label className="block text-xs font-medium text-gray-400 mb-1">Unit Price ($)</label>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={item.unitPrice}
                        onChange={(e) => handleItemChange(index, 'unitPrice', Math.max(0, parseFloat(e.target.value) || 0))}
                        className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-right font-mono"
                      />
                    </div>

                    {/* Line Total */}
                    <div className="w-full sm:w-28 shrink-0 text-right pb-2">
                      <span className="block text-[10px] text-gray-500 uppercase tracking-wider font-semibold">Line Total</span>
                      <span className="text-sm font-semibold text-white font-mono">
                        ${subtotal.toFixed(2)}
                      </span>
                    </div>

                    {/* Remove Button */}
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(index)}
                      className="p-2 rounded-lg text-red-400 hover:text-red-300 hover:bg-red-400/10 transition-colors shrink-0 mb-[1px]"
                      title="Remove line item"
                    >
                      <Trash2 className="w-5 h-5" />
                    </button>
                  </div>
                );
              })}

              {/* Order Items Totals Footer */}
              <div className="pt-4 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 px-2">
                <div className="text-xs text-gray-400">
                  <span>{items.length} unique item{items.length === 1 ? '' : 's'}</span>
                  <span className="mx-2">•</span>
                  <span>{totalQuantity} total unit{totalQuantity === 1 ? '' : 's'}</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm text-gray-400">Total Order Amount:</span>
                  <span className="text-2xl font-bold text-primary font-mono">
                    ${totalAmount.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Actions Bar */}
        <div className="flex items-center justify-end gap-3 pt-3">
          <Link
            href="/orders"
            className="px-5 py-2.5 rounded-lg text-sm font-medium text-gray-300 hover:text-white hover:bg-white/5 transition-colors border border-white/10"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-2.5 bg-primary hover:bg-primary/90 text-white rounded-lg text-sm font-medium transition-colors shadow-lg shadow-primary/20 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Creating Order...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>Create Order</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
