import { useState, type ReactNode } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import {
  BarChart3,
  Bell,
  Bot,
  Briefcase,
  Calendar,
  CalendarCheck,
  CloudSun,
  Compass,
  FileSpreadsheet,
  HelpCircle,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Package,
  Shield,
  ShoppingBag,
  Sprout,
  Store,
  StoreIcon,
  TrendingUp,
  Truck,
  UserCircle,
  Users,
  Wheat,
  X,
} from "lucide-react";
import { notificationApi } from "@/api/services";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { useAuth } from "@/context/AuthContext";
import { useLocale } from "@/utils/i18n";
import type { SupportedLocale, UserRole } from "@/types/api";

interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  roles?: UserRole[];
}

const PORTAL_NAV: NavItem[] = [
  { to: "/dashboard", label: "Farm Dashboard", icon: <LayoutDashboard className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/crop-recommendations", label: "Crop Intelligence", icon: <Compass className="h-4 w-4" />, roles: ["FARMER", "EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/marketplace", label: "Marketplace", icon: <ShoppingBag className="h-4 w-4" /> },
  { to: "/seller/products", label: "Seller Products", icon: <Package className="h-4 w-4" />, roles: ["FARMER", "SUPPLIER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/seller/orders", label: "Seller Orders", icon: <Truck className="h-4 w-4" />, roles: ["FARMER", "SUPPLIER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/farmer/store", label: "Storefront & Payouts", icon: <StoreIcon className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/calendar", label: "Crop Calendar & Labor", icon: <Calendar className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/farms", label: "My Farms", icon: <MapPin className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/crops", label: "Crops & Harvests", icon: <Sprout className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/cultivation", label: "Cultivation", icon: <CalendarCheck className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/inventory", label: "Inventory", icon: <Package className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/finance", label: "Finance & P&L", icon: <IndianRupee className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/reports", label: "Reports (PDF/CSV)", icon: <FileSpreadsheet className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/weather", label: "Weather & Climate", icon: <CloudSun className="h-4 w-4" />, roles: ["FARMER", "EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/soil-intelligence", label: "Soil & Field Health", icon: <Sprout className="h-4 w-4" />, roles: ["FARMER", "EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/crop-doctor", label: "Crop Symptom Advisor", icon: <Bot className="h-4 w-4" />, roles: ["FARMER", "EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/assistant", label: "AI Assistant", icon: <Bot className="h-4 w-4" />, roles: ["FARMER", "EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/produce", label: "My Produce Lots", icon: <Wheat className="h-4 w-4" />, roles: ["FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/market-prices", label: "Mandi Prices", icon: <TrendingUp className="h-4 w-4" /> },
  { to: "/app/experts", label: "Expert Advisory", icon: <Users className="h-4 w-4" /> },
  { to: "/app/expert", label: "Expert Workspace", icon: <Users className="h-4 w-4" />, roles: ["EXPERT", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/supplier", label: "Supplier Portal", icon: <Store className="h-4 w-4" />, roles: ["SUPPLIER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/buyer", label: "Buyer Portal", icon: <ShoppingBag className="h-4 w-4" />, roles: ["BUYER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/wholesale", label: "Wholesale B2B", icon: <Briefcase className="h-4 w-4" />, roles: ["WHOLESALE_BUYER", "BUYER", "FARMER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/delivery", label: "Delivery Portal", icon: <Truck className="h-4 w-4" />, roles: ["DELIVERY_PARTNER", "ADMIN", "SUPER_ADMIN"] },
  { to: "/app/support", label: "Support & Disputes", icon: <HelpCircle className="h-4 w-4" /> },
  { to: "/app/admin", label: "Admin Overview", icon: <Shield className="h-4 w-4" />, roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/app/admin/users", label: "Users & Verifications", icon: <Users className="h-4 w-4" />, roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/app/admin/moderation", label: "Moderation & Ops", icon: <BarChart3 className="h-4 w-4" />, roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/app/admin/audit-logs", label: "Audit & Health", icon: <Shield className="h-4 w-4" />, roles: ["ADMIN", "SUPER_ADMIN"] },
  { to: "/app/notifications", label: "Notifications", icon: <Bell className="h-4 w-4" /> },
  { to: "/app/profile", label: "Profile & Settings", icon: <UserCircle className="h-4 w-4" /> },
];

export function PortalLayout() {
  const { user, logout, hasRole } = useAuth();
  const { locale, setLocale } = useLocale();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const navigate = useNavigate();

  const { data: unread } = useQuery({
    queryKey: ["notifications", "unread-count"],
    queryFn: notificationApi.unreadCount,
    refetchInterval: 30000,
  });

  const visibleLinks = PORTAL_NAV.filter((item) => !item.roles || hasRole(...item.roles));

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  const navContent = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-[#E5E1D8] px-4 py-3.5 dark:border-[#2C415A]">
        <BrandLogo to="/" />
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="rounded-lg p-1.5 text-[#17283D] dark:text-[#F5F1E8] lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {visibleLinks.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === "/app/admin" || item.to === "/dashboard" || item.to === "/app/farmer"}
            onClick={() => setSidebarOpen(false)}
            className={({ isActive }) =>
              `flex items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                isActive
                  ? "bg-[#17283D] text-[#F5F1E8] shadow-xs dark:bg-[#F18B45] dark:text-[#17283D]"
                  : "text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              }`
            }
          >
            <span className="flex items-center gap-2.5">
              {item.icon}
              <span>{item.label}</span>
            </span>
            {item.to === "/app/notifications" && unread && unread.unreadCount > 0 ? (
              <span className="rounded-full bg-[#F18B45] px-2 py-0.5 text-[10px] font-bold text-[#17283D]">
                {unread.unreadCount}
              </span>
            ) : null}
          </NavLink>
        ))}
      </div>

      <div className="border-t border-[#E5E1D8] p-3 dark:border-[#2C415A]">
        <div className="mb-2.5 rounded-xl bg-[#EFEAE0] p-3 dark:bg-[#263B53]">
          <p className="truncate text-sm font-semibold text-[#17283D] dark:text-[#F5F1E8]">{user?.fullName}</p>
          <p className="truncate text-xs text-[#667085] dark:text-[#A9B4C4]">
            {user?.primaryRole} • {user?.email}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E5E1D8] py-2.5 text-sm font-semibold text-[#C94A4A] transition hover:bg-red-50 dark:border-[#2C415A] dark:text-red-300 dark:hover:bg-red-950/30"
        >
          <LogOut className="h-4 w-4" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F5F1E8] text-[#17283D] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]">
      <aside className="hidden w-68 shrink-0 border-r border-[#E5E1D8] bg-white dark:border-[#2C415A] dark:bg-[#17283D] lg:block">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {sidebarOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="fixed inset-0 bg-[#17283D]/55" onClick={() => setSidebarOpen(false)} />
          <aside className="relative z-10 w-72 bg-white shadow-2xl dark:bg-[#17283D]">
            {navContent}
          </aside>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#E5E1D8] bg-[#F5F1E8]/95 px-4 py-3 backdrop-blur-md dark:border-[#2C415A] dark:bg-[#0F1B2B]/95 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E1D8] bg-white text-[#17283D] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="hidden sm:block">
              <p className="text-xs font-bold uppercase tracking-widest text-[#667085] dark:text-[#A9B4C4]">
                FarmWise <span className="text-[#F18B45]">{user?.primaryRole}</span> Workspace
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <select
              aria-label="Portal language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="h-9 rounded-xl border border-[#E5E1D8] bg-white px-2.5 py-1 text-xs font-semibold leading-tight text-[#17283D] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]"
            >
              <option value="en">EN</option>
              <option value="te">తెలుగు</option>
              <option value="hi">हिन्दी</option>
            </select>
            <div className="hidden items-center gap-1.5 xl:flex">
              <Link
                to="/dashboard"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              >
                Dashboard
              </Link>
              <Link
                to="/crop-recommendations"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              >
                Crop Intelligence
              </Link>
              <Link
                to="/marketplace"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              >
                Marketplace
              </Link>
              <Link
                to="/seller/products"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              >
                Products
              </Link>
              <Link
                to="/seller/orders"
                className="rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#263B53] dark:hover:text-[#F5F1E8]"
              >
                Orders
              </Link>
            </div>
            <Link
              to="/"
              className="hidden rounded-xl border border-[#E5E1D8] bg-white px-3 py-2 text-xs font-semibold text-[#17283D] hover:bg-[#EFEAE0] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8] dark:hover:bg-[#263B53] sm:inline-flex"
            >
              Home
            </Link>
            <Link
              to="/app/notifications"
              className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#E5E1D8] bg-white text-[#17283D] hover:bg-[#EFEAE0] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]"
              aria-label="Notifications"
            >
              <Bell className="h-4 w-4" />
              {unread && unread.unreadCount > 0 ? (
                <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#F18B45] px-1 text-[10px] font-bold text-[#17283D]">
                  {unread.unreadCount}
                </span>
              ) : null}
            </Link>
            <ThemeToggle />
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">
          {user?.mustChangePassword && (
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
              <p className="font-semibold">
                Security action required: update your temporary initial password before continuing administrative operations.
              </p>
              <Link
                to="/app/profile"
                className="font-bold text-[#17283D] underline hover:text-[#F18B45] dark:text-[#F18B45]"
              >
                Change Password Now -&gt;
              </Link>
            </div>
          )}
          <Outlet />
        </main>
      </div>
    </div>
  );
}
