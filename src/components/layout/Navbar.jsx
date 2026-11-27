import { Menu, ShoppingBag, User, X } from 'lucide-react';
import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/useAuthStore.js';
import { useCartStore } from '../../store/useCartStore.js';

export default function Navbar() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const { openDrawer, getTotals } = useCartStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const { itemCount } = getTotals();

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
      isActive
        ? 'text-[#18181B] border-[#EA580C]'
        : 'text-zinc-600 border-transparent hover:text-[#18181B] hover:border-zinc-300'
    }`;

  const dashboardPath =
    user?.role === 'admin'
      ? '/admin'
      : user?.role === 'kitchen'
      ? '/kitchen'
      : '/dashboard';

  const dashboardLabel =
    user?.role === 'admin'
      ? 'Admin'
      : user?.role === 'kitchen'
      ? 'Kitchen'
      : 'My Orders';

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAF9]/95 backdrop-blur-sm border-b border-zinc-200/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <Link
          to="/"
          className="font-display text-xl font-bold tracking-tight text-[#18181B] whitespace-nowrap shrink-0"
        >
          RestaurantPro
        </Link>

        {/* Zone 2: 4-5 Concise Single-Line Navigation Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/menu" className={navLinkClass}>
            Menu
          </NavLink>
          <NavLink to="/reservations" className={navLinkClass}>
            Reservations
          </NavLink>
          {user && (
            <NavLink to={dashboardPath} className={navLinkClass}>
              {dashboardLabel}
            </NavLink>
          )}
        </nav>

        {/* Zone 3: Primary Action & Cart */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openDrawer}
            className="inline-flex items-center gap-2 px-3 py-2 text-sm font-medium text-[#18181B] hover:bg-zinc-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label="Open shopping cart"
          >
            <ShoppingBag className="w-4 h-4 text-[#EA580C]" />
            <span className="font-mono tabular-nums text-xs font-semibold">{itemCount}</span>
          </button>

          {user ? (
            <div className="hidden md:flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(dashboardPath)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#18181B] hover:bg-zinc-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <User className="w-3.5 h-3.5" />
                {user.name.split(' ')[0]}
              </button>
            </div>
          ) : (
            <Link
              to="/login"
              className="hidden md:inline-flex items-center px-4 py-2 text-xs font-semibold text-white bg-[#EA580C] hover:bg-[#C2410C] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              Sign In
            </Link>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden p-2 text-zinc-700 hover:bg-zinc-100 rounded-lg cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-zinc-200 bg-white px-4 py-4 space-y-2">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 text-sm font-medium text-[#18181B] rounded-lg hover:bg-zinc-100"
          >
            Home
          </Link>
          <Link
            to="/menu"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 text-sm font-medium text-[#18181B] rounded-lg hover:bg-zinc-100"
          >
            Menu
          </Link>
          <Link
            to="/reservations"
            onClick={() => setMobileOpen(false)}
            className="block px-3 py-2 text-sm font-medium text-[#18181B] rounded-lg hover:bg-zinc-100"
          >
            Reservations
          </Link>
          {user ? (
            <>
              <Link
                to={dashboardPath}
                onClick={() => setMobileOpen(false)}
                className="block px-3 py-2 text-sm font-medium text-[#EA580C] rounded-lg hover:bg-zinc-100"
              >
                {dashboardLabel}
              </Link>
              <button
                type="button"
                onClick={() => {
                  logout();
                  setMobileOpen(false);
                  navigate('/');
                }}
                className="w-full text-left px-3 py-2 text-sm font-medium text-zinc-600 rounded-lg hover:bg-zinc-100"
              >
                Sign Out
              </button>
            </>
          ) : (
            <Link
              to="/login"
              onClick={() => setMobileOpen(false)}
              className="block px-3 py-2 text-sm font-semibold text-white bg-[#EA580C] rounded-lg text-center"
            >
              Sign In
            </Link>
          )}
        </div>
      )}
    </header>
  );
}
