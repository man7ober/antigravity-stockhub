"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Truck,
  Bike,
  Users,
  FileText,
  Settings,
  LogOut
} from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Inventory', href: '/inventory', icon: Package },
  { name: 'Orders', href: '/orders', icon: ShoppingCart },
  { name: 'Shipments', href: '/shipments', icon: Truck },
  { name: 'Delivery Partner', href: '/delivery-partners', icon: Bike },
  { name: 'Suppliers', href: '/suppliers', icon: Users },
  { name: 'Reports', href: '/reports', icon: FileText },
  { name: 'Settings', href: '/settings', icon: Settings },
];

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export function Sidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<any>(null);

  useEffect(() => {
    const fetchUser = () => {
      fetch(`${API_BASE_URL}/auth/me`, { credentials: 'include' })
        .then(res => res.json())
        .then(data => {
          if (data && data._id) {
            setUser(data);
          }
        })
        .catch(console.error);
    };

    fetchUser();
    
    window.addEventListener('profileUpdated', fetchUser);
    return () => window.removeEventListener('profileUpdated', fetchUser);
  }, []);

  const handleLogout = async () => {
    try {
      await fetch(`${API_BASE_URL}/auth/logout`, { 
        method: 'POST',
        credentials: 'include'
      });
      document.cookie = 'token=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      localStorage.removeItem('token');
      window.location.href = '/login';
    } catch (error) {
      console.error('Failed to logout', error);
    }
  };

  return (
    <aside className="w-64 bg-sidebar h-screen flex flex-col border-r border-card text-gray-300">
      <div className="p-6 flex items-center gap-3">
        <div className="bg-primary p-2.5 rounded-lg shrink-0">
          <Package className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-white leading-tight">StockHub</h1>
          <p className="text-xs text-gray-400">Warehouse Management</p>
        </div>
      </div>

      <nav className="flex-1 px-4 mt-6 space-y-1.5">
        {navItems.map((item) => (
          <Link
            key={item.name}
            href={item.href}
            className={cn(
              "flex items-center gap-3.5 px-4 py-3 rounded-lg text-base font-medium transition-colors",
              (pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href)) || (item.name === 'Delivery Partner' && pathname.startsWith('/delivery-partner')))
                ? "bg-primary text-white"
                : "hover:bg-card hover:text-white"
            )}
          >
            <item.icon className="w-5 h-5 shrink-0" />
            <span>{item.name}</span>
          </Link>
        ))}
      </nav>

      <div className="px-4 py-6 border-t border-card">
        <div className="flex items-center justify-between group">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-card rounded-full flex items-center justify-center text-sm font-bold shrink-0">
              {user?.firstName?.charAt(0) || 'U'}
            </div>
            <div className="min-w-0">
              <p className="text-base font-medium text-white truncate">{user?.firstName || user?.name || 'User'}</p>
              <p className="text-sm text-gray-400 truncate" title={user?.email || ''}>{user?.email || ''}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="p-2 text-gray-400 hover:text-white hover:bg-card rounded-lg transition-colors"
            title="Logout"
          >
            <LogOut className="w-5 h-5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
