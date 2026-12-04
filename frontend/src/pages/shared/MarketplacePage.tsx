import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Eye,
  GitCompare,
  Heart,
  Info,
  MapPin,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Trash2,
  Truck,
  Wheat,
} from "lucide-react";
import { logisticsApi, marketplaceApi, publicApi, supportApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import type { Order, ProduceListing, Product } from "@/types/api";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Drawer, Modal } from "@/components/ui/Modal";
import { Breadcrumbs, EmptyState, Pagination, Skeleton } from "@/components/ui/Feedback";

const DELIVERY_LABELS: Record<string, string> = {
  FARMWISE_PARTNER: "FarmWise Delivery",
  FARMER_MANAGED: "Farmer Delivery",
  CUSTOMER_PICKUP: "Farm-Gate Pickup",
};

export function MarketplacePage() {
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const initialTab = searchParams.get("tab");

  const [tab, setTab] = useState<"inputs" | "produce" | "wishlist" | "orders">(
    initialTab === "produce" || initialTab === "wishlist" || initialTab === "orders" ? initialTab : "inputs",
  );
  const [sellerType, setSellerType] = useState(searchParams.get("sellerType") || "");
  const [stateFilter, setStateFilter] = useState("");
  const [districtFilter, setDistrictFilter] = useState("");
  const [organicOnly, setOrganicOnly] = useState(false);
  const [wholesaleOnly, setWholesaleOnly] = useState(false);
  const [categoryId, setCategoryId] = useState("");
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(0);
  const [cardQty, setCardQty] = useState<Record<string, number>>({});
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [quickProduct, setQuickProduct] = useState<Product | null>(null);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(searchParams.get("cart") === "1" || searchParams.get("checkout") === "1");
  const [checkoutOpen, setCheckoutOpen] = useState(searchParams.get("checkout") === "1");
  const [inquiryTarget, setInquiryTarget] = useState<ProduceListing | null>(null);
  const [trackingOrderId, setTrackingOrderId] = useState<string | null>(null);
  const [disputeOrder, setDisputeOrder] = useState<Order | null>(null);
  const [disputeReason, setDisputeReason] = useState("QUALITY_ISSUE");
  const [disputeDesc, setDisputeDesc] = useState("");

  const { data: categories } = useQuery({
    queryKey: ["marketplace", "categories"],
    queryFn: marketplaceApi.categories,
  });

  const { data: farmers } = useQuery({
    queryKey: ["public", "farmers", "marketplace"],
    queryFn: () => publicApi.listFarmers({ verifiedOnly: false }),
  });

  const { data: zones } = useQuery({
    queryKey: ["logistics", "zones"],
    queryFn: logisticsApi.zones,
  });

  const { data: products, isLoading: prodLoading } = useQuery({
    queryKey: [
      "marketplace",
      "products",
      categoryId,
      search,
      sort,
      sellerType,
      stateFilter,
      districtFilter,
      organicOnly,
      wholesaleOnly,
      page,
    ],
    queryFn: () =>
      marketplaceApi.products({
        categoryId: categoryId || undefined,
        q: search || undefined,
        sellerType: sellerType || undefined,
        state: stateFilter || undefined,
        district: districtFilter || undefined,
        organicOnly: organicOnly || undefined,
        wholesaleOnly: wholesaleOnly || undefined,
        sort,
        page,
        size: 12,
      }),
  });

  const { data: comparedProducts } = useQuery({
    queryKey: ["marketplace", "compare", compareIds],
    queryFn: () => marketplaceApi.compareProducts(compareIds),
    enabled: compareOpen && compareIds.length >= 2,
  });

  const { data: produce } = useQuery({
    queryKey: ["marketplace", "produce", search],
    queryFn: () => marketplaceApi.listProduce(search || undefined, 0, 30),
  });

  const { data: cart } = useQuery({
    queryKey: ["marketplace", "cart"],
    queryFn: marketplaceApi.getCart,
    enabled: isAuthenticated,
  });

  const { data: wishlist } = useQuery({
    queryKey: ["marketplace", "wishlist"],
    queryFn: marketplaceApi.wishlist,
    enabled: isAuthenticated && tab === "wishlist",
  });

  const { data: orders } = useQuery({
    queryKey: ["marketplace", "orders"],
    queryFn: () => marketplaceApi.myOrders(0, 20),
    enabled: isAuthenticated && tab === "orders",
  });

  const { data: tracking } = useQuery({
    queryKey: ["marketplace", "tracking", trackingOrderId],
    queryFn: () => logisticsApi.orderTracking(trackingOrderId!),
    enabled: Boolean(trackingOrderId),
  });

  const checkoutForm = useForm({
    defaultValues: {
      deliveryMode: "FARMWISE_PARTNER",
      shippingName: "",
      shippingPhone: "",
      shippingAddress: "",
      shippingCity: "Hyderabad",
      shippingState: "Telangana",
      shippingPostalCode: "",
      notes: "",
    },
  });

  const inquiryForm = useForm({
    defaultValues: {
      offeredPriceInr: "",
      requestedQuantity: 5,
      message: "",
    },
  });

  const addToCart = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => marketplaceApi.addToCart(id, qty),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] });
      success("Added to cart");
    },
    onError: (err) => error("Could not add to cart", extractErrorMessage(err)),
  });

  const addWishlist = useMutation({
    mutationFn: marketplaceApi.addToWishlist,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "wishlist"] });
      success("Saved to wishlist");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const removeWishlist = useMutation({
    mutationFn: marketplaceApi.removeFromWishlist,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["marketplace", "wishlist"] }),
  });

  const updateCartItem = useMutation({
    mutationFn: ({ id, qty }: { id: string; qty: number }) => marketplaceApi.updateCartItem(id, qty),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] }),
    onError: (err) => error("Cart update failed", extractErrorMessage(err)),
  });

  const removeCartItem = useMutation({
    mutationFn: marketplaceApi.removeCartItem,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] }),
  });

  const checkoutMutation = useMutation({
    mutationFn: (v: Record<string, unknown>) => marketplaceApi.checkout(v),
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      setCheckoutOpen(false);
      setCartOpen(false);
      setTab("orders");
      success(`Order ${order.orderNumber} recorded`, order.paymentNotice);
    },
    onError: (err) => error("Checkout failed", extractErrorMessage(err)),
  });

  const cancelOrderMutation = useMutation({
    mutationFn: (id: string) => marketplaceApi.cancelOrder(id, "Cancelled by buyer from order portal"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "orders"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      success("Order cancelled & inventory restored");
    },
    onError: (err) => error("Cancel failed", extractErrorMessage(err)),
  });

  const disputeMutation = useMutation({
    mutationFn: () =>
      supportApi.raiseDispute(disputeOrder!.id, {
        reason: disputeReason,
        description: disputeDesc,
      }),
    onSuccess: () => {
      setDisputeOrder(null);
      setDisputeDesc("");
      success("Order dispute submitted for Admin mediation");
    },
    onError: (err) => error("Dispute failed", extractErrorMessage(err)),
  });

  const inquiryMutation = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      marketplaceApi.submitProduceInquiry(inquiryTarget!.id, {
        offeredPriceInr: v.offeredPriceInr ? Number(v.offeredPriceInr) : null,
        requestedQuantity: Number(v.requestedQuantity),
        message: v.message,
      }),
    onSuccess: () => {
      setInquiryTarget(null);
      inquiryForm.reset();
      success("Inquiry submitted to farmer");
    },
    onError: (err) => error("Inquiry failed", extractErrorMessage(err)),
  });

  const visibleProducts = products?.items || [];

  const getQtyFor = (p: Product) => cardQty[p.id] ?? 1;

  const handleAddClick = (product: Product, desiredQty?: number) => {
    if (!isAuthenticated) {
      navigate("/login?redirect=/marketplace");
      return;
    }
    addToCart.mutate({ id: product.id, qty: desiredQty ?? getQtyFor(product) });
  };

  const toggleCompare = (id: string) => {
    setCompareIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev.slice(-3), id]));
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Online Sales & Marketplace" }]} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="orange">Farm-to-Buyer & Agri-Input Commerce</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            FarmWise Online Marketplace
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-[#667085] dark:text-[#A9B4C4]">
            Shop verified direct-from-farmer harvests with retail & wholesale tier pricing, or order certified seeds,
            bio-inputs, and drip equipment directly from approved sellers.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {compareIds.length >= 2 && (
            <Button variant="outline" onClick={() => setCompareOpen(true)} icon={<GitCompare className="h-4 w-4" />}>
              Compare ({compareIds.length})
            </Button>
          )}
          {isAuthenticated ? (
            <Button variant="secondary" onClick={() => setCartOpen(true)} icon={<ShoppingCart className="h-4 w-4" />}>
              Cart ({cart?.totalItems ?? 0})
            </Button>
          ) : (
            <Link to="/login?redirect=/marketplace">
              <Button variant="outline" icon={<ShoppingCart className="h-4 w-4" />}>
                Sign In to Cart & Checkout
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Verified Marketplace & Active Logistics Zones */}
      <div className="grid gap-3 md:grid-cols-2">
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E1D8] bg-white p-3 text-xs text-[#17283D] dark:border-[#2C415A] dark:bg-[#263B53] dark:text-[#CBD5E1]">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-[#2F8F83]" />
          <div>
            <p className="font-bold">Verified Direct-Farm &amp; Agri-Input Listings</p>
            <p className="mt-0.5">
              Showing {products?.totalElements ?? visibleProducts.length} admin-approved listing(s) with real inventory,
              tiered retail &amp; wholesale pricing, and verified PostgreSQL order records.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E5E1D8] bg-white p-3 text-xs text-[#17283D] dark:border-[#2C415A] dark:bg-[#263B53] dark:text-[#CBD5E1]">
          <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#F18B45]" />
          <div>
            <p className="font-bold">Available Delivery & Pickup Coverage</p>
            <p className="mt-0.5">
              {zones && zones.length > 0
                ? zones
                    .filter((z) => z.active)
                    .slice(0, 3)
                    .map((z) => `${z.district} (~${z.estimatedHours}h)`)
                    .join(" • ")
                : "Farmer-managed delivery & farm-gate pickup"}
            </p>
          </div>
        </div>
      </div>

      {/* Storefront Shortcuts */}
      {farmers && farmers.length > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#667085] dark:text-[#A9B4C4]">
              Verified Farmer Storefronts
            </h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {farmers.slice(0, 4).map((sf) => (
              <Link
                key={sf.id}
                to={`/farmers/${sf.storefrontSlug}`}
                className="rounded-xl border border-[#E5E1D8] bg-white p-3 text-xs transition hover:border-[#F18B45] dark:border-[#2C415A] dark:bg-[#17283D]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-bold">{sf.farmBrandName}</span>
                  {sf.verified && <Badge tone="teal" className="shrink-0">Verified</Badge>}
                </div>
                <p className="mt-0.5 truncate text-[#667085] dark:text-[#A9B4C4]">
                  {sf.district ? `${sf.district}, ` : ""}
                  {sf.state} • {sf.activeProductCount} items
                </p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        <button
          type="button"
          onClick={() => setTab("inputs")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "inputs" ? "bg-[#17283D] text-white dark:bg-[#F18B45]" : "text-[#667085] hover:bg-[#F5F1E8]"
          }`}
        >
          Marketplace Catalog
        </button>
        <button
          type="button"
          onClick={() => setTab("produce")}
          className={`rounded-xl px-4 py-2 text-sm font-semibold ${
            tab === "produce" ? "bg-[#17283D] text-white dark:bg-[#F18B45]" : "text-[#667085] hover:bg-[#F5F1E8]"
          }`}
        >
          Bulk Produce Lots
        </button>
        {isAuthenticated && (
          <>
            <button
              type="button"
              onClick={() => setTab("wishlist")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === "wishlist" ? "bg-[#17283D] text-white dark:bg-[#F18B45]" : "text-[#667085] hover:bg-[#F5F1E8]"
              }`}
            >
              Saved Wishlist
            </button>
            <button
              type="button"
              onClick={() => setTab("orders")}
              className={`rounded-xl px-4 py-2 text-sm font-semibold ${
                tab === "orders" ? "bg-[#17283D] text-white dark:bg-[#F18B45]" : "text-[#667085] hover:bg-[#F5F1E8]"
              }`}
            >
              My Orders
            </button>
          </>
        )}
      </div>

      {tab === "inputs" && (
        <>
          <Card padding="p-4" className="space-y-3">
            <div className="grid gap-3 md:grid-cols-12">
              <div className="relative md:col-span-4">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#667085]" />
                <input
                  type="search"
                  aria-label="Search marketplace products"
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  placeholder="Search rice, turmeric, chillies, drip kits..."
                  className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white pl-10 pr-4 text-sm text-[#17283D] placeholder:text-[#667085] focus:border-[#F18B45] focus:outline-none dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]"
                />
              </div>
              <div className="md:col-span-2">
                <Select
                  aria-label="Filter by seller type"
                  value={sellerType}
                  onChange={(e) => {
                    setSellerType(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="">All Sellers</option>
                  <option value="FARMER">Direct Farmers Only</option>
                  <option value="SUPPLIER">Agri Suppliers Only</option>
                </Select>
              </div>
              <div className="md:col-span-2">
                <Select
                  aria-label="Filter by category"
                  value={categoryId}
                  onChange={(e) => {
                    setCategoryId(e.target.value);
                    setPage(0);
                  }}
                >
                  <option value="">All Categories</option>
                  {(categories || []).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="md:col-span-2">
                <input
                  type="text"
                  aria-label="Filter by district"
                  value={districtFilter}
                  onChange={(e) => {
                    setDistrictFilter(e.target.value);
                    setPage(0);
                  }}
                  placeholder="District (e.g. Warangal)"
                  className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white px-3 text-sm text-[#17283D] placeholder:text-[#667085] focus:border-[#F18B45] focus:outline-none dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]"
                />
              </div>
              <div className="md:col-span-2">
                <Select aria-label="Sort products" value={sort} onChange={(e) => setSort(e.target.value)}>
                  <option value="newest">Sort: Newest</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="name">Name: A-Z</option>
                </Select>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 border-t border-[#E5E1D8] pt-3 text-xs dark:border-[#2C415A]">
              <label className="flex items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={organicOnly}
                  onChange={(e) => {
                    setOrganicOnly(e.target.checked);
                    setPage(0);
                  }}
                />
                Admin-Verified Organic Only
              </label>
              <label className="flex items-center gap-1.5 font-medium">
                <input
                  type="checkbox"
                  checked={wholesaleOnly}
                  onChange={(e) => {
                    setWholesaleOnly(e.target.checked);
                    setPage(0);
                  }}
                />
                Wholesale Pricing Supported
              </label>
              <input
                type="text"
                aria-label="Filter by state"
                value={stateFilter}
                onChange={(e) => {
                  setStateFilter(e.target.value);
                  setPage(0);
                }}
                placeholder="State (e.g. Telangana)"
                className="h-9 rounded-lg border border-[#E5E1D8] bg-white px-2.5 text-xs text-[#17283D] placeholder:text-[#667085] dark:border-[#2C415A] dark:bg-[#0F1B2B] dark:text-[#F5F1E8]"
              />
            </div>
          </Card>

          {prodLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
              <Skeleton className="h-80" />
            </div>
          ) : visibleProducts.length === 0 ? (
            <EmptyState
              icon={<Package className="h-6 w-6" />}
              title="No matching products"
              description="Try clearing seller, district, organic, or search filters — or sign up as a farmer/supplier to publish verified inventory."
            />
          ) : (
            <>
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {visibleProducts.map((p) => {
                  const qtyVal = getQtyFor(p);
                  const minWholesale = p.minOrderQty || 1;
                  const wholesaleApplies = Boolean(p.wholesalePriceInr) && minWholesale > 1 && qtyVal >= minWholesale;
                  const deliveryModes = (p.deliveryOptions || "FARMWISE_PARTNER")
                    .split(",")
                    .map((d) => d.trim())
                    .filter(Boolean);

                  return (
                    <Card key={p.id} padding="p-0" className="flex flex-col overflow-hidden transition hover:border-[#F18B45]">
                      <div className="relative">
                        {p.imageUrl && !failedImages[p.id] ? (
                          <img
                            src={p.imageUrl}
                            alt={p.name}
                            className="h-44 w-full object-cover"
                            loading="lazy"
                            onError={() => {
                              setFailedImages((prev) => ({ ...prev, [p.id]: true }));
                            }}
                          />
                        ) : (
                          <div className="flex h-44 items-center justify-center bg-[#F5F1E8] dark:bg-[#263B53]">
                            <ShoppingBag className="h-10 w-10 text-[#F18B45]" />
                          </div>
                        )}
                        <div className="inset-x-3 absolute top-3 flex flex-wrap gap-1.5">
                          <Badge tone="navy" className="whitespace-nowrap">
                            {p.sellerType === "FARMER" ? "Direct Harvest" : "Agri Input"}
                          </Badge>
                          {p.stockQuantity <= 0 ? (
                            <Badge tone="red" className="whitespace-nowrap">Out of Stock</Badge>
                          ) : p.stockQuantity <= 5 ? (
                            <Badge tone="amber" className="whitespace-nowrap">Low Stock ({p.stockQuantity})</Badge>
                          ) : (
                            <Badge tone="teal" className="whitespace-nowrap">In Stock ({p.stockQuantity})</Badge>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-1.5 text-xs">
                            <Badge tone="slate">{p.categoryName}</Badge>
                            {p.organicVerified && <Badge tone="green">Organic Verified</Badge>}
                            {p.supplierVerified && (
                              <span className="inline-flex items-center gap-1 font-medium text-[#2F8F83] dark:text-[#45B1A3]">
                                <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                              </span>
                            )}
                          </div>

                          <Link to={`/marketplace/product/${p.id}`}>
                            <h2 className="text-base font-bold hover:underline">{p.name}</h2>
                          </Link>

                          <p className="flex flex-wrap items-center gap-1.5 text-xs text-[#667085] dark:text-[#A9B4C4]">
                            <Store className="h-3.5 w-3.5 text-[#F18B45]" />
                            {p.storefrontSlug ? (
                              <Link
                                to={`/farmers/${p.storefrontSlug}`}
                                className="font-semibold text-[#17283D] hover:underline dark:text-[#F18B45]"
                              >
                                {p.farmerName || p.supplierName}
                              </Link>
                            ) : (
                              <span>{p.supplierName}</span>
                            )}
                            {(p.district || p.state) && (
                              <span className="inline-flex items-center gap-0.5">
                                • <MapPin className="h-3 w-3" /> {[p.district, p.state].filter(Boolean).join(", ")}
                              </span>
                            )}
                          </p>

                          <p className="line-clamp-2 text-xs text-[#667085] dark:text-[#A9B4C4]">{p.description}</p>

                          <div className="flex flex-wrap gap-2 text-[11px] text-[#667085] dark:text-[#A9B4C4]">
                            {p.harvestDate && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="h-3 w-3" /> Harvest: {formatDate(p.harvestDate)}
                              </span>
                            )}
                            <span>• {deliveryModes.map((d) => DELIVERY_LABELS[d] || d).join(", ")}</span>
                          </div>
                        </div>

                        <div className="mt-4 space-y-3 border-t border-[#E5E1D8] pt-3 dark:border-[#2C415A]">
                          <div className="flex items-end justify-between gap-2">
                            <div>
                              <p className="font-display text-xl font-bold">
                                {formatCurrencyINR(wholesaleApplies && p.wholesalePriceInr ? p.wholesalePriceInr : p.priceInr)}
                              </p>
                              <p className="text-[11px] text-[#667085] dark:text-[#A9B4C4]">per {p.unit}</p>
                            </div>
                            {p.wholesalePriceInr && (
                              <div className="text-right text-[11px]">
                                <span className="font-semibold text-[#17283D] dark:text-[#F18B45]">
                                  Wholesale: {formatCurrencyINR(p.wholesalePriceInr)}
                                </span>
                                <p className="text-[#667085] dark:text-[#A9B4C4]">MOQ: {minWholesale} {p.unit}</p>
                              </div>
                            )}
                          </div>

                          {/* Quantity & Action Row */}
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                aria-label={`Quantity for ${p.name}`}
                                min={1}
                                max={Math.max(1, p.stockQuantity)}
                                value={qtyVal}
                                onChange={(e) =>
                                  setCardQty((prev) => ({
                                    ...prev,
                                    [p.id]: Math.max(1, Math.min(Math.max(1, p.stockQuantity), Number(e.target.value) || 1)),
                                  }))
                                }
                                className="h-9 w-16 rounded-lg border border-[#E5E1D8] px-2 text-center text-xs font-semibold dark:border-[#2C415A] dark:bg-[#0F1B2B]"
                              />
                              <Button
                                size="sm"
                                variant="ghost"
                                aria-label={`Quick view ${p.name}`}
                                onClick={() => setQuickProduct(p)}
                                icon={<Eye className="h-3.5 w-3.5" />}
                              />
                              <button
                                type="button"
                                onClick={() => toggleCompare(p.id)}
                                className={`rounded-lg px-2 py-1 text-[11px] font-semibold ${
                                  compareIds.includes(p.id) ? "bg-[#17283D] text-white" : "bg-[#F5F1E8] dark:bg-[#263B53]"
                                }`}
                              >
                                {compareIds.includes(p.id) ? "✓ Cmp" : "Cmp"}
                              </button>
                              {isAuthenticated && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  aria-label="Save product"
                                  onClick={() => addWishlist.mutate(p.id)}
                                  icon={<Heart className="h-3.5 w-3.5" />}
                                />
                              )}
                            </div>

                            <Button size="sm" disabled={p.stockQuantity <= 0} onClick={() => handleAddClick(p)}>
                              {p.stockQuantity <= 0 ? "Sold Out" : "Add to Cart"}
                            </Button>
                          </div>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>

              <Pagination page={page} totalPages={products?.totalPages ?? 1} onPageChange={setPage} />
            </>
          )}
        </>
      )}

      {tab === "produce" && (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {(produce?.items || []).map((l) => (
            <Card key={l.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-lg font-bold">
                      {l.cropName} {l.variety ? `(${l.variety})` : ""}
                    </h2>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Seller: {l.farmerName} • {l.location}
                    </p>
                  </div>
                  <Badge tone="green">{l.qualityGrade}</Badge>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#263B53]">
                  <div>
                    <span className="text-[#667085] dark:text-[#A9B4C4]">Available Qty</span>
                    <p className="font-bold">
                      {l.quantity} {l.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-[#667085] dark:text-[#A9B4C4]">Expected Price</span>
                    <p className="font-bold">
                      {formatCurrencyINR(l.expectedPriceInr)}/{l.unit.toLowerCase()}
                    </p>
                  </div>
                </div>
                {l.harvestDate && (
                  <p className="mt-2 text-xs text-[#667085] dark:text-[#A9B4C4]">
                    Harvest Date: {formatDate(l.harvestDate)}
                  </p>
                )}
                {l.qualityNotes && <p className="mt-2 text-xs text-[#667085] dark:text-[#A9B4C4]">{l.qualityNotes}</p>}
              </div>
              <Button
                size="sm"
                onClick={() => {
                  if (!isAuthenticated) navigate("/login?redirect=/marketplace");
                  else setInquiryTarget(l);
                }}
                icon={<Wheat className="h-4 w-4" />}
              >
                Submit Buyer Inquiry
              </Button>
            </Card>
          ))}
        </div>
      )}

      {tab === "wishlist" && (
        <div className="grid gap-4 md:grid-cols-3">
          {(wishlist || []).map((w) => (
            <Card key={w.wishlistId} className="flex flex-col justify-between space-y-3">
              <div>
                <Link to={`/marketplace/product/${w.product.id}`}>
                  <h3 className="font-bold hover:underline">{w.product.name}</h3>
                </Link>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  {formatCurrencyINR(w.product.priceInr)} / {w.product.unit}
                </p>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={() => addToCart.mutate({ id: w.product.id, qty: 1 })}>
                  Add to Cart
                </Button>
                <Button size="sm" variant="outline" onClick={() => removeWishlist.mutate(w.product.id)}>
                  Remove
                </Button>
              </div>
            </Card>
          ))}
          {(!wishlist || wishlist.length === 0) && (
            <div className="md:col-span-3">
              <EmptyState title="No saved items" description="Save products from the catalog to revisit them anytime." />
            </div>
          )}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          {(orders?.items || []).map((o) => (
            <Card key={o.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">{o.orderNumber}</h3>
                  <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                    Placed {formatDate(o.createdAt)} • {o.deliveryMode} • {o.shippingCity}, {o.shippingState}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="amber">{o.status}</Badge>
                  <Badge tone="slate">Payment: {o.paymentStatus}</Badge>
                  <span className="font-display text-lg font-bold">{formatCurrencyINR(o.totalAmountInr)}</span>
                </div>
              </div>
              <p className="rounded-xl bg-[#F5F1E8] p-2.5 text-xs dark:bg-[#263B53]">{o.paymentNotice}</p>

              {(o.sellerOrders || []).length > 0 && (
                <div className="space-y-1.5 border-t border-[#E5E1D8] pt-2 text-xs dark:border-[#2C415A]">
                  <p className="font-bold">Seller Split Fulfillment:</p>
                  {o.sellerOrders!.map((so) => (
                    <div
                      key={so.id}
                      className="flex flex-wrap items-center justify-between rounded-lg bg-[#F5F1E8] px-3 py-2 dark:bg-[#263B53]"
                    >
                      <span>
                        {so.sellerOrderNumber} • {so.sellerName} ({so.sellerType})
                      </span>
                      <div className="flex items-center gap-2">
                        <Badge tone="green">{so.status}</Badge>
                        <strong>{formatCurrencyINR(so.subtotalInr)}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <Button size="sm" variant="outline" onClick={() => setTrackingOrderId(o.id)} icon={<Truck className="h-3.5 w-3.5" />}>
                  Track Delivery
                </Button>
                {o.status !== "CANCELLED" && o.status !== "DELIVERED" && (
                  <Button size="sm" variant="outline" onClick={() => cancelOrderMutation.mutate(o.id)}>
                    Cancel Order
                  </Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => setDisputeOrder(o)} icon={<AlertCircle className="h-3.5 w-3.5" />}>
                  Raise Dispute
                </Button>
              </div>
            </Card>
          ))}
          {(!orders || orders.items.length === 0) && (
            <EmptyState title="No orders yet" description="Orders created from your cart appear here." />
          )}
        </div>
      )}

      {/* Quick Product Detail Modal */}
      <Modal
        open={Boolean(quickProduct)}
        onClose={() => setQuickProduct(null)}
        title={quickProduct?.name || "Product Details"}
      >
        {quickProduct && (
          <div className="space-y-4 text-xs">
            {quickProduct.imageUrl && (
              <img src={quickProduct.imageUrl} alt={quickProduct.name} className="h-48 w-full rounded-xl object-cover" />
            )}
            <div className="flex flex-wrap gap-2">
              <Badge tone="navy">{quickProduct.sellerType === "FARMER" ? "Direct Harvest" : "Agri Input"}</Badge>
              <Badge tone="teal">{quickProduct.categoryName}</Badge>
              {quickProduct.organicVerified && <Badge tone="teal">Organic Verified</Badge>}
            </div>
            <p className="text-sm text-[#475467] dark:text-[#CBD5E1]">{quickProduct.description}</p>
            <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F1E8] p-3 dark:bg-[#263B53]">
              <div>
                <span className="text-[#667085] dark:text-[#A9B4C4]">Retail Price</span>
                <p className="font-display text-lg font-bold">
                  {formatCurrencyINR(quickProduct.priceInr)} / {quickProduct.unit}
                </p>
              </div>
              {quickProduct.wholesalePriceInr && (
                <div>
                  <span className="text-[#667085] dark:text-[#A9B4C4]">
                    Wholesale (MOQ {quickProduct.minOrderQty || 1})
                  </span>
                  <p className="font-display text-lg font-bold text-[#17283D] dark:text-[#F18B45]">
                    {formatCurrencyINR(quickProduct.wholesalePriceInr)} / {quickProduct.unit}
                  </p>
                </div>
              )}
            </div>
            <p>
              <strong>Seller:</strong> {quickProduct.farmerName || quickProduct.supplierName} •{" "}
              {[quickProduct.district, quickProduct.state].filter(Boolean).join(", ")}
            </p>
            {quickProduct.harvestDate && (
              <p>
                <strong>Harvest Date:</strong> {formatDate(quickProduct.harvestDate)}
              </p>
            )}
            <p>
              <strong>Delivery / Pickup:</strong>{" "}
              {(quickProduct.deliveryOptions || "FARMWISE_PARTNER")
                .split(",")
                .map((d) => DELIVERY_LABELS[d.trim()] || d.trim())
                .join(", ")}
            </p>
            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Link to={`/marketplace/product/${quickProduct.id}`}>
                <Button variant="outline" size="sm">
                  Full Product Page
                </Button>
              </Link>
              <Button
                size="sm"
                disabled={quickProduct.stockQuantity <= 0}
                onClick={() => {
                  handleAddClick(quickProduct);
                  setQuickProduct(null);
                }}
              >
                Add to Cart
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* Product Compare Modal */}
      <Modal open={compareOpen} onClose={() => setCompareOpen(false)} title="Product Comparison">
        <div className="grid gap-3 sm:grid-cols-2">
          {(comparedProducts || []).map((cp) => (
            <div key={cp.id} className="space-y-1 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
              <p className="font-bold">{cp.name}</p>
              <p>Seller: {cp.farmerName || cp.supplierName} ({cp.sellerType})</p>
              <p>Retail: {formatCurrencyINR(cp.priceInr)} / {cp.unit}</p>
              {cp.wholesalePriceInr && (
                <p>Wholesale: {formatCurrencyINR(cp.wholesalePriceInr)} (MOQ {cp.minOrderQty || 1})</p>
              )}
              <p>Stock: {cp.stockQuantity}</p>
              <p>Organic Verified: {cp.organicVerified ? "Yes" : "No"}</p>
            </div>
          ))}
        </div>
      </Modal>

      {/* Delivery Tracking Modal */}
      <Modal open={Boolean(trackingOrderId)} onClose={() => setTrackingOrderId(null)} title="Order Delivery Tracking">
        {!tracking || tracking.length === 0 ? (
          <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
            Awaiting partner dispatch assignment from Seller/Admin.
          </p>
        ) : (
          <div className="space-y-3 text-xs">
            {tracking.map((da) => (
              <div key={da.id} className="rounded-xl border border-[#E5E1D8] p-3 dark:border-[#2C415A]">
                <div className="flex justify-between font-bold">
                  <span>{da.deliveryPartnerName || da.deliveryMode}</span>
                  <Badge tone="green">{da.status}</Badge>
                </div>
                <p className="mt-1">Drop: {da.dropAddress}</p>
                {da.history.map((h) => (
                  <p key={h.id} className="mt-1 text-[11px] opacity-80">
                    • {h.status} — {h.notes}
                  </p>
                ))}
              </div>
            ))}
          </div>
        )}
      </Modal>

      {/* Dispute Modal */}
      <Modal
        open={Boolean(disputeOrder)}
        onClose={() => setDisputeOrder(null)}
        title={`Raise Dispute: ${disputeOrder?.orderNumber || ""}`}
      >
        <div className="space-y-3">
          <Select label="Reason" value={disputeReason} onChange={(e) => setDisputeReason(e.target.value)}>
            <option value="QUALITY_ISSUE">Quality Issue</option>
            <option value="DAMAGED_GOODS">Damaged in Transit</option>
            <option value="WRONG_ITEM">Wrong Item / Quantity</option>
            <option value="NOT_DELIVERED">Not Delivered</option>
          </Select>
          <Textarea label="Description" required value={disputeDesc} onChange={(e) => setDisputeDesc(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDisputeOrder(null)}>
              Cancel
            </Button>
            <Button disabled={!disputeDesc} loading={disputeMutation.isPending} onClick={() => disputeMutation.mutate()}>
              Submit Dispute
            </Button>
          </div>
        </div>
      </Modal>

      {/* Cart Drawer */}
      <Drawer open={cartOpen} onClose={() => setCartOpen(false)} title="Shopping Cart">
        <div className="flex h-full flex-col justify-between gap-4">
          <div className="space-y-3">
            {cart && !cart.paymentGatewayConfigured && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
                <Info className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Payment gateway is currently unconfigured. Checking out records your order cleanly without fake card/UPI
                  capture.
                </span>
              </div>
            )}
            {(cart?.items || []).map((ci) => (
              <div
                key={ci.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]"
              >
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="truncate font-bold">{ci.productName}</p>
                  <p className="text-[#667085] dark:text-[#A9B4C4]">
                    {formatCurrencyINR(ci.unitPriceInr)} × {ci.quantity} ({ci.unit}) ={" "}
                    <strong>{formatCurrencyINR(ci.lineTotalInr)}</strong>
                  </p>
                  {ci.wholesaleApplied && <Badge tone="green">Wholesale Tier Applied</Badge>}
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      ci.quantity > 1
                        ? updateCartItem.mutate({ id: ci.id, qty: ci.quantity - 1 })
                        : removeCartItem.mutate(ci.id)
                    }
                    className="h-7 w-7 rounded-lg border font-bold"
                  >
                    -
                  </button>
                  <span className="w-5 text-center font-semibold">{ci.quantity}</span>
                  <button
                    type="button"
                    onClick={() => updateCartItem.mutate({ id: ci.id, qty: ci.quantity + 1 })}
                    className="h-7 w-7 rounded-lg border font-bold"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={() => removeCartItem.mutate(ci.id)}
                    aria-label="Remove item"
                    className="p-1 text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
            {(!cart || cart.items.length === 0) && (
              <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">Your shopping cart is empty.</p>
            )}
          </div>

          {cart && cart.items.length > 0 && (
            <div className="space-y-3 border-t border-[#E5E1D8] pt-4 dark:border-[#2C415A]">
              <div className="flex items-center justify-between text-base font-bold">
                <span>Subtotal (INR)</span>
                <span>{formatCurrencyINR(cart.subtotalInr)}</span>
              </div>
              <Button className="w-full" onClick={() => setCheckoutOpen(true)}>
                Proceed to Order Details
              </Button>
            </div>
          )}
        </div>
      </Drawer>

      {/* Checkout Modal */}
      <Modal open={checkoutOpen} onClose={() => setCheckoutOpen(false)} title="Confirm Order & Delivery Details">
        <form onSubmit={checkoutForm.handleSubmit((v) => checkoutMutation.mutate(v))} className="space-y-4">
          <Select label="Fulfillment / Delivery Method" {...checkoutForm.register("deliveryMode")}>
            <option value="FARMWISE_PARTNER">FarmWise Delivery Partner</option>
            <option value="FARMER_MANAGED">Farmer-Managed Direct Delivery</option>
            <option value="CUSTOMER_PICKUP">Customer Farm-Gate Pickup</option>
          </Select>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Recipient Name" required {...checkoutForm.register("shippingName", { required: true })} />
            <Input label="Phone Number" required {...checkoutForm.register("shippingPhone", { required: true })} />
          </div>
          <Textarea label="Delivery Address" required {...checkoutForm.register("shippingAddress", { required: true })} />
          <div className="grid gap-4 sm:grid-cols-3">
            <Input label="City" required {...checkoutForm.register("shippingCity", { required: true })} />
            <Input label="State" required {...checkoutForm.register("shippingState", { required: true })} />
            <Input label="PIN Code" required {...checkoutForm.register("shippingPostalCode", { required: true })} />
          </div>
          <Input label="Order Notes (Optional)" {...checkoutForm.register("notes")} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setCheckoutOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={checkoutMutation.isPending}>
              Place Order ({formatCurrencyINR(cart?.subtotalInr)})
            </Button>
          </div>
        </form>
      </Modal>

      {/* Buyer Produce Inquiry Modal */}
      <Modal
        open={Boolean(inquiryTarget)}
        onClose={() => setInquiryTarget(null)}
        title={`Inquire About ${inquiryTarget?.cropName || ""}`}
      >
        <form onSubmit={inquiryForm.handleSubmit((v) => inquiryMutation.mutate(v))} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label={`Requested Quantity (${inquiryTarget?.unit || ""})`}
              type="number"
              step="0.01"
              required
              {...inquiryForm.register("requestedQuantity", { required: true })}
            />
            <Input
              label="Offered Price (INR ₹, optional)"
              type="number"
              step="0.01"
              {...inquiryForm.register("offeredPriceInr")}
            />
          </div>
          <Textarea label="Message to Farmer" required {...inquiryForm.register("message", { required: true })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setInquiryTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={inquiryMutation.isPending}>
              Send Inquiry
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
