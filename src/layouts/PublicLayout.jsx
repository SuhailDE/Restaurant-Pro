import { Outlet } from 'react-router-dom';
import CartDrawer from '../components/cart/CartDrawer.jsx';
import Footer from '../components/layout/Footer.jsx';
import Navbar from '../components/layout/Navbar.jsx';

export default function PublicLayout() {
  return (
    <div className="min-h-screen flex flex-col bg-[#FAFAF9] text-[#27272A]">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
    </div>
  );
}
