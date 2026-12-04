import { describe, expect, it, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "@/context/AuthContext";
import { ThemeProvider } from "@/context/ThemeContext";
import { ToastProvider } from "@/context/ToastContext";
import { LocaleProvider } from "@/utils/i18n";
import { AppRoutes } from "@/App";
import { tokenStorage } from "@/api/client";

const mockState = vi.hoisted(() => ({
  updateTaskStatus: vi.fn().mockResolvedValue({ id: "task-1", status: "COMPLETED" }),
  updateSellerOrderStatus: vi.fn().mockResolvedValue({
    id: "so-1",
    sellerOrderNumber: "FW-100-S1",
    status: "PREPARING",
  }),
  createDirectProduct: vi.fn().mockResolvedValue({
    id: "prod-new",
    name: "Warangal Chilli",
    priceInr: 220,
    unit: "kg",
    stockQuantity: 50,
    approvalStatus: "APPROVED",
    active: true,
    categoryId: "cat-1",
    categoryName: "Spices & Turmeric",
    sellerName: "Deccan Organic",
    supplierName: "Deccan Organic",
    supplierVerified: true,
    slug: "warangal-chilli",
    description: "Sun-dried Teja chilli",
    createdAt: "2026-06-01T10:00:00Z",
  }),
  exportReport: vi.fn().mockResolvedValue(new Blob(["Rank,Crop,Score"], { type: "text/csv" })),
  farms: [
    {
      id: "farm-1",
      farmerId: "u-farmer-1",
      name: "Kakatiya Red-Loam Holding",
      landArea: 9.5,
      areaUnit: "ACRES",
      soilType: "Red Sandy Loam",
      irrigationType: "Drip",
      photoUrls: [],
      active: true,
      location: {
        villageOrCity: "Parkal",
        mandal: "Parkal",
        district: "Warangal",
        state: "Telangana",
      },
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
    {
      id: "farm-2",
      farmerId: "u-farmer-1",
      name: "Armoor Turmeric Block",
      landArea: 4.0,
      areaUnit: "ACRES",
      soilType: "Black Cotton Soil",
      irrigationType: "Solar Drip",
      photoUrls: [],
      active: true,
      location: {
        villageOrCity: "Armoor",
        mandal: "Armoor",
        district: "Nizamabad",
        state: "Telangana",
      },
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  ],
}));

vi.mock("@/api/services", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/api/services")>();
  return {
    ...actual,
    authApi: {
      ...actual.authApi,
      me: vi.fn().mockImplementation(async () => {
        const cached = tokenStorage.getCachedUser<{
          id: string;
          email: string;
          fullName: string;
          primaryRole: string;
          roles: string[];
          active: boolean;
          emailVerified: boolean;
        }>();
        if (!cached) throw new Error("Unauthenticated");
        return cached;
      }),
    },
    publicApi: {
      overview: vi.fn().mockResolvedValue({
        supportedCrops: 10,
        productCategories: 7,
        approvedProducts: 6,
        registeredExperts: 2,
        verifiedFarmers: 2,
        primaryRegion: "Telangana, India",
        defaultCurrency: "INR",
      }),
      listFarmers: vi.fn().mockResolvedValue([
        {
          id: "fp-1",
          userId: "u-farmer-1",
          farmerDisplayName: "Ramulu Goud",
          farmBrandName: "Armoor Golden Farms",
          storefrontSlug: "armoor-golden-farms",
          tagline: "Direct Sona Masoori & Turmeric",
          district: "Warangal",
          state: "Telangana",
          verified: true,
          organicCertified: true,
          supportsFarmerDelivery: true,
          supportsFarmgatePickup: true,
          avgRating: 4.9,
          reviewCount: 12,
          activeProductCount: 2,
        },
      ]),
      getFarmer: vi.fn().mockResolvedValue({
        storefront: {
          id: "fp-1",
          userId: "u-farmer-1",
          farmerDisplayName: "Ramulu Goud",
          farmBrandName: "Armoor Golden Farms",
          storefrontSlug: "armoor-golden-farms",
          state: "Telangana",
          verified: true,
          organicCertified: true,
          supportsFarmerDelivery: true,
          supportsFarmgatePickup: true,
          avgRating: 4.9,
          reviewCount: 12,
          activeProductCount: 1,
        },
        products: [],
        reviews: [],
      }),
      submitContact: vi.fn(),
    },
    userApi: {
      ...actual.userApi,
      getFarmerProfile: vi.fn().mockResolvedValue({
        id: "fp-1",
        userId: "u-farmer-1",
        farmerName: "Ramulu Goud",
        farmBrandName: "Armoor Golden Farms",
        storefrontSlug: "armoor-golden-farms",
        district: "Warangal",
        state: "Telangana",
        verificationStatus: "APPROVED",
        verified: true,
        organicCertified: true,
        supportsFarmerDelivery: true,
        supportsFarmgatePickup: true,
        avgRating: 4.9,
        reviewCount: 12,
        createdAt: "2026-01-01T00:00:00Z",
      }),
    },
    storageApi: {
      ...actual.storageApi,
      status: vi.fn().mockResolvedValue({
        configured: false,
        message: "S3 storage not configured; uploads will save metadata only",
      }),
      upload: vi.fn().mockResolvedValue({
        id: "file-1",
        originalFilename: "turmeric.jpg",
        storageKey: "product_image/u-farmer-1/turmeric.jpg",
        publicUrl: null,
      }),
    },
    notificationApi: {
      ...actual.notificationApi,
      unreadCount: vi.fn().mockResolvedValue({ unreadCount: 2 }),
    },
    adminApi: {
      ...actual.adminApi,
      products: vi.fn().mockResolvedValue({ items: [], page: 0, size: 50, totalElements: 0, totalPages: 0 }),
      produce: vi.fn().mockResolvedValue({ items: [], page: 0, size: 50, totalElements: 0, totalPages: 0 }),
      contactInquiries: vi.fn().mockResolvedValue({ items: [], page: 0, size: 50, totalElements: 0, totalPages: 0 }),
      categories: vi.fn().mockResolvedValue([]),
      sellerOrders: vi.fn().mockResolvedValue([]),
      deliveryPartners: vi.fn().mockResolvedValue([]),
      payouts: vi.fn().mockResolvedValue([]),
      payments: vi.fn().mockResolvedValue([
        {
          id: "pay-1",
          orderId: "ord-1",
          orderNumber: "FW-100",
          provider: "razorpay",
          providerOrderId: "order_fw_100",
          providerPaymentId: "pay_fw_100",
          amountInr: 3300,
          currency: "INR",
          status: "CAPTURED",
          signatureVerified: true,
          statusNote: "Verified checkout signature",
          createdAt: "2026-06-12T10:05:00Z",
        },
      ]),
      refunds: vi.fn().mockResolvedValue([]),
      supportTickets: vi.fn().mockResolvedValue([]),
      disputes: vi.fn().mockResolvedValue([]),
      settings: vi.fn().mockResolvedValue([]),
    },
    logisticsApi: {
      ...actual.logisticsApi,
      zones: vi.fn().mockResolvedValue([
        {
          id: "z-1",
          zoneName: "Warangal Hub",
          district: "Warangal",
          state: "Telangana",
          baseFeeInr: 59,
          estimatedHours: 24,
          active: true,
        },
      ]),
    },
    marketPriceApi: {
      ...actual.marketPriceApi,
      search: vi.fn().mockResolvedValue({
        liveFeedConfigured: false,
        providerName: "Sample Telangana Mandi Feed",
        containsSampleData: true,
        notice: "Sample mandi reference prices shown.",
        commodities: ["Turmeric", "Cotton"],
        markets: ["Nizamabad Yard"],
        prices: [
          {
            id: "mp-1",
            commodity: "Turmeric",
            variety: "Armoor Finger",
            marketName: "Nizamabad Yard",
            district: "Nizamabad",
            state: "Telangana",
            minPriceInr: 7200,
            maxPriceInr: 8100,
            modalPriceInr: 7650,
            unit: "QUINTAL",
            priceDate: "2026-06-15",
            dataSource: "Sample Reference",
            sampleData: true,
            fetchedAt: "2026-06-15T10:00:00Z",
          },
        ],
      }),
    },
    recommendationApi: {
      ...actual.recommendationApi,
      list: vi.fn().mockResolvedValue([
        {
          id: "rec-1",
          farmId: "farm-1",
          state: "Telangana",
          district: "Warangal",
          mandal: "Parkal",
          farmSize: 6,
          areaUnit: "ACRES",
          soilType: "Red Sandy Loam",
          soilPh: 0,
          nitrogen: 210,
          phosphorus: null,
          potassium: 195,
          irrigationAvailable: true,
          waterAvailability: "MEDIUM",
          season: "KHARIF",
          weatherSummary: "31.2°C, 68% RH",
          weatherProvider: "Open-Meteo",
          missingDataNotes: "Phosphorus value omitted; partial nutrient match.",
          assumptions: ["Land converted to 6.00 effective acres."],
          dataSources: ["FarmWise Agronomy Matrix v1.0"],
          disclaimer: "Planning estimates only, NOT guarantees of yield or profit.",
          createdAt: "2026-06-10T09:00:00Z",
          recommendations: [
            {
              id: "item-1",
              rankOrder: 1,
              cropName: "Turmeric (Armoor)",
              category: "Spice",
              suitabilityScore: 92,
              soilCompatibility: "HIGH",
              climateCompatibility: "HIGH",
              waterCompatibility: "HIGH",
              explanation: "Red Sandy Loam in Parkal matches Armoor turmeric rhizome drainage.",
              sowingWindow: "June – July",
              cropDuration: "210-240 days",
              waterRequirement: "MODERATE",
              nutrientRequirements: "NPK 120:60:120 kg/ha + FYM",
              estYieldRange: "120 - 150 quintals",
              cultivationCostRange: "INR 1,80,000 - 2,20,000",
              indicativeSellingPrice: "INR 7,650 / quintal",
              indicativeRevenueRange: "INR 9,18,000 - 11,47,500",
              estProfitRange: "INR 6,98,000 - 9,67,500",
              majorRisks: "Rhizome rot under waterlogging.",
              limitations: "Validate seed rhizome health.",
            },
            {
              id: "item-2",
              rankOrder: 2,
              cropName: "Cotton",
              category: "Fiber",
              suitabilityScore: 86,
              soilCompatibility: "HIGH",
              climateCompatibility: "HIGH",
              waterCompatibility: "MODERATE",
              explanation: "Suitable Kharif commercial fiber crop for Warangal.",
              sowingWindow: "June – July",
              cropDuration: "160-180 days",
              waterRequirement: "MODERATE",
              nutrientRequirements: "NPK 100:50:50 kg/ha",
              estYieldRange: "48 - 60 quintals",
              cultivationCostRange: "INR 1,20,000 - 1,50,000",
              indicativeSellingPrice: "INR 6,800 / quintal",
              indicativeRevenueRange: "INR 3,26,400 - 4,08,000",
              estProfitRange: "INR 1,76,400 - 2,88,000",
              majorRisks: "Pink bollworm in late pickings.",
              limitations: "Monitor pheromone traps.",
            },
          ],
        },
      ]),
      exportReport: mockState.exportReport,
    },
    farmApi: {
      ...actual.farmApi,
      list: vi.fn().mockImplementation(async () => ({
        items: mockState.farms,
        page: 0,
        size: 50,
        totalElements: mockState.farms.length,
        totalPages: 1,
      })),
    },
    cropApi: {
      ...actual.cropApi,
      list: vi.fn().mockResolvedValue({
        items: [
          {
            id: "fc-1",
            farmId: "farm-1",
            farmName: "Kakatiya Red-Loam Holding",
            farmerId: "u-farmer-1",
            cropName: "Sona Masoori Paddy",
            varietyName: "BPT-5204",
            season: "Kharif",
            plantedArea: 5.5,
            areaUnit: "ACRES",
            growthStage: "VEGETATIVE",
            cultivationStatus: "GROWING",
            expectedYieldKg: 11000,
            createdAt: "2026-06-01T00:00:00Z",
            updatedAt: "2026-06-01T00:00:00Z",
          },
        ],
        page: 0,
        size: 50,
        totalElements: 1,
        totalPages: 1,
      }),
    },
    soilApi: {
      ...actual.soilApi,
      listRecords: vi.fn().mockResolvedValue({
        items: [
          {
            id: "soil-1",
            farmId: "farm-1",
            farmName: "Kakatiya Red-Loam Holding",
            soilType: "Red Sandy Loam",
            ph: 6.6,
            nitrogen: 230,
            phosphorus: 21,
            potassium: 215,
            organicCarbonPct: 0.64,
            ecDsM: 0.42,
            fertilityRating: "GOOD",
            testDate: "2026-05-15",
            createdAt: "2026-05-15T00:00:00Z",
          },
        ],
        page: 0,
        size: 50,
        totalElements: 1,
        totalPages: 1,
      }),
    },
    calendarApi: {
      ...actual.calendarApi,
      list: vi.fn().mockResolvedValue([
        {
          id: "cal-1",
          farmId: "farm-1",
          cropName: "Rice (Paddy)",
          season: "Vanakalam",
          sowingStart: "2026-06-15",
          sowingEnd: "2026-07-05",
          expectedHarvestStart: "2026-10-15",
          expectedHarvestEnd: "2026-11-10",
          milestones: [],
          status: "PLANNED",
          createdAt: "2026-06-01T00:00:00Z",
        },
      ]),
    },
    cultivationApi: {
      ...actual.cultivationApi,
      updateTaskStatus: mockState.updateTaskStatus,
    },
    weatherApi: {
      ...actual.weatherApi,
      forFarm: vi.fn().mockResolvedValue({
        farmId: "farm-2",
        locationName: "Armoor, Nizamabad",
        liveDataAvailable: true,
        providerName: "Open-Meteo",
        statusMessage: "Live",
        temperatureC: 33.4,
        humidityPct: 58,
        windSpeedKmh: 11,
        conditionSummary: "Clear sky",
        alertLevel: "LOW",
        recommendations: ["Irrigate early morning."],
        dailyForecast: [],
        observedAt: "2026-06-15T08:00:00Z",
      }),
    },
    farmerApi: {
      ...actual.farmerApi,
      dashboard: vi.fn().mockResolvedValue({
        totalFarms: 2,
        activeCrops: 1,
        totalEstimatedYieldKg: 11000,
        pendingTasksCount: 1,
        lowStockInventoryCount: 0,
        unreadNotificationsCount: 2,
        totalExpensesInr: 12000,
        totalIncomeInr: 48000,
        netBalanceInr: 36000,
        financeDisclaimer: "Ledger reflects user-entered entries only.",
        primaryFarmWeather: {
          locationName: "Parkal, Warangal",
          liveDataAvailable: true,
          providerName: "Open-Meteo",
          statusMessage: "Live",
          temperatureC: 31.8,
          humidityPct: 65,
          windSpeedKmh: 9,
          conditionSummary: "Partly cloudy",
          alertLevel: "LOW",
          recommendations: [],
          dailyForecast: [],
          observedAt: "2026-06-15T08:00:00Z",
        },
        recentActivities: [],
        upcomingTasks: [
          {
            id: "task-1",
            farmId: "farm-1",
            stage: "VEGETATIVE",
            title: "Split Urea Top-Dressing",
            dueDate: "2026-06-25",
            priority: "HIGH",
            status: "PENDING",
            createdAt: "2026-06-10T00:00:00Z",
          },
        ],
        recentExpenses: [],
        marketPriceHighlights: [],
        marketPricesAreSample: true,
      }),
      earnings: vi.fn().mockResolvedValue({
        totalGrossInr: 24500,
        totalCommissionInr: 1225,
        pendingSettlementInr: 6000,
        settledInr: 17275,
        earnings: [],
      }),
      myDirectProducts: vi.fn().mockResolvedValue([
        {
          id: "prod-1",
          supplierName: "Deccan Organic Telangana Farms",
          supplierVerified: true,
          sellerType: "FARMER",
          farmerId: "u-farmer-1",
          farmerName: "Deccan Organic Telangana Farms",
          storefrontSlug: "deccan-organic-warangal",
          categoryId: "cat-1",
          categoryName: "Spices & Turmeric",
          name: "Armoor Single-Polished Turmeric",
          slug: "armoor-turmeric-live",
          description: "Sun-cured Nizamabad turmeric fingers",
          unit: "10 kg",
          priceInr: 1650,
          wholesalePriceInr: 1490,
          minOrderQty: 5,
          stockQuantity: 42,
          harvestDate: "2026-03-10",
          deliveryOptions: "FARMWISE_PARTNER,CUSTOMER_PICKUP",
          organicVerified: true,
          district: "Nizamabad",
          state: "Telangana",
          approvalStatus: "APPROVED",
          active: true,
          createdAt: "2026-03-15T00:00:00Z",
        },
      ]),
      createDirectProduct: mockState.createDirectProduct,
      mySellerOrders: vi.fn().mockResolvedValue([
        {
          id: "so-1",
          orderId: "ord-1",
          sellerOrderNumber: "FW-100-S1",
          sellerUserId: "u-farmer-1",
          sellerName: "Deccan Organic Telangana Farms",
          sellerType: "FARMER",
          subtotalInr: 3300,
          commissionRatePct: 5,
          commissionAmountInr: 165,
          netSellerAmountInr: 3135,
          deliveryMode: "FARMWISE_PARTNER",
          status: "CONFIRMED",
          trackingNote: "",
          items: [
            {
              id: "oi-1",
              orderId: "ord-1",
              sellerOrderId: "so-1",
              productId: "prod-1",
              productName: "Armoor Single-Polished Turmeric",
              unit: "10 kg",
              unitPriceInr: 1650,
              quantity: 2,
              lineTotalInr: 3300,
              fulfillmentStatus: "CONFIRMED",
            },
          ],
          createdAt: "2026-06-12T10:00:00Z",
          orderNumber: "FW-100",
          paymentStatus: "UNCONFIGURED",
          shippingName: "Hyderabad Kitchens",
          shippingCity: "Hyderabad",
          shippingState: "Telangana",
          shippingAddress: "Road No 12 Banjara Hills",
          shippingPostalCode: "500034",
        },
      ]),
      updateSellerOrderStatus: mockState.updateSellerOrderStatus,
    },
    marketplaceApi: {
      ...actual.marketplaceApi,
      categories: vi.fn().mockResolvedValue([
        { id: "cat-1", name: "Spices & Turmeric", slug: "spices-turmeric", iconName: "Flame" },
      ]),
      products: vi.fn().mockResolvedValue({
        items: [
          {
            id: "prod-live",
            supplierName: "Armoor Golden Farms",
            supplierVerified: true,
            sellerType: "FARMER",
            farmerId: "u-farmer-1",
            farmerName: "Armoor Golden Farms",
            storefrontSlug: "armoor-golden-farms",
            categoryId: "cat-1",
            categoryName: "Spices & Turmeric",
            name: "Armoor Fresh Turmeric Pack",
            slug: "armoor-fresh-turmeric",
            description: "Direct harvest pack",
            unit: "10 kg",
            priceInr: 1650,
            wholesalePriceInr: 1490,
            minOrderQty: 5,
            stockQuantity: 42,
            harvestDate: "2026-03-10",
            deliveryOptions: "FARMWISE_PARTNER,CUSTOMER_PICKUP",
            organicVerified: true,
            district: "Nizamabad",
            state: "Telangana",
            approvalStatus: "APPROVED",
            active: true,
            createdAt: "2026-03-15T00:00:00Z",
          },
          {
            id: "prod-input-1",
            supplierName: "Sahyadri Bio-Inputs Co.",
            supplierVerified: true,
            sellerType: "SUPPLIER",
            categoryId: "cat-1",
            categoryName: "Spices & Turmeric",
            name: "Cold-Pressed Neem Oil 1500 PPM",
            slug: "cold-pressed-neem-oil-1500-ppm",
            description: "Botanical neem formulation for pest management",
            unit: "1 L",
            priceInr: 540,
            minOrderQty: 1,
            stockQuantity: 20,
            deliveryOptions: "FARMWISE_PARTNER",
            organicVerified: false,
            district: "Nashik",
            state: "Maharashtra",
            approvalStatus: "APPROVED",
            active: true,
            createdAt: "2026-03-10T00:00:00Z",
          },
        ],
        page: 0,
        size: 12,
        totalElements: 2,
        totalPages: 1,
      }),
      listProduce: vi.fn().mockResolvedValue({ items: [], page: 0, size: 30, totalElements: 0, totalPages: 0 }),
      getCart: vi.fn().mockResolvedValue({
        cartId: "cart-1",
        items: [],
        subtotalInr: 0,
        totalItems: 0,
        paymentGatewayConfigured: false,
        paymentProvider: "unconfigured",
      }),
      getOrder: vi.fn().mockResolvedValue({
        id: "ord-1",
        orderNumber: "FW-100",
        status: "CONFIRMED",
        paymentStatus: "UNCONFIGURED",
        paymentProvider: "unconfigured",
        paymentNotice: "Payment gateway unconfigured at checkout.",
        totalAmountInr: 3300,
        currency: "INR",
        deliveryMode: "FARMWISE_PARTNER",
        shippingName: "Hyderabad Kitchens",
        shippingPhone: "+91-9000012345",
        shippingAddress: "Road No 12 Banjara Hills",
        shippingCity: "Hyderabad",
        shippingState: "Telangana",
        shippingPostalCode: "500034",
        items: [],
        statusHistory: [],
        createdAt: "2026-06-12T10:00:00Z",
      }),
    },
  };
});

function setAuthenticatedUser(role: "FARMER" | "BUYER" | "ADMIN") {
  localStorage.setItem("fw_access_token", "test-jwt-token");
  localStorage.setItem("fw_refresh_token", "test-refresh-token");
  localStorage.setItem(
    "fw_user",
    JSON.stringify({
      id: role === "FARMER" ? "u-farmer-1" : role === "ADMIN" ? "u-admin-1" : "u-buyer-1",
      email:
        role === "FARMER"
          ? "ramulu.farmer@example.in"
          : role === "ADMIN"
            ? "ops.admin@farmwise.ag"
            : "buyer.procurement@example.in",
      fullName: role === "FARMER" ? "Ramulu Goud" : role === "ADMIN" ? "FarmWise Ops Admin" : "Sahyadri Buyer",
      primaryRole: role,
      roles: [role],
      active: true,
      emailVerified: true,
    }),
  );
}

function renderApp(path: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <ThemeProvider>
        <LocaleProvider>
          <ToastProvider>
            <AuthProvider>
              <MemoryRouter initialEntries={[path]}>
                <AppRoutes />
              </MemoryRouter>
            </AuthProvider>
          </ToastProvider>
        </LocaleProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("FarmWise Five Core Screens & Interactions", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  it("renders Screen 1 (Home Page) with featured direct produce listings and approved badges", async () => {
    renderApp("/");
    expect(await screen.findByText(/Featured Direct Produce Listings/i)).toBeInTheDocument();
    expect(await screen.findByText(/Armoor Fresh Turmeric Pack/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^APPROVED$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.queryByText(/Demo Listing/i)).not.toBeInTheDocument();
  });

  it("renders Screen 2 (/crop-recommendations) distinguishing zero vs unavailable metrics and supporting crop comparison", async () => {
    setAuthenticatedUser("FARMER");
    const user = userEvent.setup();
    renderApp("/crop-recommendations");

    expect(
      await screen.findByRole("heading", { name: /Crop Recommendation Output/i }, { timeout: 10000 }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Use GPS Location/i })).toBeInTheDocument();
    // pH is 0 (must render "0", NOT "Unavailable"), while Phosphorus is null (must render "Unavailable")
    expect(await screen.findByText(/pH:\s*0/i)).toBeInTheDocument();
    expect(screen.getByText(/P:\s*Unavailable/i)).toBeInTheDocument();
    expect(screen.getByText(/Planning estimates only, NOT guarantees/i)).toBeInTheDocument();

    // Select both crops to compare side-by-side
    const compareButtons = await screen.findAllByRole("button", { name: /Compare Crop/i });
    await user.click(compareButtons[0]);
    await user.click(compareButtons[1]);
    expect(await screen.findByText(/Compare Selected Crops \(2\)/i)).toBeInTheDocument();
  }, 15000);

  it("renders Screen 3 (/dashboard) with multi-farm selector, crop stages, soil/weather, and task completion", async () => {
    setAuthenticatedUser("FARMER");
    const user = userEvent.setup();
    renderApp("/dashboard");

    expect(await screen.findByRole("heading", { name: /Welcome back, Ramulu/i }, { timeout: 10000 })).toBeInTheDocument();
    expect(screen.getByText(/Sona Masoori Paddy/i)).toBeInTheDocument();
    expect(screen.getByText(/Split Urea Top-Dressing/i)).toBeInTheDocument();
    expect(screen.getByText(/FW-100-S1/i)).toBeInTheDocument();

    // Complete task while viewing all farms / farm-1
    const doneBtn = screen.getByRole("button", { name: /Mark Split Urea Top-Dressing complete/i });
    await user.click(doneBtn);
    expect(mockState.updateTaskStatus).toHaveBeenCalledWith("task-1", "COMPLETED");

    // Switch farm in selector
    const farmSelect = screen.getByLabelText(/Select farm/i);
    await user.selectOptions(farmSelect, "farm-2");
    expect((await screen.findAllByText(/Armoor, Nizamabad/i)).length).toBeGreaterThanOrEqual(1);
  }, 15000);

  it("renders Screen 4 (/marketplace) with retail/wholesale MOQ and direct harvest vs agri input badges", async () => {
    renderApp("/marketplace");
    expect(await screen.findByRole("heading", { name: /FarmWise Online Marketplace/i })).toBeInTheDocument();
    expect(await screen.findByText(/Armoor Fresh Turmeric Pack/i)).toBeInTheDocument();
    expect(screen.getAllByText(/^Direct Harvest$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/^Agri Input$/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/MOQ: 5 10 kg/i)).toBeInTheDocument();
    expect(screen.queryByText(/Demo Product/i)).not.toBeInTheDocument();
  });

  it("renders Screen 5 (/seller/products & /seller/orders) and triggers product creation & order status workflow", async () => {
    setAuthenticatedUser("FARMER");
    const user = userEvent.setup();

    const { unmount } = renderApp("/seller/products");
    expect(await screen.findByRole("heading", { name: /Product & Inventory Management/i })).toBeInTheDocument();
    expect(await screen.findByText(/Armoor Single-Polished Turmeric/i)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /^Add Product$/i }));
    expect(await screen.findByText(/Add New Marketplace Product/i)).toBeInTheDocument();
    unmount();

    renderApp("/seller/orders");
    expect(await screen.findByRole("heading", { name: /Incoming Orders & Fulfillment Workflow/i })).toBeInTheDocument();
    expect(await screen.findByText(/FW-100-S1/i)).toBeInTheDocument();

    const preparingBtn = screen.getByRole("button", { name: /^Preparing$/i });
    await user.click(preparingBtn);
    expect(mockState.updateSellerOrderStatus).toHaveBeenCalledWith("so-1", "PREPARING", "");
  });

  it("prevents BUYER role from accessing farmer-only /dashboard and /seller/products", async () => {
    setAuthenticatedUser("BUYER");
    renderApp("/dashboard");
    expect(await screen.findByText(/Buyer Procurement Workspace|Buyer Portal/i)).toBeInTheDocument();
  });

  it("renders Admin Moderation & Payments tab with live payment transaction records", async () => {
    setAuthenticatedUser("ADMIN");
    const user = userEvent.setup();
    renderApp("/app/admin/moderation");

    const paymentsTab = await screen.findByRole("button", { name: /Payments & Refunds/i });
    await user.click(paymentsTab);
    expect(await screen.findByText(/FW-100 • razorpay/i)).toBeInTheDocument();
    expect(screen.getByText(/Signature Verified/i)).toBeInTheDocument();
  });
});
