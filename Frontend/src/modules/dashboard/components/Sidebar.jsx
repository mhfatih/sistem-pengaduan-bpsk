import React, { useEffect, useState, useCallback } from "react";
import { NavLink, useLocation } from "react-router-dom";
import { ChevronDown, HelpCircle, Landmark, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { getNavigation } from "../../menu/api";
import { useAppConfig } from "../../../shared/hooks/useAppConfig";
import { useAuth } from "../../../shared/hooks/useAuth";
import { ICONS } from "../../../shared/constants/icons";
import { cn } from "../../../ui";

// Pencocokan URL menu: sama persis atau berada di bawah path menu tersebut.
const isUrlActive = (moduleUrl, currentPath) => {
  if (!moduleUrl || moduleUrl === "#") return false;
  if (moduleUrl === "/") return currentPath === "/";
  return currentPath === moduleUrl || currentPath.startsWith(`${moduleUrl}/`);
};

const hasActiveChild = (item, currentPath) =>
  (item.children || []).some((child) => isUrlActive(child.module_url, currentPath) || hasActiveChild(child, currentPath));

// Hanya menu yang boleh dibaca (permission `<kode>.read`) atau punya anak yang boleh dibaca yang ditampilkan.
const filterByPermission = (menuList, permissions) =>
  menuList
    .map((menu) => {
      const children = menu.children?.length ? filterByPermission(menu.children, permissions) : [];
      const required = menu.module_code ? `${menu.module_code}.read` : null;
      const allowed = !required || menu.module_code === "dashboard" || menu.module_url === "/" || permissions.includes(required);
      return allowed || children.length > 0 ? { ...menu, children } : null;
    })
    .filter(Boolean);

const MenuIcon = ({ name, className }) => {
  const Icon = (name && ICONS[name]) || HelpCircle;
  return <Icon size={18} className={cn("shrink-0", className)} />;
};

const Sidebar = ({ isCollapsed, setIsCollapsed, isMobileOpen, closeMobileSidebar }) => {
  const [menus, setMenus] = useState([]);
  const [openMenus, setOpenMenus] = useState({});
  const location = useLocation();
  const { config, logoUrl } = useAppConfig();
  const { permissions } = useAuth();

  const loadMenus = useCallback(async () => {
    try {
      const navRes = await getNavigation().catch(() => ({ data: [] }));
      const allowed = filterByPermission(navRes?.data || [], permissions);
      setMenus(allowed);

      // Buka otomatis induk menu yang anaknya sedang aktif.
      const opened = {};
      const walk = (list) =>
        list.forEach((item) => {
          if (item.children?.length) {
            if (hasActiveChild(item, location.pathname)) opened[item.id] = true;
            walk(item.children);
          }
        });
      walk(allowed);
      setOpenMenus((prev) => ({ ...prev, ...opened }));
    } catch (err) {
      console.error("Gagal memuat menu navigasi:", err);
    }
  }, [location.pathname, permissions]);

  useEffect(() => {
    loadMenus();
    window.addEventListener("navigation-updated", loadMenus);
    return () => window.removeEventListener("navigation-updated", loadMenus);
  }, [loadMenus]);

  const toggleMenu = (id) => setOpenMenus((prev) => ({ ...prev, [id]: !prev[id] }));

  const itemBase = "group flex h-9 w-full items-center gap-3 rounded-control px-3 text-sm font-medium transition";
  const itemState = (active) => (active ? "bg-white/15 text-white dark:bg-accent-soft dark:text-accent-ink" : "text-slate-300 hover:bg-white/10 hover:text-white dark:text-muted dark:hover:bg-subtle dark:hover:text-ink");

  const renderItem = (menu, level = 0) => {
    const hasChildren = menu.children?.length > 0;
    const isOpen = !!openMenus[menu.id];
    const selfActive = isUrlActive(menu.module_url, location.pathname);
    const branchActive = hasChildren && hasActiveChild(menu, location.pathname);

    if (hasChildren) {
      return (
        <div key={menu.id}>
          <button
            type="button"
            onClick={() => (isCollapsed ? setIsCollapsed(false) || toggleMenu(menu.id) : toggleMenu(menu.id))}
            title={isCollapsed ? menu.module_label : undefined}
            className={cn(itemBase, isCollapsed && "justify-center px-0", itemState(branchActive && isCollapsed))}
          >
            <MenuIcon name={menu.module_icon} className={branchActive ? "text-white dark:text-accent" : undefined} />
            {!isCollapsed && (
              <>
                <span className={cn("flex-1 truncate text-left", branchActive && "text-white dark:text-ink")}>{menu.module_label}</span>
                <ChevronDown size={15} className={cn("shrink-0 text-slate-400 dark:text-faint transition-transform duration-200", isOpen && "rotate-180")} />
              </>
            )}
          </button>
          {!isCollapsed && (
            <div className={cn("grid transition-all duration-200 ease-out", isOpen ? "mt-0.5 grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0")}>
              <div className="overflow-hidden">
                <div className="ml-[22px] space-y-0.5 border-l border-white/15 dark:border-line pl-2">{menu.children.map((child) => renderItem(child, level + 1))}</div>
              </div>
            </div>
          )}
        </div>
      );
    }

    return (
      <NavLink
        key={menu.id}
        to={menu.module_url || "#"}
        onClick={closeMobileSidebar}
        title={isCollapsed ? menu.module_label : undefined}
        className={cn(itemBase, isCollapsed && "justify-center px-0", itemState(selfActive))}
      >
        <MenuIcon name={menu.module_icon} className={selfActive ? "text-white dark:text-accent" : undefined} />
        {!isCollapsed && <span className="truncate">{menu.module_label}</span>}
      </NavLink>
    );
  };

  return (
    <>
      {isMobileOpen && <div className="fixed inset-0 z-40 bg-slate-950/50 backdrop-blur-[2px] md:hidden animate-fade-in" onClick={closeMobileSidebar} />}

      <aside
        className={cn(
          "fixed bottom-0 left-0 top-0 z-40 flex shrink-0 flex-col border-r border-slate-800 bg-slate-900 dark:border-line dark:bg-surface transition-all duration-200 md:static",
          isCollapsed ? "w-[68px]" : "w-64",
          isMobileOpen ? "translate-x-0 shadow-pop" : "-translate-x-full md:translate-x-0"
        )}
      >
        <div className={cn("flex h-14 shrink-0 items-center gap-3 border-b border-white/10 dark:border-line px-4", isCollapsed && "justify-center px-0")}>
          {logoUrl ? (
            <img src={logoUrl} alt="Logo" className="h-8 w-8 shrink-0 object-contain" />
          ) : (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-control bg-accent text-on-accent">
              <Landmark size={16} />
            </span>
          )}
          {!isCollapsed && <span className="truncate text-sm font-semibold tracking-tight text-white dark:text-ink">{config?.name || "Panel Admin"}</span>}
        </div>

        <nav data-tour="sidebar" className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4">
          {!isCollapsed && <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400 dark:text-faint">Menu</p>}
          {menus.map((menu) => renderItem(menu))}
        </nav>

        <div className="shrink-0 space-y-2 border-t border-white/10 dark:border-line p-3">
          <button
            type="button"
            onClick={() => setIsCollapsed(!isCollapsed)}
            title={isCollapsed ? "Perluas menu" : "Ciutkan menu"}
            className={cn("hidden h-9 w-full items-center gap-3 rounded-control px-3 text-sm text-slate-300 transition hover:bg-white/10 hover:text-white dark:text-muted dark:hover:bg-subtle dark:hover:text-ink md:flex", isCollapsed && "justify-center px-0")}
          >
            {isCollapsed ? <PanelLeftOpen size={18} /> : <PanelLeftClose size={18} />}
            {!isCollapsed && <span>Ciutkan menu</span>}
          </button>
          {!isCollapsed && <p className="px-3 text-[11px] text-slate-400 dark:text-faint">v1.0.0 &middot; 2026</p>}
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
