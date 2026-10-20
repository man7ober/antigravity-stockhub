import { Search, Bell, Moon } from 'lucide-react';

export function Header() {
  return (
    <header className="h-20 px-8 flex items-center justify-between border-b border-card bg-background">
      <div className="flex-1 max-w-2xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input 
            type="text" 
            placeholder="Search products, orders, or suppliers..." 
            className="w-full bg-card text-white pl-10 pr-4 py-2.5 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm border border-transparent focus:border-primary/50 transition-all"
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <button className="p-2.5 rounded-lg bg-card text-gray-400 hover:text-white transition-colors relative">
          <Bell className="w-5 h-5" />
          <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-status-danger rounded-full ring-2 ring-card"></span>
        </button>
        <button className="p-2.5 rounded-lg bg-card text-gray-400 hover:text-white transition-colors">
          <Moon className="w-5 h-5" />
        </button>
      </div>
    </header>
  );
}
