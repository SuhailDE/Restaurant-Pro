import { Clock, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#18181B] text-zinc-300 border-t border-zinc-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          <div>
            <Link to="/" className="font-display text-2xl font-bold text-white tracking-tight">
              RestaurantPro
            </Link>
            <p className="mt-3 text-sm text-zinc-400 leading-relaxed">
              Wood-fired hearth dining, handmade pasta, and coastal plates crafted daily in the heart of San Francisco.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Opening Hours</h3>
            <ul className="space-y-2.5 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-zinc-200 font-medium">Tue – Thu</p>
                  <p className="font-mono tabular-nums text-xs">11:30 AM – 10:00 PM</p>
                </div>
              </li>
              <li className="flex items-start gap-2.5">
                <Clock className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <div>
                  <p className="text-zinc-200 font-medium">Fri – Sun</p>
                  <p className="font-mono tabular-nums text-xs">11:30 AM – 11:30 PM</p>
                </div>
              </li>
              <li className="text-xs text-zinc-500 pl-6">Closed Mondays for dough &amp; stock prep</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Contact &amp; Location</h3>
            <ul className="space-y-3 text-sm text-zinc-400">
              <li className="flex items-start gap-2.5">
                <MapPin className="w-4 h-4 text-[#EA580C] shrink-0 mt-0.5" />
                <span>420 Ember Oak Blvd, San Francisco, CA 94110</span>
              </li>
              <li className="flex items-center gap-2.5">
                <Phone className="w-4 h-4 text-[#EA580C] shrink-0" />
                <span className="font-mono tabular-nums">+1 (415) 555-0199</span>
              </li>
              <li className="text-zinc-400 pl-6">hello@restaurantpro.com</li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold text-white mb-4">Explore</h3>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link to="/menu" className="text-zinc-400 hover:text-white transition-colors">
                  Full Menu
                </Link>
              </li>
              <li>
                <Link to="/reservations" className="text-zinc-400 hover:text-white transition-colors">
                  Book a Table
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-zinc-400 hover:text-white transition-colors">
                  Track Order
                </Link>
              </li>
              <li>
                <Link to="/login" className="text-zinc-400 hover:text-white transition-colors">
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-8 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500">
          <p>&copy; {new Date().getFullYear()} RestaurantPro Hospitality Group. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <a href="https://instagram.com" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              Instagram
            </a>
            <a href="https://x.com" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              X / Twitter
            </a>
            <a href="https://facebook.com" target="_blank" rel="noreferrer" className="hover:text-zinc-300 transition-colors">
              Facebook
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
}
