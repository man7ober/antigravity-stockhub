"use client";

import { useState, useEffect } from 'react';
import { X, Plus, Trash2, Check, AlertCircle, MapPin, Building2 } from 'lucide-react';
import { validateEmail, validatePhoneNumber } from '@/lib/validation';
import { SearchableProductSelect } from './SearchableProductSelect';
import { INDIAN_STATES, getCitiesForState } from '@/lib/india-locations';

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
        setCustomerAddress(order.customerAddress || order.address || '');
        setState(order.state || '');
        setCity(order.city || '');
        setPincode(order.pincode || order.pinCode || '');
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
        setCustomerAddress('');
        setState('');
        setCity('');
        setPincode('');
        setItems([]);
      }
      setEmailError(null);
      setPhoneError(null);
      setAddressError(null);
      setStateError(null);
      setCityError(null);
      setPincodeError(null);
      setEmailTouched(false);
      setPhoneTouched(false);
      setAddressTouched(false);
      setStateTouched(false);
      setCityTouched(false);
      setPincodeTouched(false);
      setError('');

      // Fetch available inventory items to populate the dropdown
      fetch('http://localhost:5000/api/v1/inventory?limit=100', { credentials: 'include' })
        .then(res => res.json())
        .then(data => setInventory(data.items || []))
        .catch(() => setError('Failed to load inventory for selection'));
    }
  }, [isOpen, order]);

  if (!isOpen) return null;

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
      await onSave({
        customerName: customerName.trim(),
        customerEmail: customerEmail.trim() || undefined,
        phoneNumber: phoneNumber.trim() || undefined,
        phone: phoneNumber.trim() || undefined,
        customerAddress: customerAddress.trim(),
        state: state.trim(),
        city: city.trim(),
        pincode: pincode.trim(),
        items
      });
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
        
        <div className="p-6 overflow-y-auto custom-scrollbar flex-1 pb-16">
          {error && <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 text-red-500 rounded-lg text-sm">{error}</div>}
          
          <form id="order-form" onSubmit={handleSubmit} className="space-y-6">
            {/* Customer Information Section */}
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-400 mb-1">Customer Name *</label>
                  <input 
                    required 
                    value={customerName} 
                    onChange={(e) => setCustomerName(e.target.value)} 
                    placeholder="e.g. John Doe"
                    className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-primary/50" 
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-400">Customer Email *</label>
                    {customerEmail.trim() && !emailError && emailTouched && (
                      <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                        <Check className="w-3 h-3" /> Valid
                      </span>
                    )}
                  </div>
                  <input 
                    type="email"
                    required
                    placeholder="customer@example.com"
                    value={customerEmail} 
                    onChange={(e) => handleEmailChange(e.target.value)} 
                    onBlur={handleEmailBlur}
                    className={`w-full bg-background border rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-colors ${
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

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-400">Phone Number *</label>
                    {phoneNumber.trim() && !phoneError && phoneTouched && (
                      <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                        <Check className="w-3 h-3" /> Valid
                      </span>
                    )}
                  </div>
                  <input 
                    type="tel"
                    required
                    placeholder="e.g. +1 (555) 019-2834"
                    value={phoneNumber} 
                    onChange={(e) => handlePhoneChange(e.target.value)} 
                    onBlur={handlePhoneBlur}
                    className={`w-full bg-background border rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-colors ${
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
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-sm font-medium text-gray-400">
                    Customer Address <span className="text-red-400">*</span>
                  </label>
                  {customerAddress.trim() && !addressError && addressTouched && (
                    <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                      <Check className="w-3 h-3" /> Valid
                    </span>
                  )}
                </div>
                <input 
                  type="text"
                  required
                  placeholder="e.g. Building / Flat No., Street, Area, Landmark"
                  value={customerAddress} 
                  onChange={(e) => handleAddressChange(e.target.value)} 
                  onBlur={handleAddressBlur}
                  className={`w-full bg-background border rounded-lg px-3 py-2 text-white placeholder-gray-500 focus:outline-none focus:ring-2 transition-colors ${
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
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {/* State */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-400">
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
                      className={`w-full appearance-none bg-background border rounded-lg px-3 py-2 pr-9 text-white text-sm focus:outline-none focus:ring-2 transition-colors cursor-pointer ${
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
                    <MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-400">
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
                      className={`w-full appearance-none bg-background border rounded-lg px-3 py-2 pr-9 text-white text-sm focus:outline-none focus:ring-2 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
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
                    <Building2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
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
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-sm font-medium text-gray-400">
                      Pin Code <span className="text-red-400">*</span>
                    </label>
                    {pincode.trim().length === 6 && !pincodeError && pincodeTouched && (
                      <span className="text-[11px] text-emerald-400 flex items-center gap-1 font-medium">
                        <Check className="w-3 h-3" /> Valid
                      </span>
                    )}
                  </div>
                  <input 
                    type="text"
                    required
                    maxLength={6}
                    placeholder="e.g. 560001"
                    value={pincode} 
                    onChange={(e) => handlePincodeChange(e.target.value)} 
                    onBlur={handlePincodeBlur}
                    className={`w-full bg-background border rounded-lg px-3 py-2 text-white placeholder-gray-500 font-mono focus:outline-none focus:ring-2 transition-colors ${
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

            <div className="border border-white/5 rounded-xl p-4 bg-background/50">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-white">Order Items</h3>
                <button 
                  type="button" 
                  onClick={handleAddItem} 
                  className="text-sm flex items-center gap-1.5 px-2.5 py-1 rounded-md text-primary bg-primary/10 border border-primary/20 hover:bg-primary/20 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Item
                </button>
              </div>

              {items.length === 0 ? (
                <div className="text-center py-8 border border-dashed border-white/10 rounded-lg">
                  <p className="text-sm text-gray-400 mb-2">No items added to this order yet.</p>
                  <button
                    type="button"
                    onClick={handleAddItem}
                    className="inline-flex items-center gap-1.5 text-xs text-primary font-medium hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" /> Click here to add your first item
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div key={index} className="flex items-end gap-3 p-2.5 rounded-xl bg-white/[0.02] border border-white/5">
                      <div className="flex-1 min-w-0">
                        <label className="block text-xs text-gray-400 mb-1">Product</label>
                        <SearchableProductSelect
                          value={item.inventoryItemId}
                          inventory={inventory}
                          onChange={(newId) => handleItemChange(index, 'inventoryItemId', newId)}
                          placeholder="Select product..."
                        />
                      </div>
                      <div className="w-24 shrink-0">
                        <label className="block text-xs text-gray-400 mb-1">Qty</label>
                        <input 
                          type="number" 
                          min="1" 
                          required 
                          value={item.quantity} 
                          onChange={(e) => handleItemChange(index, 'quantity', Number(e.target.value))} 
                          className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-center" 
                        />
                      </div>
                      <div className="w-28 shrink-0">
                        <label className="block text-xs text-gray-400 mb-1">Price ($)</label>
                        <input 
                          type="number" 
                          min="0" 
                          step="0.01" 
                          required 
                          value={item.unitPrice} 
                          onChange={(e) => handleItemChange(index, 'unitPrice', Number(e.target.value))} 
                          className="w-full bg-background border border-white/10 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-primary/50 text-right" 
                        />
                      </div>
                      <button 
                        type="button" 
                        onClick={() => handleRemoveItem(index)} 
                        className="p-2 mb-[1px] rounded-lg text-red-400 hover:bg-red-400/10 transition-colors shrink-0"
                        title="Remove item"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </div>
                  ))}
                  <div className="text-right text-base text-white font-semibold pt-3 border-t border-white/10 flex items-center justify-end gap-2">
                    <span className="text-xs text-gray-400 font-normal">Order Total:</span>
                    <span className="text-primary font-mono">${totalAmount.toFixed(2)}</span>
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
