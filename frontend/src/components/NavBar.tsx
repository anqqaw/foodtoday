import React from "react";
import { NavLink, useLocation } from "react-router-dom";
import { Shuffle, UtensilsCrossed, ShoppingCart, Settings } from "lucide-react";

const menuItems = [
  { icon: Shuffle, label: "Tänään", path: "/" },
  { icon: UtensilsCrossed, label: "Reseptit", path: "/dinners" },
  { icon: ShoppingCart, label: "Ostoslista", path: "/shoppinglist" },
  { icon: Settings, label: "Asetukset", path: "/settings" },
];

/** Bottom bar on phones, side rail on wider screens. */
const NavBar: React.FC = () => {
  const { pathname } = useLocation();

  return (
    <nav
      aria-label="Päävalikko"
      className="fixed inset-x-0 bottom-0 z-40 h-[var(--nav-height)] border-t border-line bg-page pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:h-auto md:w-24 md:border-t-0 md:border-r md:pb-0"
    >
      <ul className="mx-auto flex h-16 max-w-lg md:h-full md:flex-col md:justify-center md:gap-2">
        {menuItems.map(({ icon: Icon, label, path }) => {
          const isActive =
            pathname === path ||
            (path === "/" && pathname === "/today") ||
            (path === "/dinners" && pathname.startsWith("/dinner/"));
          return (
            <li key={path} className="flex-1 md:flex-none">
              <NavLink
                to={path}
                className={`flex h-full flex-col items-center justify-center gap-1 text-xs transition-colors md:h-20 ${isActive ? "font-semibold text-accent" : "font-medium text-muted hover:text-ink"
                  }`}
              >
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.5 : 1.8} aria-hidden />
                {label}
              </NavLink>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

export default NavBar;
