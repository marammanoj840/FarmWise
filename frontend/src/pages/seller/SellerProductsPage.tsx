import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  ExternalLink,
  Info,
  LayoutGrid,
  List,
  Package,
  Plus,
  Search,
  Store,
  Trash2,
  Upload,
} from "lucide-react";
import { farmerApi, marketplaceApi, storageApi, userApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import type { Product } from "@/types/api";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Breadcrumbs, EmptyState, Pagination, Skeleton } from "@/components/ui/Feedback";

interface ProductFormValues {
  categoryId: string;
  name: string;
  description: string;
  unit: string;
  priceInr: string;
  wholesalePriceInr: string;
  minOrderQty: string;
  stockQuantity: string;
  harvestDate: string;
  expectedAvailabilityDate: string;
  qualityGrade: string;
  district: string;
  state: string;
  imageUrl: string;
  deliveryOptions: string;
  organicClaim: boolean;
}

const PAGE_SIZE = 8;

export function SellerProductsPage() {
  const { user } = useAuth();
  const isSupplierOnly = user?.primaryRole === "SUPPLIER" && !user?.roles?.includes("FARMER");
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const [viewMode, setViewMode] = useState<"grid" | "table">("table");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [stockFilter, setStockFilter] = useState<"ALL" | "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK">("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "PAUSED" | "PENDING">("ALL");
  const [page, setPage] = useState(0);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadedStorageNote, setUploadedStorageNote] = useState<string | null>(null);

  const { data: categories } = useQuery({
    queryKey: ["marketplace", "categories"],
    queryFn: marketplaceApi.categories,
  });

  const { data: storageStatus } = useQuery({
    queryKey: ["storage", "status"],
    queryFn: storageApi.status,
  });

  const { data: farmerProfile } = useQuery({
    queryKey: ["farmer", "profile"],
    queryFn: userApi.getFarmerProfile,
    enabled: !isSupplierOnly,
  });

  const {
    data: products,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["seller", "products", isSupplierOnly ? "supplier" : "farmer"],
    queryFn: () => (isSupplierOnly ? marketplaceApi.supplierProducts() : farmerApi.myDirectProducts()),
  });

  const form = useForm<ProductFormValues>({
    defaultValues: {
      categoryId: "",
      name: "",
      description: "",
      unit: "5 kg",
      priceInr: "450",
      wholesalePriceInr: "390",
      minOrderQty: "5",
      stockQuantity: "40",
      harvestDate: new Date().toISOString().slice(0, 10),
      expectedAvailabilityDate: "",
      qualityGrade: "Grade A",
      district: "Warangal",
      state: "Telangana",
      imageUrl: "",
      deliveryOptions: "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP",
      organicClaim: false,
    },
  });

  const openCreateModal = () => {
    setEditingProduct(null);
    setUploadedStorageNote(null);
    form.reset({
      categoryId: categories?.[0]?.id || "",
      name: "",
      description: "",
      unit: "5 kg",
      priceInr: "450",
      wholesalePriceInr: "",
      minOrderQty: "1",
      stockQuantity: "25",
      harvestDate: new Date().toISOString().slice(0, 10),
      expectedAvailabilityDate: "",
      qualityGrade: "Grade A",
      district: farmerProfile?.district || "Warangal",
      state: farmerProfile?.state || "Telangana",
      imageUrl: "",
      deliveryOptions: "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP",
      organicClaim: false,
    });
    setModalOpen(true);
  };

  const openEditModal = (p: Product) => {
    setEditingProduct(p);
    setUploadedStorageNote(null);
    form.reset({
      categoryId: p.categoryId,
      name: p.name,
      description: p.description,
      unit: p.unit,
      priceInr: String(p.priceInr),
      wholesalePriceInr: p.wholesalePriceInr ? String(p.wholesalePriceInr) : "",
      minOrderQty: String(p.minOrderQty || 1),
      stockQuantity: String(p.stockQuantity),
      harvestDate: p.harvestDate ? p.harvestDate.slice(0, 10) : "",
      expectedAvailabilityDate: p.expectedAvailabilityDate ? p.expectedAvailabilityDate.slice(0, 10) : "",
      qualityGrade: p.qualityGrade || "",
      district: p.district || "",
      state: p.state || "Telangana",
      imageUrl: p.imageUrl || "",
      deliveryOptions: p.deliveryOptions || "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP",
      organicClaim: Boolean(p.organicVerified),
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (file: File) => {
    setUploadingImage(true);
    setUploadedStorageNote(null);
    try {
      const uploaded = await storageApi.upload(file, "PRODUCT_IMAGE", editingProduct?.id);
      if (uploaded.publicUrl) {
        form.setValue("imageUrl", uploaded.publicUrl);
        setUploadedStorageNote(`Uploaded to S3: ${uploaded.originalFilename}`);
      } else {
        setUploadedStorageNote(
          `Metadata saved (${uploaded.storageKey}). S3 public bucket is unconfigured in dev — paste an HTTPS image URL below if you want a public preview image.`,
        );
      }
      success("Image upload processed", uploaded.originalFilename);
    } catch (err) {
      error("Image upload failed", extractErrorMessage(err));
    } finally {
      setUploadingImage(false);
    }
  };

  const saveMutation = useMutation({
    mutationFn: (v: ProductFormValues) => {
      const payload = {
        categoryId: v.categoryId,
        name: v.name.trim(),
        description: v.description.trim(),
        unit: v.unit.trim(),
        priceInr: Number(v.priceInr),
        wholesalePriceInr: v.wholesalePriceInr ? Number(v.wholesalePriceInr) : null,
        minOrderQty: Number(v.minOrderQty || 1),
        stockQuantity: Number(v.stockQuantity),
        harvestDate: v.harvestDate || null,
        expectedAvailabilityDate: v.expectedAvailabilityDate || null,
        qualityGrade: v.qualityGrade ? v.qualityGrade.trim() : null,
        district: v.district ? v.district.trim() : null,
        state: v.state ? v.state.trim() : null,
        imageUrl: v.imageUrl ? v.imageUrl.trim() : null,
        deliveryOptions: v.deliveryOptions || "FARMWISE_PARTNER,FARMER_MANAGED,CUSTOMER_PICKUP",
        organicClaim: v.organicClaim,
      };
      if (editingProduct) {
        return isSupplierOnly
          ? marketplaceApi.updateProduct(editingProduct.id, payload)
          : farmerApi.updateDirectProduct(editingProduct.id, payload);
      }
      return isSupplierOnly
        ? marketplaceApi.createProduct(payload)
        : farmerApi.createDirectProduct(payload);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      setModalOpen(false);
      success(editingProduct ? "Product updated" : "Product created");
    },
    onError: (err) => error("Could not save product", extractErrorMessage(err)),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) => farmerApi.toggleDirectProduct(id, active),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      success(updated.active ? "Listing activated" : "Listing paused");
    },
    onError: (err) => error("Status change failed", extractErrorMessage(err)),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => farmerApi.deleteDirectProduct(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "products"] });
      setDeleteTarget(null);
      success("Product archived");
    },
    onError: (err) => error("Archive failed", extractErrorMessage(err)),
  });

  const filtered = useMemo(() => {
    const list = products || [];
    return list.filter((p) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matches =
          p.name.toLowerCase().includes(q) ||
          p.categoryName.toLowerCase().includes(q) ||
          (p.district || "").toLowerCase().includes(q);
        if (!matches) return false;
      }
      if (categoryFilter && p.categoryId !== categoryFilter) return false;
      if (stockFilter === "IN_STOCK" && p.stockQuantity <= 5) return false;
      if (stockFilter === "LOW_STOCK" && (p.stockQuantity <= 0 || p.stockQuantity > 5)) return false;
      if (stockFilter === "OUT_OF_STOCK" && p.stockQuantity > 0) return false;
      if (statusFilter === "ACTIVE" && !p.active) return false;
      if (statusFilter === "PAUSED" && p.active) return false;
      if (statusFilter === "PENDING" && p.approvalStatus !== "PENDING") return false;
      return true;
    });
  }, [products, search, categoryFilter, stockFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const paginated = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Seller Product Management" },
        ]}
      />

      {/* Header & Workspace Nav */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="green">Seller Inventory Workspace</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Product & Inventory Management
          </h1>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#A9B4C4]">
            Create and maintain retail & wholesale listings, upload images via FarmWise storage, and monitor live stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/seller/orders">
            <Button variant="outline">Manage Orders</Button>
          </Link>
          {farmerProfile?.storefrontSlug && !isSupplierOnly && (
            <Link to={`/farmers/${farmerProfile.storefrontSlug}`}>
              <Button variant="outline" icon={<ExternalLink className="h-4 w-4" />}>
                Public Storefront
              </Button>
            </Link>
          )}
          <Button onClick={openCreateModal} icon={<Plus className="h-4 w-4" />}>
            Add Product
          </Button>
        </div>
      </div>

      {/* Sub-Navigation Pills */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        <Link
          to="/seller/products"
          className="rounded-xl bg-[#17283D] px-4 py-2 text-sm font-semibold text-white dark:bg-[#F18B45]"
        >
          Products ({products?.length ?? 0})
        </Link>
        <Link
          to="/seller/orders"
          className="rounded-xl px-4 py-2 text-sm font-semibold text-[#667085] hover:bg-[#F5F1E8] dark:text-[#A9B4C4] dark:hover:bg-[#263B53]"
        >
          Incoming Orders
        </Link>
        {!isSupplierOnly && (
          <Link
            to="/app/farmer/store"
            className="rounded-xl px-4 py-2 text-sm font-semibold text-[#667085] hover:bg-[#F5F1E8] dark:text-[#A9B4C4] dark:hover:bg-[#263B53]"
          >
            Storefront Branding & Payouts
          </Link>
        )}
      </div>

      {/* Storage Status Notice */}
      {storageStatus && !storageStatus.configured && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-950 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>Storage Integration Status:</strong> {storageStatus.message}. Product file uploads save metadata in
            PostgreSQL; you can also specify a direct HTTPS image URL for immediate preview.
          </span>
        </div>
      )}

      {/* Search, Filters & View Toggle */}
      <Card padding="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-4">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#667085]" />
            <input
              type="search"
              aria-label="Search seller products"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search name, category, district..."
              className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white pl-10 pr-4 text-sm dark:border-[#2C415A] dark:bg-[#0F1B2B]"
            />
          </div>

          <div className="md:col-span-3">
            <Select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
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
            <Select
              aria-label="Filter by availability"
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value as typeof stockFilter);
                setPage(0);
              }}
            >
              <option value="ALL">All Stock</option>
              <option value="IN_STOCK">In Stock (&gt;5)</option>
              <option value="LOW_STOCK">Low Stock (1–5)</option>
              <option value="OUT_OF_STOCK">Out of Stock</option>
            </Select>
          </div>

          <div className="md:col-span-2">
            <Select
              aria-label="Filter by listing status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as typeof statusFilter);
                setPage(0);
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="PAUSED">Paused</option>
              <option value="PENDING">Pending Approval</option>
            </Select>
          </div>

          <div className="flex items-center justify-end gap-1 md:col-span-1">
            <button
              type="button"
              aria-label="Table view"
              onClick={() => setViewMode("table")}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                viewMode === "table"
                  ? "border-[#17283D] bg-[#17283D] text-white dark:border-[#F18B45] dark:bg-[#F18B45]"
                  : "border-[#E5E1D8] bg-white dark:border-[#2C415A] dark:bg-[#0F1B2B]"
              }`}
            >
              <List className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode("grid")}
              className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border ${
                viewMode === "grid"
                  ? "border-[#17283D] bg-[#17283D] text-white dark:border-[#F18B45] dark:bg-[#F18B45]"
                  : "border-[#E5E1D8] bg-white dark:border-[#2C415A] dark:bg-[#0F1B2B]"
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
          </div>
        </div>
      </Card>

      {/* Content States: Loading / Error / Empty / Data */}
      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-64" />
        </div>
      ) : isError ? (
        <Card className="space-y-3 border-red-300 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30">
          <div className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300">
            <AlertCircle className="h-5 w-5" />
            Failed to load your product catalog
          </div>
          <p className="text-xs text-red-600 dark:text-red-300">{extractErrorMessage(queryError)}</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title={products && products.length > 0 ? "No products match your filters" : "No products listed yet"}
          description={
            products && products.length > 0
              ? "Try clearing search or stock filters to see your full inventory."
              : "Publish your first harvest or agricultural product to start accepting orders."
          }
          action={
            <Button onClick={openCreateModal} icon={<Plus className="h-4 w-4" />}>
              Add Your First Product
            </Button>
          }
        />
      ) : viewMode === "table" ? (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-[#E5E1D8] text-left text-xs dark:divide-[#2C415A]">
              <thead className="bg-[#F5F1E8] font-semibold uppercase tracking-wider text-[#17283D] dark:bg-[#263B53] dark:text-[#A9B4C4]">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Pricing (Retail / Wholesale)</th>
                  <th className="px-4 py-3">Stock & Harvest</th>
                  <th className="px-4 py-3">Listing Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5E1D8] dark:divide-[#2C415A]">
                {paginated.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF7F0] dark:hover:bg-[#263B53]">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.imageUrl ? (
                          <img src={p.imageUrl} alt={p.name} className="h-11 w-11 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#F5F1E8] dark:bg-[#263B53]">
                            <Store className="h-5 w-5 text-[#F18B45]" />
                          </div>
                        )}
                        <div>
                          <p className="text-sm font-bold">{p.name}</p>
                          <p className="text-[#667085] dark:text-[#A9B4C4]">
                            {p.categoryName} {p.district ? `• ${p.district}` : ""}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-bold">
                        {formatCurrencyINR(p.priceInr)} / {p.unit}
                      </p>
                      {p.wholesalePriceInr && (
                        <p className="text-[#F18B45] dark:text-[#F18B45]">
                          Wholesale: {formatCurrencyINR(p.wholesalePriceInr)} (MOQ {p.minOrderQty || 1})
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge tone={p.stockQuantity <= 0 ? "red" : p.stockQuantity <= 5 ? "amber" : "green"}>
                        {p.stockQuantity <= 0 ? "Out of Stock" : `${p.stockQuantity} in stock`}
                      </Badge>
                      {p.harvestDate && (
                        <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">
                          Harvest: {formatDate(p.harvestDate)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge tone={p.active ? "green" : "slate"}>{p.active ? "Active" : "Paused"}</Badge>
                        <Badge tone={p.approvalStatus === "APPROVED" ? "green" : "amber"}>
                          {p.approvalStatus}
                        </Badge>
                        {p.organicVerified && <Badge tone="green">Organic</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button size="sm" variant="outline" onClick={() => openEditModal(p)} icon={<Edit3 className="h-3.5 w-3.5" />}>
                          Edit
                        </Button>
                        {!isSupplierOnly && (
                          <>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => toggleMutation.mutate({ id: p.id, active: !p.active })}
                            >
                              {p.active ? "Pause" : "Activate"}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              aria-label={`Archive ${p.name}`}
                              onClick={() => setDeleteTarget(p)}
                              icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />}
                            />
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {paginated.map((p) => (
            <Card key={p.id} className="flex flex-col justify-between space-y-3">
              <div className="space-y-2">
                {p.imageUrl ? (
                  <img src={p.imageUrl} alt={p.name} className="h-36 w-full rounded-xl object-cover" />
                ) : (
                  <div className="flex h-36 items-center justify-center rounded-xl bg-[#F5F1E8] dark:bg-[#263B53]">
                    <Store className="h-8 w-8 text-[#F18B45]" />
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <Badge tone={p.active ? "green" : "slate"}>{p.active ? "Active" : "Paused"}</Badge>
                  <Badge tone={p.approvalStatus === "APPROVED" ? "green" : "amber"}>{p.approvalStatus}</Badge>
                </div>
                <h3 className="font-bold">{p.name}</h3>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  Retail: {formatCurrencyINR(p.priceInr)} / {p.unit}
                  {p.wholesalePriceInr
                    ? ` • Wholesale: ${formatCurrencyINR(p.wholesalePriceInr)} (MOQ ${p.minOrderQty || 1})`
                    : ""}
                </p>
                <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                  Stock: <strong>{p.stockQuantity}</strong>
                  {p.harvestDate ? ` • Harvest ${formatDate(p.harvestDate)}` : ""}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 border-t border-[#E5E1D8] pt-3 dark:border-[#2C415A]">
                <Button size="sm" variant="outline" onClick={() => openEditModal(p)} icon={<Edit3 className="h-3.5 w-3.5" />}>
                  Edit
                </Button>
                {!isSupplierOnly && (
                  <>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => toggleMutation.mutate({ id: p.id, active: !p.active })}
                    >
                      {p.active ? "Pause" : "Activate"}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      aria-label={`Archive ${p.name}`}
                      onClick={() => setDeleteTarget(p)}
                      icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />}
                    />
                  </>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      {/* Add / Edit Product Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingProduct ? `Edit Product: ${editingProduct.name}` : "Add New Marketplace Product"}
        maxWidth="max-w-2xl"
      >
        <form onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Category" required {...form.register("categoryId", { required: true })}>
              <option value="">Select category...</option>
              {(categories || []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
            <Input label="Product Name" required {...form.register("name", { required: true })} />
          </div>

          <Textarea label="Description" required {...form.register("description", { required: true })} />

          <div className="grid gap-3 sm:grid-cols-4">
            <Input label="Unit" placeholder="e.g. 5 kg" required {...form.register("unit", { required: true })} />
            <Input
              label="Retail Price (₹)"
              type="number"
              step="0.01"
              min="0.01"
              required
              {...form.register("priceInr", { required: true })}
            />
            <Input
              label="Wholesale Price (₹)"
              type="number"
              step="0.01"
              min="0.01"
              {...form.register("wholesalePriceInr")}
            />
            <Input
              label="Wholesale MOQ"
              type="number"
              min="1"
              {...form.register("minOrderQty")}
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              label="Available Stock"
              type="number"
              min="0"
              required
              {...form.register("stockQuantity", { required: true })}
            />
            <Input label="Harvest Date" type="date" {...form.register("harvestDate")} />
            <Input label="Next Availability" type="date" {...form.register("expectedAvailabilityDate")} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Input label="Quality Grade" placeholder="Grade A / Export" {...form.register("qualityGrade")} />
            <Input label="District" {...form.register("district")} />
            <Input label="State" {...form.register("state")} />
          </div>

          {/* Product Image Upload + URL */}
          <div className="space-y-2 rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-3.5 dark:border-[#2C415A] dark:bg-[#0F1B2B]">
            <label className="flex items-center gap-2 text-xs font-bold">
              <Upload className="h-4 w-4 text-[#F18B45]" />
              Product Image Upload (FarmWise Storage)
            </label>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              disabled={uploadingImage}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void handleImageUpload(file);
              }}
              className="block w-full rounded-xl border border-[#E5E1D8] bg-white p-2 text-xs dark:border-[#2C415A] dark:bg-[#17283D]"
            />
            {uploadedStorageNote && (
              <p className="text-xs text-[#17283D] dark:text-[#F18B45]">{uploadedStorageNote}</p>
            )}
            <Input
              label="Or Public Image URL (HTTPS)"
              placeholder="https://..."
              {...form.register("imageUrl")}
            />
          </div>

          <Input
            label="Supported Delivery Options"
            hint="Comma-separated: FARMWISE_PARTNER, FARMER_MANAGED, CUSTOMER_PICKUP"
            {...form.register("deliveryOptions")}
          />

          {!isSupplierOnly && (
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" {...form.register("organicClaim")} />
              <CheckCircle2 className="h-3.5 w-3.5 text-[#F18B45]" />
              Claim Organic Production (Verified Organic badge activates after Admin approval)
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editingProduct ? "Save Changes" : "Publish Product"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget.id)}
        loading={deleteMutation.isPending}
        title="Archive Product Listing?"
        description={`"${deleteTarget?.name || ""}" will be paused and hidden from buyers in the marketplace.`}
        confirmLabel="Archive Product"
      />
    </div>
  );
}
