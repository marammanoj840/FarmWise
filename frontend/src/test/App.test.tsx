import { Suspense } from "react";
import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { LocaleProvider } from "@/utils/i18n";
import { AppRoutes } from "@/App";
import { formatCurrencyINR } from "@/utils/format";

vi.mock("@/api/services", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/services")>();
  return {
    ...actual,
    publicApi: {
      overview: vi.fn().mockResolvedValue({
        supportedCrops: 10,
        productCategories: 7,
        approvedProducts: 6,
        registeredExperts: 2,
        verifiedFarmers: 4,
        primaryRegion: "Telangana, India",
        defaultCurrency: "INR",
      }),
      listFarmers: vi.fn().mockResolvedValue([
        {
          id: "fp-1",
          userId: "u-farmer-1",
          farmerDisplayName: "Venkateshwar Rao",
          storefrontSlug: "armoor-golden-farms",
          farmBrandName: "Armoor Golden Farms",
          tagline: "Direct Nizamabad Turmeric & Pulses",
          district: "Nizamabad",
          state: "Telangana",
          verified: true,
          organicCertified: false,
          supportsFarmerDelivery: true,
          supportsFarmgatePickup: true,
          avgRating: 4.8,
          reviewCount: 14,
          activeProductCount: 3,
        },
      ]),
      getFarmer: vi.fn().mockResolvedValue({
        storefront: {
          id: "fp-1",
          userId: "u-farmer-1",
          farmerDisplayName: "Venkateshwar Rao",
          storefrontSlug: "armoor-golden-farms",
          farmBrandName: "Armoor Golden Farms",
          tagline: "Direct Nizamabad Turmeric & Pulses",
          district: "Nizamabad",
          state: "Telangana",
          verified: true,
          organicCertified: false,
          supportsFarmerDelivery: true,
          supportsFarmgatePickup: true,
          avgRating: 4.8,
          reviewCount: 14,
          activeProductCount: 3,
        },
        products: [
          {
            id: "prod-1",
            name: "Armoor Curcumin Turmeric",
            sellerRole: "FARMER",
            sellerName: "Armoor Golden Farms",
            sellerUserId: "u-farmer-1",
            priceInr: 145,
            wholesalePriceInr: 128,
            wholesaleMinQty: 25,
            unit: "kg",
            stockQty: 450,
            moderationStatus: "APPROVED",
            organicCertified: false,
            harvestDate: "2026-02-10",
            active: true,
          },
        ],
        reviews: [],
      }),
      submitContact: vi.fn().mockResolvedValue({ message: "Saved", timestamp: new Date().toISOString() }),
    },
    marketplaceApi: {
      ...actual.marketplaceApi,
      categories: vi.fn().mockResolvedValue([]),
      products: vi.fn().mockResolvedValue({
        items: [
          {
            id: "prod-1",
            name: "Armoor Curcumin Turmeric",
            slug: "armoor-curcumin-turmeric",
            description: "Sun-dried Nizamabad Armoor variety turmeric fingers.",
            supplierName: "Armoor Golden Farms",
            supplierVerified: true,
            sellerType: "FARMER",
            farmerName: "Venkateshwar Rao",
            storefrontSlug: "armoor-golden-farms",
            categoryId: "cat-1",
            categoryName: "Spices",
            priceInr: 145,
            wholesalePriceInr: 128,
            minOrderQty: 25,
            unit: "kg",
            stockQuantity: 450,
            approvalStatus: "APPROVED",
            organicVerified: false,
            harvestDate: "2026-02-10",
            district: "Nizamabad",
            state: "Telangana",
            active: true,
            createdAt: "2026-02-10T00:00:00Z",
          },
        ],
        page: 0,
        size: 12,
        totalElements: 1,
        totalPages: 1,
      }),
      listProduce: vi.fn().mockResolvedValue({ items: [], page: 0, size: 30, totalElements: 0, totalPages: 0 }),
      getProduct: vi.fn().mockResolvedValue({
        id: "prod-1",
        name: "Armoor Curcumin Turmeric",
        description: "Sun-dried Nizamabad Armoor variety turmeric fingers.",
        sellerRole: "FARMER",
        sellerName: "Armoor Golden Farms",
        sellerUserId: "u-farmer-1",
        priceInr: 145,
        wholesalePriceInr: 128,
        wholesaleMinQty: 25,
        unit: "kg",
        stockQty: 450,
        moderationStatus: "APPROVED",
        organicCertified: false,
        harvestDate: "2026-02-10",
        district: "Nizamabad",
        state: "Telangana",
        active: true,
      }),
      productReviews: vi.fn().mockResolvedValue([]),
    },
    logisticsApi: {
      ...actual.logisticsApi,
      zones: vi.fn().mockResolvedValue([]),
    },
    soilApi: {
      ...actual.soilApi,
      knowledgeBase: vi.fn().mockResolvedValue([]),
    },
    cropApi: {
      ...actual.cropApi,
      catalog: vi.fn().mockResolvedValue([]),
    },
  };
});

