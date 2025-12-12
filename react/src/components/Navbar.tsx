import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, featureFlags, loading, logout } = useAuth();
  const [showNav, setShowNav] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);
  const navMenuRef = useRef<HTMLDivElement>(null);
  const hamburgerRef = useRef<HTMLButtonElement>(null);

  const isBuyer = user?.role === 'BUYER';
  const isSeller = user?.role === 'SELLER';
  const isAdmin = user?.role === 'ADMIN';

  const toggleNav = () => setShowNav(!showNav);

  const toggleDropdown = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowDropdown(!showDropdown);
  };

  const handleNavLinkClick = () => {
    if (window.innerWidth <= 700) {
      setShowNav(false);
      setShowDropdown(false);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        toggleButtonRef.current &&
        !dropdownRef.current.contains(e.target as Node) &&
        !toggleButtonRef.current.contains(e.target as Node)
      ) {
        setShowDropdown(false);
      }

      if (
        showNav &&
        navMenuRef.current &&
        hamburgerRef.current &&
        !navMenuRef.current.contains(e.target as Node) &&
        !hamburgerRef.current.contains(e.target as Node)
      ) {
        setShowNav(false);
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [showNav]);

  return (
    <>
      <a href="#main-content" className="absolute -top-10 left-0 bg-primary text-white px-2 py-2 no-underline z-100 focus:top-0">
        Skip to main content
      </a>
      <nav className="bg-white shadow-[0_2px_8px_rgba(0,0,0,0.1)] sticky top-0 z-1000">
        <div className="max-w-7xl mx-auto px-10 flex justify-between items-center h-16 max-[700px]:px-[15px] max-[700px]:h-14">
          <a href="/" className="text-2xl font-bold text-primary no-underline transition-opacity duration-300 hover:opacity-80 flex items-center gap-3 max-[700px]:text-xl">
            <img src="/assets/nimonspedia.png" alt="" className="w-12 h-12 object-contain shrink-0" />
            <span>Nimonspedia</span>
          </a>

          <button
            ref={hamburgerRef}
            className="hidden max-[700px]:block bg-transparent border-none text-[28px] cursor-pointer p-1 text-[#333]"
            onClick={toggleNav}
          >
            ☰
          </button>

          <div ref={navMenuRef} className={`flex items-center gap-5 ${showNav ? 'max-[700px]:flex' : 'max-[700px]:hidden'} max-[700px]:absolute max-[700px]:top-14 max-[700px]:left-0 max-[700px]:right-0 max-[700px]:bg-white max-[700px]:flex-col max-[700px]:items-stretch max-[700px]:gap-0 max-[700px]:py-2.5 max-[700px]:shadow-[0_4px_8px_rgba(0,0,0,0.1)]`}>
            {loading && (
              <>
                <div className="h-10 w-20 bg-gray-200 rounded-md animate-pulse"></div>
                <div className="h-10 w-20 bg-gray-200 rounded-md animate-pulse"></div>
                <div className="h-10 w-32 bg-gray-200 rounded-md animate-pulse"></div>
              </>
            )}

            {!loading && !user && (
              <>
                <a
                  href="/login"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Login
                </a>
                <a
                  href="/register"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Register
                </a>
              </>
            )}

            {!loading && isBuyer && (
              <>
                <a
                  href="/"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Home
                </a>
                {featureFlags?.auction_enabled && (
                  <Link
                    to="/auctions"
                    className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                    onClick={handleNavLinkClick}
                  >
                    Auction
                  </Link>
                )}
                {featureFlags?.chat_enabled && (
                  <Link
                    to="/chat"
                    className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                    onClick={handleNavLinkClick}
                  >
                    Chat
                  </Link>
                )}
                {featureFlags?.checkout_enabled && (
                  <a
                    href="/cart"
                    className="relative flex items-center gap-2 no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:justify-start max-[700px]:rounded-none"
                    onClick={handleNavLinkClick}
                  >
                    <span className="text-2xl">🛒</span>
                    <span className="absolute -top-1 -right-1 bg-[#f44336] text-white text-xs font-bold py-0.5 px-1.5 rounded-[10px] min-w-5 text-center hidden max-[700px]:top-2.5 max-[700px]:right-4">
                      0
                    </span>
                  </a>
                )}
                <div className="flex items-center gap-2 py-2 px-4 bg-bg rounded-md text-sm font-semibold text-[#333] cursor-pointer transition-all duration-300 hover:bg-border max-[700px]:mx-[15px] max-[700px]:justify-between">
                  <span className="text-lg">💰</span>
                  <span>Rp{(user.balance ?? 0).toLocaleString('id-ID')}</span>
                </div>
                <div className="relative max-[700px]:mx-[15px]">
                  <button
                    ref={toggleButtonRef}
                    className="flex items-center gap-2 py-2 px-4 bg-transparent border-2 border-border rounded-md cursor-pointer text-sm font-medium text-[#333] transition-all duration-300 hover:border-[#4caf50] hover:bg-bg max-[700px]:w-full max-[700px]:justify-between"
                    onClick={toggleDropdown}
                  >
                    <span className="text-lg">👤</span>
                    <span>User</span>
                  </button>
                  <div
                    ref={dropdownRef}
                    className={`${showDropdown ? 'block' : 'hidden'} absolute top-full right-0 mt-2 bg-white rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.15)] min-w-[180px] overflow-hidden max-[700px]:static max-[700px]:shadow-none max-[700px]:mt-2 max-[700px]:border max-[700px]:border-border`}
                  >
                    <a href="/profile" className="block py-3 px-4 no-underline text-[#333] text-sm transition-all duration-300 hover:bg-bg" onClick={handleNavLinkClick}>
                      Profile
                    </a>
                    <a href="/orders" className="block py-3 px-4 no-underline text-[#333] text-sm transition-all duration-300 hover:bg-bg" onClick={handleNavLinkClick}>
                      Order History
                    </a>
                    <div className="h-px bg-border my-1"></div>
                    <button
                      onClick={() => { handleNavLinkClick(); logout(); }}
                      className="w-full text-left bg-transparent border-none cursor-pointer py-3 px-4 text-sm text-[#333] transition-all duration-300 hover:bg-bg"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </>
            )}

            {!loading && isSeller && (
              <>
                <a
                  href="/seller/dashboard"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Dashboard
                </a>
                <a
                  href="/seller/products"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Products
                </a>
                <a
                  href="/seller/orders"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Orders
                </a>
                {featureFlags?.auction_enabled && (
                  <Link
                    to="/auctions"
                    className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                    onClick={handleNavLinkClick}
                  >
                    Auction
                  </Link>
                )}
                {featureFlags?.chat_enabled && (
                  <Link
                    to="/chat"
                    className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                    onClick={handleNavLinkClick}
                  >
                    Chat
                  </Link>
                )}
                <div className="flex items-center gap-2 py-2 px-4 bg-bg rounded-md text-sm font-semibold text-[#333] max-[700px]:mx-[15px] max-[700px]:justify-between">
                  <span className="text-lg">💰</span>
                  <span>Rp{(user.balance ?? 0).toLocaleString('id-ID')}</span>
                </div>
                <div className="relative max-[700px]:mx-[15px]">
                  <button
                    ref={toggleButtonRef}
                    className="flex items-center gap-2 py-2 px-4 bg-transparent border-2 border-border rounded-md cursor-pointer text-sm font-medium text-[#333] transition-all duration-300 hover:border-[#4caf50] hover:bg-bg max-[700px]:w-full max-[700px]:justify-between"
                    onClick={toggleDropdown}
                  >
                    {user.store_logo ? (
                      <img
                        src={user.store_logo}
                        alt="Store logo"
                        className="w-8 h-8 rounded-full object-cover"
                        onError={(e) => {
                          e.currentTarget.onerror = null;
                          e.currentTarget.src = '/assets/logo-placeholder.png';
                        }}
                      />
                    ) : (
                      <span className="text-lg">🏪</span>
                    )}
                    <span>My Store</span>
                  </button>
                  <div
                    ref={dropdownRef}
                    className={`${showDropdown ? 'block' : 'hidden'} absolute top-full right-0 mt-2 bg-white rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.15)] min-w-[180px] overflow-hidden max-[700px]:static max-[700px]:shadow-none max-[700px]:mt-2 max-[700px]:border max-[700px]:border-border`}
                  >
                    <a href="/seller/profile" className="block py-3 px-4 no-underline text-[#333] text-sm transition-all duration-300 hover:bg-bg" onClick={handleNavLinkClick}>
                      My Profile
                    </a>
                    <a href="/seller/profile#store" className="block py-3 px-4 no-underline text-[#333] text-sm transition-all duration-300 hover:bg-bg" onClick={handleNavLinkClick}>
                      Store Settings
                    </a>
                    <div className="h-px bg-border my-1"></div>
                    <button
                      onClick={() => { handleNavLinkClick(); logout(); }}
                      className="w-full text-left bg-transparent border-none cursor-pointer py-3 px-4 text-sm text-[#333] transition-all duration-300 hover:bg-bg"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </>
            )}

            {!loading && isAdmin && (
              <>
                <Link
                  to="/admin/dashboard"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Dashboard
                </Link>
                <Link
                  to="/admin/reviews"
                  className="no-underline text-[#333] text-base font-medium py-2 px-4 rounded-md transition-all duration-300 hover:bg-bg hover:text-[#4caf50] max-[700px]:py-3.5 max-[700px]:px-5 max-[700px]:rounded-none"
                  onClick={handleNavLinkClick}
                >
                  Reviews
                </Link>
                <div className="relative max-[700px]:mx-[15px]">
                  <button
                    ref={toggleButtonRef}
                    className="flex items-center gap-2 py-2 px-4 bg-transparent border-2 border-border rounded-md cursor-pointer text-sm font-medium text-[#333] transition-all duration-300 hover:border-[#4caf50] hover:bg-bg max-[700px]:w-full max-[700px]:justify-between"
                    onClick={toggleDropdown}
                  >
                    <span className="text-lg">⚙️</span>
                    <span>Admin</span>
                  </button>
                  <div
                    ref={dropdownRef}
                    className={`${showDropdown ? 'block' : 'hidden'} absolute top-full right-0 mt-2 bg-white rounded-md shadow-[0_4px_12px_rgba(0,0,0,0.15)] min-w-[180px] overflow-hidden max-[700px]:static max-[700px]:shadow-none max-[700px]:mt-2 max-[700px]:border max-[700px]:border-border`}
                  >
                    <button
                      onClick={() => { handleNavLinkClick(); logout(); }}
                      className="w-full text-left bg-transparent border-none cursor-pointer py-3 px-4 text-sm text-[#333] transition-all duration-300 hover:bg-bg"
                    >
                      Logout
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </nav>
    </>
  );
}
