import React from 'react';
import { Outlet } from 'react-router-dom';
import NavBar from './NavBar';
import { ToastProvider } from '../context/ToastContext';
import { FavoritesProvider } from '../context/FavoritesContext';

const Layout: React.FC = () => (
  <ToastProvider>
    <FavoritesProvider>
      <main className="min-h-dvh pb-[var(--nav-height)] md:pl-24">
        <Outlet />
      </main>
      <NavBar />
    </FavoritesProvider>
  </ToastProvider>
);

export default Layout;