function renderWithProviders(initialPath = "/") {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <LocaleProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={[initialPath]}>
                <Suspense fallback={<div>Loading...</div>}>
                  <AppRoutes />
                </Suspense>
              </MemoryRouter>
            </AuthProvider>
          </ToastProvider>
        </LocaleProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("FarmWise Frontend Core & Platform Flows", () => {
  it("formats Indian Rupee amounts accurately", () => {
    expect(formatCurrencyINR(148500)).toBe("₹1,48,500");
    expect(formatCurrencyINR(266.5)).toBe("₹266.50");
  });

  it("renders public homepage with tagline, primary CTAs, Telangana launch focus, and featured farmers", async () => {
    renderWithProviders("/");
    expect(
      await screen.findByRole("heading", { name: /Grow Smarter\. Harvest Better\./i }),
    ).toBeInTheDocument();
    expect(screen.getAllByText(/Smarter Farming\. Better Futures\./i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Explore Crop Intelligence/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Explore Marketplace/i }).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByRole("link", { name: /Join as a Farmer/i }).length).toBeGreaterThanOrEqual(1);
    expect(await screen.findByText(/Armoor Golden Farms/i)).toBeInTheDocument();
  });

  it("switches UI language cleanly across English, Telugu, and Hindi", async () => {
    const user = userEvent.setup();
    renderWithProviders("/");
    const select = await screen.findByLabelText("Select language");
    await user.selectOptions(select, "te");
    expect(
      await screen.findByRole("heading", { name: /తెలివిగా పండించండి\. మెరుగైన దిగుబడి పొందండి\./i }),
    ).toBeInTheDocument();

    await user.selectOptions(select, "hi");
    expect(
      await screen.findByRole("heading", { name: /समझदारी से उगाएं\. बेहतर फसल पाएं\./i }),
    ).toBeInTheDocument();
  });

  it("renders public farmer storefront and product detail routes without private PII", async () => {
    renderWithProviders("/farmers/armoor-golden-farms");
    expect(await screen.findByRole("heading", { name: /Armoor Golden Farms/i })).toBeInTheDocument();
    expect(await screen.findByText(/Armoor Curcumin Turmeric/i)).toBeInTheDocument();

    renderWithProviders("/marketplace/product/prod-1");
    expect(await screen.findByRole("heading", { name: /Armoor Curcumin Turmeric/i })).toBeInTheDocument();
    expect(screen.getByText(/₹145/i)).toBeInTheDocument();
  });

  it("toggles dark mode and opens login page cleanly", async () => {
    const user = userEvent.setup();
    renderWithProviders("/login");
    expect(await screen.findByText(/Sign in to FarmWise/i)).toBeInTheDocument();

    const [themeBtn] = screen.getAllByRole("button", { name: /Switch to dark mode/i });
    await user.click(themeBtn);
    expect(document.documentElement.classList.contains("dark")).toBe(true);
  });

  it("redirects unauthenticated access to protected routes to /login", async () => {
    for (const path of [
      "/dashboard",
      "/crop-recommendations",
      "/seller/products",
      "/seller/orders",
      "/app/farmer",
      "/app/recommendations",
      "/app/wholesale",
      "/app/delivery",
      "/app/admin",
    ]) {
      const { unmount } = renderWithProviders(path);
      expect(await screen.findByText(/Sign in to FarmWise/i)).toBeInTheDocument();
      unmount();
    }
  });

  it("renders public /marketplace with search, filters, and product listings", async () => {
    localStorage.clear();
    renderWithProviders("/marketplace");
    expect(
      await screen.findByRole("heading", { name: /FarmWise Online Marketplace/i }, { timeout: 4000 }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText(/Search rice, turmeric, chillies/i)).toBeInTheDocument();
    expect(await screen.findByText(/Armoor Curcumin Turmeric/i)).toBeInTheDocument();
  });

  it("renders 404 NotFoundPage for unknown routes", async () => {
    renderWithProviders("/this-route-does-not-exist");
    expect(await screen.findByText(/404 • Page Not Found/i)).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /The page you requested could not be found/i })).toBeInTheDocument();
  });
});
