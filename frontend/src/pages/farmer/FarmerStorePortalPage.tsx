import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { CheckCircle2, ExternalLink, IndianRupee, PackageCheck, Plus, ShieldCheck, Store, Trash2 } from "lucide-react";
import { farmerApi, marketplaceApi, storageApi, userApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Breadcrumbs } from "@/components/ui/Feedback";

export function FarmerStorePortalPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [tab, setTab] = useState<"storefront" | "products" | "orders" | "earnings">("storefront");
  const [prodModal, setProdModal] = useState(false);

  const { data: profile } = useQuery({ queryKey: ["farmer", "profile"], queryFn: userApi.getFarmerProfile });
  const { data: categories } = useQuery({ queryKey: ["marketplace", "categories"], queryFn: marketplaceApi.categories });
  const { data: products } = useQuery({ queryKey: ["farmer", "direct-products"], queryFn: farmerApi.myDirectProducts });
  const { data: sellerOrders } = useQuery({ queryKey: ["farmer", "seller-orders"], queryFn: farmerApi.mySellerOrders });
  const { data: earnings } = useQuery({ queryKey: ["farmer", "earnings"], queryFn: farmerApi.earnings });
  const { data: payouts } = useQuery({ queryKey: ["farmer", "payouts"], queryFn: farmerApi.payouts });

  const prodForm = useForm({
    defaultValues: {
      categoryId: "",
      name: "",
      description: "",
      unit: "5 kg",
      priceInr: 450,
      wholesalePriceInr: 390,
      minOrderQty: 1,
      stockQuantity: 40,
      harvestDate: new Date().toISOString().slice(0, 10),
      qualityGrade: "A+",
      organicClaim: false,
      district: "Warangal",
      state: "Telangana",
      deliveryOptions: "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP",
    },
  });

  const updateStorefront = useMutation({
    mutationFn: userApi.updateFarmerProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "profile"] });
      success("Storefront saved");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const uploadDocMutation = useMutation({
    mutationFn: async (file: File) => {
      const up = await storageApi.upload(file, "FARMER_VERIFY_DOC", profile?.id);
      return userApi.updateFarmerProfile({
        farmBrandName: profile?.farmBrandName || "My Farm Store",
        state: profile?.state || "Telangana",
        verificationDocumentUrl: up.publicUrl || up.storageKey,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "profile"] });
      success("Verification document uploaded for Admin review");
    },
    onError: (err) => error("Upload failed", extractErrorMessage(err)),
  });

  const createProd = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      farmerApi.createDirectProduct({
        ...v,
        priceInr: Number(v.priceInr),
        wholesalePriceInr: v.wholesalePriceInr ? Number(v.wholesalePriceInr) : null,
        minOrderQty: Number(v.minOrderQty || 1),
        stockQuantity: Number(v.stockQuantity),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "direct-products"] });
      setProdModal(false);
      prodForm.reset();
      success("Direct product listed (awaiting admin approval if first-time)");
    },
    onError: (err) => error("Create failed", extractErrorMessage(err)),
  });

  const toggleProd = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => farmerApi.toggleDirectProduct(id, active),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["farmer", "direct-products"] }),
  });

  const deleteProd = useMutation({
    mutationFn: farmerApi.deleteDirectProduct,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["farmer", "direct-products"] }),
  });

  const advanceOrder = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => farmerApi.updateSellerOrderStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "seller-orders"] });
      success("Fulfillment status updated");
    },
    onError: (err) => error("Update failed", extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/app/farmer" }, { label: "My Farmer Store" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Farmer Direct Storefront & Payouts</h1>
          <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
            Manage your public farm brand, direct retail & wholesale listings, split seller orders, and commission-transparent payouts.
          </p>
        </div>
        <div className="flex gap-2">
          {profile?.storefrontSlug && (
            <Link to={`/farmers/${profile.storefrontSlug}`}>
              <Button variant="outline" icon={<ExternalLink className="h-4 w-4" />}>
                View Public Storefront
              </Button>
            </Link>
          )}
          <Button onClick={() => setProdModal(true)} icon={<Plus className="h-4 w-4" />}>
            Add Direct Product
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        {[
          { id: "storefront", label: "Storefront & Verification" },
          { id: "products", label: `Direct Products (${products?.length ?? 0})` },
          { id: "orders", label: `Orders to Fulfill (${sellerOrders?.length ?? 0})` },
          { id: "earnings", label: "Earnings & Payouts" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${
              tab === t.id ? "bg-[#17283D] text-white dark:bg-[#F18B45]" : "text-[#667085] hover:bg-[#F5F1E8]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "storefront" && profile && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="space-y-4 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 font-bold">
                <Store className="h-5 w-5 text-[#F18B45]" />
                {profile.farmBrandName}
              </div>
              <div className="flex gap-1.5">
                <Badge tone={profile.verified ? "green" : "amber"}>
                  {profile.verified ? "Admin Verified Farm" : profile.verificationStatus}
                </Badge>
                {profile.organicCertified && <Badge tone="green">Organic Certified</Badge>}
              </div>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const fd = new FormData(e.currentTarget);
                updateStorefront.mutate({
                  farmBrandName: String(fd.get("farmBrandName") || profile.farmBrandName),
                  tagline: String(fd.get("tagline") || ""),
                  bio: String(fd.get("bio") || ""),
                  village: String(fd.get("village") || ""),
                  mandal: String(fd.get("mandal") || ""),
                  district: String(fd.get("district") || ""),
                  state: String(fd.get("state") || "Telangana"),
                  farmingPractices: String(fd.get("farmingPractices") || ""),
                  supportsFarmerDelivery: fd.get("supportsFarmerDelivery") === "on",
                  supportsFarmgatePickup: fd.get("supportsFarmgatePickup") === "on",
                });
              }}
              className="space-y-3"
            >
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Farm Brand Name" name="farmBrandName" defaultValue={profile.farmBrandName} required />
                <Input label="Tagline" name="tagline" defaultValue={profile.tagline || ""} />
              </div>
              <div className="grid gap-3 sm:grid-cols-4">
                <Input label="Village" name="village" defaultValue={profile.village || ""} />
                <Input label="Mandal" name="mandal" defaultValue={profile.mandal || ""} />
                <Input label="District" name="district" defaultValue={profile.district || ""} />
                <Input label="State" name="state" defaultValue={profile.state} required />
              </div>
              <Textarea label="Farm Bio & Harvest Promise" name="bio" defaultValue={profile.bio || ""} />
              <Input label="Farming Practices" name="farmingPractices" defaultValue={profile.farmingPractices || ""} />
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="supportsFarmerDelivery" defaultChecked={profile.supportsFarmerDelivery} />
                  Support Farmer-Managed Delivery
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" name="supportsFarmgatePickup" defaultChecked={profile.supportsFarmgatePickup} />
                  Support Farm-Gate Customer Pickup
                </label>
              </div>
              <Button type="submit" loading={updateStorefront.isPending}>
                Save Storefront Settings
              </Button>
            </form>
          </Card>

          <Card className="h-fit space-y-3 lg:col-span-4">
            <div className="flex items-center gap-2 font-bold">
              <ShieldCheck className="h-5 w-5 text-[#F18B45]" />
              Verification Document
            </div>
            <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
              Upload Aadhaar/Rythu Passbook or Organic NPOP certificate for Admin verification. Organic badges only
              appear after Admin approval.
            </p>
            <input
              type="file"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) uploadDocMutation.mutate(f);
              }}
              className="block w-full rounded-xl border border-[#E5E1D8] bg-white p-2 text-xs dark:border-[#2C415A] dark:bg-[#0F1B2B]"
            />
          </Card>
        </div>
      )}

      {tab === "products" && (
        <div className="grid gap-4 md:grid-cols-2">
          {(products || []).map((p) => (
            <Card key={p.id} className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold">{p.name}</h3>
                  <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                    Retail: {formatCurrencyINR(p.priceInr)} / {p.unit} • Stock: {p.stockQuantity}
                  </p>
                </div>
                <Badge tone={p.approvalStatus === "APPROVED" ? "green" : "amber"}>{p.approvalStatus}</Badge>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="outline" onClick={() => toggleProd.mutate({ id: p.id, active: !p.active })}>
                  {p.active ? "Pause Listing" : "Activate Listing"}
                </Button>
                <Button size="sm" variant="ghost" onClick={() => deleteProd.mutate(p.id)} icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />} />
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-4">
          {(sellerOrders || []).map((so) => (
            <Card key={so.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">{so.sellerOrderNumber}</h3>
                  <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                    {formatDate(so.createdAt)} • Mode: {so.deliveryMode}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone="green">{so.status}</Badge>
                  <span className="text-xs font-bold">
                    Net: {formatCurrencyINR(so.netSellerAmountInr)} (Fee {so.commissionRatePct}%)
                  </span>
                </div>
              </div>
              <div className="space-y-1 text-xs">
                {so.items.map((item) => (
                  <div key={item.id} className="flex justify-between">
                    <span>{item.productName} × {item.quantity}</span>
                    <span>{formatCurrencyINR(item.lineTotalInr)}</span>
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2">
                {["CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"].map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={so.status === st ? "primary" : "outline"}
                    onClick={() => advanceOrder.mutate({ id: so.id, status: st })}
                  >
                    {st}
                  </Button>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "earnings" && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <span className="text-xs text-[#667085]">Gross Sales</span>
              <p className="mt-1 font-display text-2xl font-bold">{formatCurrencyINR(earnings?.totalGrossInr)}</p>
            </Card>
            <Card>
              <span className="text-xs text-[#667085]">Transparent Commission</span>
              <p className="mt-1 font-display text-2xl font-bold">{formatCurrencyINR(earnings?.totalCommissionInr)}</p>
            </Card>
            <Card>
              <span className="text-xs text-[#667085]">Pending Settlement</span>
              <p className="mt-1 font-display text-2xl font-bold text-amber-600">{formatCurrencyINR(earnings?.pendingSettlementInr)}</p>
            </Card>
            <Card>
              <span className="text-xs text-[#667085]">Total Settled</span>
              <p className="mt-1 font-display text-2xl font-bold text-[#F18B45]">{formatCurrencyINR(earnings?.settledInr)}</p>
            </Card>
          </div>

          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold">
              <IndianRupee className="h-4 w-4 text-[#F18B45]" />
              Commission Ledger
            </h2>
            {(earnings?.earnings || []).map((e) => (
              <div key={e.id} className="flex flex-wrap items-center justify-between rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                <span>Gross {formatCurrencyINR(e.grossAmountInr)} • Fee {e.commissionRatePct}% ({formatCurrencyINR(e.commissionAmountInr)})</span>
                <div className="flex items-center gap-2">
                  <Badge tone={e.settlementStatus === "SETTLED" ? "green" : "amber"}>{e.settlementStatus}</Badge>
                  <strong>Net {formatCurrencyINR(e.netPayableInr)}</strong>
                </div>
              </div>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold">
              <PackageCheck className="h-4 w-4 text-[#F18B45]" />
              Payout History
            </h2>
            {(payouts || []).map((po) => (
              <div key={po.id} className="flex items-center justify-between rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                <span>{po.payoutReference} • {po.payoutMethod} • {formatDate(po.createdAt)}</span>
                <div className="flex items-center gap-2">
                  <Badge tone="green">{po.status}</Badge>
                  <strong>{formatCurrencyINR(po.amountInr)}</strong>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      <Modal open={prodModal} onClose={() => setProdModal(false)} title="List Direct Farm Product">
        <form onSubmit={prodForm.handleSubmit((v) => createProd.mutate(v))} className="space-y-3">
          <Select label="Category" required {...prodForm.register("categoryId", { required: true })}>
            <option value="">Select category...</option>
            {(categories || []).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Input label="Product Name" required {...prodForm.register("name", { required: true })} />
          <Textarea label="Description" required {...prodForm.register("description", { required: true })} />
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Unit" required {...prodForm.register("unit", { required: true })} />
            <Input label="Retail Price (₹)" type="number" step="0.01" required {...prodForm.register("priceInr", { required: true })} />
            <Input label="Wholesale Price (₹)" type="number" step="0.01" {...prodForm.register("wholesalePriceInr")} />
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Stock Qty" type="number" required {...prodForm.register("stockQuantity", { required: true })} />
            <Input label="District" {...prodForm.register("district")} />
            <Input label="State" {...prodForm.register("state")} />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <input type="checkbox" {...prodForm.register("organicClaim")} />
            <CheckCircle2 className="h-3.5 w-3.5 text-[#F18B45]" />
            Claim Organic Production (requires Admin verification before public Organic Verified badge appears)
          </label>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setProdModal(false)}>Cancel</Button>
            <Button type="submit" loading={createProd.isPending}>Publish Product</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
