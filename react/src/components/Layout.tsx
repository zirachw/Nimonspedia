import type { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

interface LayoutProps {
  children: ReactNode;
  showNavbar?: boolean;
  showFooter?: boolean;
  fullScreen?: boolean;
}

export default function Layout({ children, showNavbar = true, showFooter = true, fullScreen = false }: LayoutProps) {
  return (
    <div className={fullScreen ? "h-screen flex flex-col overflow-hidden" : "min-h-screen flex flex-col"}>
      {showNavbar && <Navbar />}
      <main className={`${fullScreen ? 'flex-1 overflow-hidden' : 'flex-1'} ${fullScreen ? 'bg-white' : 'bg-bg'}`}>
        {fullScreen ? (
          children
        ) : (
          <div className="main-content">
            {children}
          </div>
        )}
      </main>
      {showFooter && <Footer />}
    </div>
  );
}
