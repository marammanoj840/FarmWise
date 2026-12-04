import { useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { BrandLogo } from "@/components/shared/BrandLogo";
import { ThemeToggle } from "@/components/shared/ThemeToggle";
import { Button } from "@/components/ui/Button";
import { getHomePathForRole, useAuth } from "@/context/AuthContext";
import { useLocale } from "@/utils/i18n";
import type { SupportedLocale } from "@/types/api";

const NAV_ITEMS = [
  { to: "/", key: "navHome" },
  { to: "/crop-recommendations", key: "navCropIntelligence" },
  { to: "/marketplace", key: "navMarketplace" },
  { to: "/how-it-works", key: "navHowItWorks" },
  { to: "/about", key: "navAbout" },
];

export function PublicLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();
  const { locale, setLocale, t } = useLocale();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F1E8] text-[#17283D] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]">
      <header className="sticky top-0 z-40 border-b border-[#E5E1D8]/90 bg-[#F5F1E8]/92 backdrop-blur-md dark:border-[#2C415A]/90 dark:bg-[#0F1B2B]/92">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <BrandLogo />

          <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === "/"}
                className={({ isActive }) =>
                  `whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive
                      ? "bg-[#17283D] text-[#F5F1E8] dark:bg-[#263B53] dark:text-[#F5F1E8]"
                      : "text-[#667085] hover:bg-[#EFEAE0] hover:text-[#17283D] dark:text-[#A9B4C4] dark:hover:bg-[#17283D] dark:hover:text-[#F5F1E8]"
                  }`
                }
              >
                {t(item.key)}
              </NavLink>
            ))}
          </nav>

          <div className="hidden shrink-0 items-center gap-2 lg:flex xl:gap-2.5">
            <select
              aria-label="Select language"
              value={locale}
              onChange={(e) => setLocale(e.target.value as SupportedLocale)}
              className="h-10 rounded-xl border border-[#E5E1D8] bg-white px-2.5 py-0 text-xs font-semibold leading-normal text-[#17283D] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]"
            >
              <option value="en">EN (INR ₹)</option>
              <option value="te">తెలుగు (TE)</option>
              <option value="hi">हिन्दी (HI)</option>
            </select>
            <ThemeToggle />
            {isAuthenticated && user ? (
              <Link to={getHomePathForRole(user.primaryRole)}>
                <Button size="sm" variant="accent" className="min-h-10">
                  Open {user.primaryRole.replace(/_/g, " ").toLowerCase()} portal
                </Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="ghost" size="sm" className="min-h-10">
                    {t("login")}
                  </Button>
                </Link>
                <Link to="/register">
                  <Button variant="accent" size="sm" className="min-h-10">
                    {t("register")}
                  </Button>
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center gap-2 lg:hidden">
            <ThemeToggle />
            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label="Toggle menu"
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E5E1D8] bg-white text-[#17283D] dark:border-[#2C415A] dark:bg-[#17283D] dark:text-[#F5F1E8]"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#E5E1D8] bg-white px-4 py-4 dark:border-[#2C415A] dark:bg-[#17283D] lg:hidden">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#667085] dark:text-[#A9B4C4]">Language</span>
              <select
                aria-label="Select mobile language"
                value={locale}
                onChange={(e) => setLocale(e.target.value as SupportedLocale)}
                className="h-9 rounded-lg border border-[#E5E1D8] bg-[#F5F1E8] px-2.5 text-xs font-semibold text-[#17283D] dark:border-[#2C415A] dark:bg-[#263B53] dark:text-[#F5F1E8]"
              >
                <option value="en">EN (INR ₹)</option>
                <option value="te">తెలుగు (TE)</option>
                <option value="hi">हिन्दी (HI)</option>
              </select>
            </div>
            <nav className="flex flex-col gap-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === "/"}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `rounded-xl px-3.5 py-2.5 text-sm font-medium ${
                      isActive
                        ? "bg-[#17283D] text-white dark:bg-[#263B53]"
                        : "text-[#667085] dark:text-[#A9B4C4]"
                    }`
                  }
                >
                  {t(item.key)}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-[#E5E1D8] pt-4 dark:border-[#2C415A]">
              {isAuthenticated && user ? (
                <Link to={getHomePathForRole(user.primaryRole)} onClick={() => setMobileOpen(false)}>
                  <Button variant="accent" className="w-full">
                    Go to Portal
                  </Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileOpen(false)}>
                    <Button variant="outline" className="w-full">
                      {t("login")}
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileOpen(false)}>
                    <Button variant="accent" className="w-full">
                      {t("register")}
                    </Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#263B53] bg-[#17283D] text-[#F5F1E8]">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 md:grid-cols-4 lg:px-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-[#F18B45]" />
              <span className="font-display text-xl font-extrabold text-white">FarmWise</span>
            </div>
            <p className="text-sm leading-relaxed text-[#CBD4E0]">
              Smarter Farming. Better Futures. Integrated agricultural intelligence, climate guidance, and direct farm
              commerce starting in Telangana, expanding Pan-India.
            </p>
            <p className="text-xs font-medium text-[#A8B99B]">Default Currency: INR (₹) • Multilingual Ready</p>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#F18B45]">Platform</h4>
            <ul className="space-y-2 text-sm text-[#CBD4E0]">
              <li><Link to="/crop-recommendations" className="hover:text-white">Crop Intelligence</Link></li>
              <li><Link to="/dashboard" className="hover:text-white">Farmer Dashboard</Link></li>
              <li><Link to="/marketplace" className="hover:text-white">Marketplace</Link></li>
              <li><Link to="/seller/products" className="hover:text-white">Seller Products</Link></li>
              <li><Link to="/seller/orders" className="hover:text-white">Seller Orders</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#F18B45]">Company & Support</h4>
            <ul className="space-y-2 text-sm text-[#CBD4E0]">
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/resources" className="hover:text-white">Farmer Resources</Link></li>
              <li><Link to="/faq" className="hover:text-white">Frequently Asked Questions</Link></li>
              <li><Link to="/about" className="hover:text-white">About FarmWise</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Us</Link></li>
            </ul>
          </div>
          <div>
            <h4 className="mb-3 text-xs font-bold uppercase tracking-widest text-[#F18B45]">Legal & Access</h4>
            <ul className="space-y-2 text-sm text-[#CBD4E0]">
              <li><Link to="/login" className="hover:text-white">Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Get Started</Link></li>
              <li><Link to="/privacy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#263B53] px-4 py-5 text-center text-xs text-[#9BA7B8]">
          © {new Date().getFullYear()} FarmWise Agricultural Technology Platform. Smarter Farming. Better Futures.
        </div>
      </footer>
    </div>
  );
}
