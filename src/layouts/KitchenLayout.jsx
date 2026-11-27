import { ChefHat, ExternalLink, LogOut } from 'lucide-react';
import { Link, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../store/useAuthStore.js';

export default function KitchenLayout() {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#121215] text-zinc-100">
      <header className="h-16 bg-[#18181B] border-b border-zinc-800 px-4 sm:px-6 flex items-center justify-between gap-6 sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <ChefHat className="w-6 h-6 text-[#EA580C]" />
          <span className="font-display text-lg font-bold text-white whitespace-nowrap">
            RestaurantPro Kitchen
          </span>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          {user?.role === 'admin' && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-zinc-300 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors whitespace-nowrap"
            >
              Admin Console
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>
          )}
          <span className="hidden sm:inline text-xs text-zinc-400 whitespace-nowrap">
            {user?.name}
          </span>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-zinc-200 bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            Sign Out
          </button>
        </div>
      </header>

      <main className="flex-1 p-4 sm:p-6 max-w-[1600px] w-full mx-auto">
        <Outlet />
      </main>
    </div>
  );
}
