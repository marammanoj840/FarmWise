import { useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Calendar,
  CheckCircle2,
  Heart,
  MapPin,
  Package,
  ShieldCheck,
  ShoppingCart,
  Star,
  Store,
  Truck,
} from "lucide-react";
import { logisticsApi, marketplaceApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Breadcrumbs, Skeleton } from "@/components/ui/Feedback";

const DELIVERY_MODE_LABELS: Record<string, string> = {
  FARMWISE_PARTNER: "FarmWise Delivery Partner",
  FARMER_MANAGED: "Farmer-Managed Direct Delivery",
  CUSTOMER_PICKUP: "Customer Farm-Gate Pickup",
};

export function ProductDetailPage() {
  const { id = "" } = useParams();
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [qty, setQty] = useState(1);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const { data: product, isLoading } = useQuery({
    queryKey: ["marketplace", "product", id],
    queryFn: () => marketplaceApi.getProduct(id),
    enabled: Boolean(id),
  });
  const { data: reviews } = useQuery({
    queryKey: ["marketplace", "product-reviews", id],
    queryFn: () => marketplaceApi.productReviews(id),
    enabled: Boolean(id),
  });
  const { data: zones } = useQuery({
    queryKey: ["logistics", "zones"],
    queryFn: logisticsApi.zones,
  });

  const addCart = useMutation({
    mutationFn: () => marketplaceApi.addToCart(id, qty),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] });
      success("Added to cart", `${qty} × ${product?.unit || "unit"} added.`);
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const saveWishlist = useMutation({
    mutationFn: () => marketplaceApi.addToWishlist(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "wishlist"] });
      success("Saved to wishlist");
    },
    onError: (err) => error("Wishlist update failed", extractErrorMessage(err)),
  });

  const addReview = useMutation({
    mutationFn: () => marketplaceApi.addProductReview(id, { rating, title, comment }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "product-reviews", id] });
      setTitle("");
      setComment("");
      success("Review posted");
    },
    onError: (err) => error("Review failed", extractErrorMessage(err)),
  });

  const gallery = useMemo(() => {
    if (!product) return [];
    const list = [...(product.images || [])];
    if (product.imageUrl && !list.includes(product.imageUrl)) {
      list.unshift(product.imageUrl);
    }
    return list;
  }, [product]);

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-96" />
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Product Not Found</h1>
        <Link to="/marketplace" className="mt-4 inline-block">
          <Button>Back to Marketplace</Button>
        </Link>
      </div>
    );
  }

  const stock = product.stockQuantity ?? (product as unknown as { stockQty?: number }).stockQty ?? 0;
  const minWholesaleQty =
    product.minOrderQty ?? (product as unknown as { wholesaleMinQty?: number }).wholesaleMinQty ?? 1;
  const wholesaleActive =
    Boolean(product.wholesalePriceInr) && minWholesaleQty > 1 && qty >= minWholesaleQty;
  const effectiveUnitPrice = wholesaleActive && product.wholesalePriceInr ? product.wholesalePriceInr : product.priceInr;
  const supportedModes = (product.deliveryOptions || "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP")
    .split(",")
    .map((m) => m.trim())
    .filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Marketplace", to: "/marketplace" }, { label: product.name }]} />

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <Card padding="p-0" className="overflow-hidden">
            {gallery[activeImageIdx] && !brokenImages[gallery[activeImageIdx]] ? (
              <img
                src={gallery[activeImageIdx]}
                alt={product.name}
                className="h-80 w-full object-cover sm:h-96"
                onError={() => {
                  const src = gallery[activeImageIdx];
                  if (src) setBrokenImages((prev) => ({ ...prev, [src]: true }));
                }}
              />
            ) : (
              <div className="flex h-80 items-center justify-center bg-[#F5F1E8] dark:bg-[#263B53] sm:h-96">
                <Store className="h-16 w-16 text-[#F18B45]" />
              </div>
            )}
          </Card>

          {gallery.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1">
              {gallery.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`h-16 w-20 shrink-0 overflow-hidden rounded-xl border-2 transition ${
                    idx === activeImageIdx ? "border-[#17283D] dark:border-[#F18B45]" : "border-transparent opacity-70"
                  }`}
                >
                  <img src={src} alt={`${product.name} ${idx + 1}`} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <Card className="space-y-5 lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2">
            {product.categoryName && <Badge tone="navy">{product.categoryName}</Badge>}
            <Badge tone="slate">{product.sellerType === "FARMER" ? "Direct Farmer Harvest" : "Agri Input"}</Badge>
            <Badge tone="blue">{product.approvalStatus || "APPROVED"}</Badge>
            {product.organicVerified && <Badge tone="teal">Admin-Verified Organic</Badge>}
            {product.supplierVerified && (
              <Badge tone="teal">
                <ShieldCheck className="h-3.5 w-3.5" /> Verified Seller
              </Badge>
            )}
          </div>

          <div>
            <h1 className="font-display text-3xl font-bold">{product.name}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[#667085] dark:text-[#A9B4C4]">{product.description}</p>
          </div>

          {/* Pricing Grid (Retail & Wholesale) */}
          <div className="grid gap-3 rounded-xl bg-[#F5F1E8] p-4 dark:bg-[#263B53] sm:grid-cols-2">
            <div>
              <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Retail Price</span>
              <p className="font-display text-2xl font-bold">
                {formatCurrencyINR(product.priceInr)}{" "}
                <span className="text-sm font-normal">/ {product.unit}</span>
              </p>
            </div>
            {product.wholesalePriceInr ? (
              <div>
                <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  Wholesale Tier (MOQ: {minWholesaleQty} {product.unit})
                </span>
                <p className="font-display text-xl font-bold text-[#17283D] dark:text-[#F18B45]">
                  {formatCurrencyINR(product.wholesalePriceInr)}{" "}
                  <span className="text-xs font-normal">/ {product.unit}</span>
                </p>
              </div>
            ) : (
              <div>
                <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Availability</span>
                <p className="mt-0.5 font-bold">
                  {stock > 0 ? `${stock} ${product.unit} in stock` : "Currently Out of Stock"}
                </p>
              </div>
            )}
          </div>

          {/* Origin, Harvest & Fulfillment Info */}
          <div className="space-y-2 rounded-xl border border-[#E5E1D8] p-3.5 text-xs text-[#667085] dark:border-[#2C415A] dark:text-[#A9B4C4]">
            <p className="flex flex-wrap items-center gap-1.5">
              <Store className="h-3.5 w-3.5 text-[#F18B45]" />
              <strong>Seller:</strong> {product.farmerName || product.supplierName}
              {product.storefrontSlug && (
                <Link to={`/farmers/${product.storefrontSlug}`} className="font-bold text-[#F18B45] hover:underline">
                  (Visit Farmer Storefront →)
                </Link>
              )}
            </p>
            {(product.district || product.state) && (
              <p className="flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-[#F18B45]" />
                <strong>Origin:</strong> {[product.district, product.state].filter(Boolean).join(", ")}
              </p>
            )}
            {product.harvestDate && (
              <p className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-[#F18B45]" />
                <strong>Harvest Date:</strong> {formatDate(product.harvestDate)}
                {product.qualityGrade ? ` • Grade: ${product.qualityGrade}` : ""}
              </p>
            )}
            <p className="flex items-center gap-1.5">
              <Package className="h-3.5 w-3.5 text-[#F18B45]" />
              <strong>Available Stock:</strong> {stock} {product.unit}
              {product.expectedAvailabilityDate ? ` • Next lot: ${formatDate(product.expectedAvailabilityDate)}` : ""}
            </p>
            <div className="flex flex-wrap items-center gap-1.5 pt-1">
              <Truck className="h-3.5 w-3.5 text-[#F18B45]" />
              <strong>Fulfillment Options:</strong>
              {supportedModes.map((mode) => (
                <Badge key={mode} tone="slate">
                  {DELIVERY_MODE_LABELS[mode] || mode}
                </Badge>
              ))}
            </div>
            {zones && zones.length > 0 && product.district && (
              <p className="text-[11px]">
                <strong>Active Service Zones:</strong>{" "}
                {zones
                  .filter((z) => z.active)
                  .slice(0, 3)
                  .map((z) => `${z.district} (~${z.estimatedHours}h, ${formatCurrencyINR(z.baseFeeInr)})`)
                  .join(" • ")}
              </p>
            )}
          </div>

          {/* Quantity & Unit Selector + Wholesale Quick-Apply */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <label htmlFor="detail-qty" className="font-semibold">
                Select Quantity ({product.unit})
              </label>
              {product.wholesalePriceInr && minWholesaleQty > 1 && stock >= minWholesaleQty && (
                <button
                  type="button"
                  onClick={() => setQty(minWholesaleQty)}
                  className="font-semibold text-[#F18B45] hover:underline dark:text-[#F18B45]"
                >
                  Apply Wholesale MOQ ({minWholesaleQty} {product.unit})
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center rounded-xl border border-[#E5E1D8] bg-white dark:border-[#2C415A] dark:bg-[#0F1B2B]">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  className="h-11 w-10 font-bold hover:bg-[#F5F1E8] dark:hover:bg-[#263B53]"
                >
                  −
                </button>
                <input
                  id="detail-qty"
                  type="number"
                  min={1}
                  max={Math.max(1, stock)}
                  value={qty}
                  onChange={(e) => setQty(Math.max(1, Math.min(Math.max(1, stock), Number(e.target.value) || 1)))}
                  className="h-11 w-16 bg-transparent text-center text-sm font-semibold focus:outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQty((q) => Math.min(Math.max(1, stock), q + 1))}
                  className="h-11 w-10 font-bold hover:bg-[#F5F1E8] dark:hover:bg-[#263B53]"
                >
                  +
                </button>
              </div>

              <Button
                size="lg"
                disabled={stock <= 0}
                loading={addCart.isPending}
                onClick={() => {
                  if (!isAuthenticated) navigate(`/login?redirect=/marketplace/product/${product.id}`);
                  else addCart.mutate();
                }}
                icon={<ShoppingCart className="h-4 w-4" />}
              >
                {stock <= 0
                  ? "Out of Stock"
                  : `Add to Cart • ${formatCurrencyINR(effectiveUnitPrice * qty)}`}
              </Button>

              <Button
                size="lg"
                variant="outline"
                onClick={() => {
                  if (!isAuthenticated) navigate(`/login?redirect=/marketplace/product/${product.id}`);
                  else saveWishlist.mutate();
                }}
                icon={<Heart className="h-4 w-4" />}
              >
                Save
              </Button>

              {isAuthenticated && (
                <Link to="/app/marketplace?cart=1">
                  <Button size="lg" variant="secondary">
                    View Cart &amp; Checkout
                  </Button>
                </Link>
              )}
            </div>

            {wholesaleActive && (
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F18B45] dark:text-[#F18B45]">
                <CheckCircle2 className="h-3.5 w-3.5" /> Wholesale tier price applied (
                {formatCurrencyINR(effectiveUnitPrice)} / {product.unit})
              </p>
            )}
          </div>
        </Card>
      </div>

      {/* Reviews */}
      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <h2 className="flex items-center gap-2 font-display text-xl font-bold">
            <Star className="h-5 w-5 text-amber-500" />
            Product Reviews ({reviews?.length ?? 0})
          </h2>
          {!reviews || reviews.length === 0 ? (
            <Card className="text-sm text-[#667085] dark:text-[#A9B4C4]">
              No buyer reviews yet for this product.
            </Card>
          ) : (
            reviews.map((r) => (
              <Card key={r.id} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{r.title}</span>
                  <Badge tone="amber">{r.rating} ★</Badge>
                </div>
                <p className="text-sm">{r.comment}</p>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  By {r.reviewerName} • {formatDate(r.createdAt)}
                </p>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit space-y-3 lg:col-span-5">
          <h3 className="font-bold">Write a Product Review</h3>
          {!isAuthenticated ? (
            <Link to={`/login?redirect=/marketplace/product/${product.id}`}>
              <Button variant="outline" className="w-full">
                Sign In to Review
              </Button>
            </Link>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                addReview.mutate();
              }}
              className="space-y-3"
            >
              <Input
                label="Rating (1–5)"
                type="number"
                min={1}
                max={5}
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
              />
              <Input label="Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
              <Textarea label="Review" required value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button type="submit" loading={addReview.isPending} className="w-full">
                Post Review
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
