import React, { useState, useRef, useEffect } from "react";
import { Link } from "react-router-dom";
import { LogOut, User, ChevronDown, Menu, Key, Sun, Moon, HelpCircle } from "lucide-react";
import { logout } from "../../auth/api";
import { useTheme } from "../../../shared/hooks/useTheme";
import { useAuth } from "../../../shared/hooks/useAuth";
import { IconButton, cn } from "../../../ui";
import UserAvatar from "../../../shared/components/UserAvatar";
import Breadcrumb from "./Breadcrumb";

const MenuLink = ({ to, icon: Icon, children, onClick }) => (
  <Link to={to} onClick={onClick} className="flex items-center gap-2.5 rounded-control px-3 py-2 text-sm text-ink transition hover:bg-subtle">
    <Icon size={16} className="text-muted" /> {children}
  </Link>
);

const Header = ({ toggleSidebarDesktop, toggleSidebarMobile, onStartTour }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { theme, toggleTheme } = useTheme();
  const { user } = useAuth();
  const name = user?.name || "Pengguna";

  useEffect(() => {
    const onDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, []);

  const handleMenu = () => (window.innerWidth < 768 ? toggleSidebarMobile() : toggleSidebarDesktop());

  return (
    <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-3 border-b border-line bg-surface/85 px-4 backdrop-blur md:px-6">
      <div className="flex min-w-0 items-center gap-2">
        <IconButton icon={Menu} label="Menu" size={19} onClick={handleMenu} />
        <Breadcrumb />
      </div>

      <div className="flex items-center gap-1.5">
        {onStartTour && <IconButton icon={HelpCircle} label="Panduan penggunaan" size={18} onClick={onStartTour} data-tour="help" />}
        <IconButton
          icon={theme === "dark" ? Sun : Moon}
          label={theme === "dark" ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          size={18}
          onClick={toggleTheme}
        />

        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            data-tour="account"
            className="flex items-center gap-2.5 rounded-control py-1 pl-1 pr-2 transition hover:bg-subtle"
          >
            <UserAvatar user={user} size={30} />
            <span className="hidden max-w-[10rem] truncate text-sm font-medium text-ink sm:block">{name}</span>
            <ChevronDown size={14} className={cn("hidden text-faint transition-transform sm:block", open && "rotate-180")} />
          </button>

          {open && (
            <div className="absolute right-0 mt-2 w-56 animate-pop-in rounded-card border border-line bg-surface p-1.5 shadow-pop">
              <div className="mb-1 border-b border-line px-3 pb-2.5 pt-1.5">
                <p className="truncate text-sm font-semibold text-ink">{name}</p>
                {user?.email && <p className="truncate text-xs text-muted">{user.email}</p>}
              </div>
              <MenuLink to="/profile" icon={User} onClick={() => setOpen(false)}>
                Profil saya
              </MenuLink>
              <MenuLink to="/change-password" icon={Key} onClick={() => setOpen(false)}>
                {user?.has_password === false ? "Buat password" : "Ganti password"}
              </MenuLink>
              <div className="my-1 border-t border-line" />
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  logout().then(() => (window.location.href = "/login"));
                }}
                className="flex w-full items-center gap-2.5 rounded-control px-3 py-2 text-sm font-medium text-bad transition hover:bg-bad-soft"
              >
                <LogOut size={16} /> Keluar
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
