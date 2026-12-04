import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, MapPin, ShieldCheck, ShoppingBag, Star } from "lucide-react";
import { marketplaceApi, publicApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Breadcrumbs, Skeleton } from "@/components/ui/Feedback";

export function FarmerStorefrontPublicPage() {
  const { slugOrId = "" } = useParams();
  const { isAuthenticated } = useAuth();
  const { success, error } = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  const { data, isLoading } = useQuery({
    queryKey: ["public", "farmer", slugOrId],
    queryFn: () => publicApi.getFarmer(slugOrId),
    enabled: Boolean(slugOrId),
  });

  const addCart = useMutation({
    mutationFn: (productId: string) => marketplaceApi.addToCart(productId, 1),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["marketplace", "cart"] });
      success("Added direct farm product to cart");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const submitReview = useMutation({
    mutationFn: () =>
      marketplaceApi.addFarmerReview(data!.storefront.userId, { rating, title, comment }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["public", "farmer", slugOrId] });
      setTitle("");
      setComment("");
      success("Farmer review submitted");
    },
    onError: (err) => error("Review failed", extractErrorMessage(err)),
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-6xl space-y-4 px-4 py-10">
        <Skeleton className="h-44" />
        <Skeleton className="h-72" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold">Farmer Storefront Not Found</h1>
        <Link to="/marketplace" className="mt-4 inline-block">
          <Button>Back to Marketplace</Button>
        </Link>
      </div>
    );
  }

  const { storefront: sf, products, reviews } = data;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumbs items={[{ label: "Marketplace", to: "/marketplace" }, { label: sf.farmBrandName }]} />

      <Card className="space-y-4 bg-gradient-to-br from-[#17283D] to-[#263B53] text-white" padding="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {sf.verified && (
                <Badge tone="teal">
                  <ShieldCheck className="h-3.5 w-3.5" /> Admin-Verified Farmer Store
                </Badge>
              )}
              {sf.organicCertified && <Badge tone="amber">Organic Certified</Badge>}
            </div>
            <h1 className="font-display text-3xl font-bold">{sf.farmBrandName}</h1>
            <p className="text-sm text-[#CBD5E1]">
              Farmer: {sf.farmerDisplayName} •{" "}
              <span className="inline-flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5 text-[#F18B45]" />
                {[sf.village, sf.mandal, sf.district, sf.state].filter(Boolean).join(", ")}
              </span>
            </p>
            {sf.tagline && <p className="text-sm font-medium text-[#E5E1D8]">{sf.tagline}</p>}
          </div>
          <div className="rounded-2xl bg-black/20 p-4 text-right text-xs backdrop-blur">
            <p className="flex items-center justify-end gap-1 text-base font-bold">
              <Star className="h-4 w-4 fill-[#F18B45] text-[#F18B45]" />
              {sf.avgRating?.toFixed(1) || "New"} ({sf.reviewCount} reviews)
            </p>
            <p className="mt-1 text-[#CBD5E1]">
              {sf.supportsFarmerDelivery ? "Farmer Delivery Available • " : ""}
              {sf.supportsFarmgatePickup ? "Farm-Gate Pickup Supported" : ""}
            </p>
          </div>
        </div>
        {sf.bio && <p className="max-w-3xl text-sm text-[#E5E1D8]">{sf.bio}</p>}
        {sf.farmingPractices && (
          <p className="text-xs text-[#A9B4C4]">
            <strong>Farming Practices:</strong> {sf.farmingPractices}
          </p>
        )}
      </Card>

      <div className="space-y-4">
        <h2 className="font-display text-2xl font-bold">Direct Harvest Catalog ({products.length})</h2>
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {products.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2 text-xs">
                  <Badge tone="navy">{p.categoryName}</Badge>
                  {p.organicVerified && (
                    <span className="inline-flex items-center gap-1 font-semibold text-[#2F8F83] dark:text-[#45B1A3]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Organic Verified
                    </span>
                  )}
                </div>
                <Link to={`/marketplace/product/${p.id}`}>
                  <h3 className="mt-2 text-lg font-bold hover:underline">{p.name}</h3>
                </Link>
                <p className="mt-1 text-xs text-[#667085] dark:text-[#A9B4C4]">{p.description}</p>
              </div>
              <div className="flex items-center justify-between border-t border-[#E5E1D8] pt-3 dark:border-[#2C415A]">
                <div>
                  <p className="font-display text-xl font-bold">{formatCurrencyINR(p.priceInr)}</p>
                  <p className="text-[11px] text-[#667085]">
                    per {p.unit} • {p.stockQuantity} available
                  </p>
                </div>
                <Button
                  size="sm"
                  disabled={p.stockQuantity <= 0}
                  onClick={() => {
                    if (!isAuthenticated) navigate(`/login?redirect=/farmers/${sf.storefrontSlug}`);
                    else addCart.mutate(p.id);
                  }}
                  icon={<ShoppingBag className="h-3.5 w-3.5" />}
                >
                  Add to Cart
                </Button>
              </div>
            </Card>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-7">
          <h2 className="font-display text-xl font-bold">Buyer Reviews</h2>
          {reviews.length === 0 ? (
            <Card className="text-sm text-[#667085]">No buyer reviews yet.</Card>
          ) : (
            reviews.map((r) => (
              <Card key={r.id} className="space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold">{r.title}</span>
                  <Badge tone="amber">{r.rating} ★</Badge>
                </div>
                <p className="text-sm">{r.comment}</p>
                <p className="text-xs text-[#667085]">
                  By {r.reviewerName} • {formatDate(r.createdAt)}
                </p>
              </Card>
            ))
          )}
        </div>

        <Card className="h-fit space-y-3 lg:col-span-5">
          <h3 className="font-bold">Rate & Review Farmer</h3>
          {!isAuthenticated ? (
            <Link to={`/login?redirect=/farmers/${sf.storefrontSlug}`}>
              <Button variant="outline" className="w-full">
                Sign In to Leave a Review
              </Button>
            </Link>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                submitReview.mutate();
              }}
              className="space-y-3"
            >
              <div>
                <label className="mb-1 block text-xs font-semibold">Rating (1–5)</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="h-10 w-24 rounded-xl border border-[#E5E1D8] px-3 text-sm dark:border-[#2C415A] dark:bg-[#0F1B2B]"
                />
              </div>
              <Input label="Review Title" required value={title} onChange={(e) => setTitle(e.target.value)} />
              <Textarea label="Review Comment" required value={comment} onChange={(e) => setComment(e.target.value)} />
              <Button type="submit" loading={submitReview.isPending} className="w-full">
                Submit Review
              </Button>
            </form>
          )}
        </Card>
      </div>
    </div>
  );
}
