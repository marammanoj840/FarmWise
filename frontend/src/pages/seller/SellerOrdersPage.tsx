import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  IndianRupee,
  MapPin,
  Package,
  Search,
  Truck,
} from "lucide-react";
import { farmerApi, marketplaceApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate, formatDateTime } from "@/utils/format";
import type { SellerOrder } from "@/types/api";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Field";
import { ConfirmDialog, Modal } from "@/components/ui/Modal";
import { Breadcrumbs, EmptyState, Pagination, Skeleton } from "@/components/ui/Feedback";

const WORKFLOW_STEPS = [
  { status: "PENDING", label: "Pending" },
  { status: "CONFIRMED", label: "Confirmed" },
  { status: "PREPARING", label: "Preparing" },
  { status: "READY_FOR_PICKUP", label: "Ready for Pickup" },
  { status: "DISPATCHED", label: "Dispatched" },
  { status: "DELIVERED", label: "Delivered" },
  { status: "CANCELLED", label: "Cancelled" },
];

const PAGE_SIZE = 6;

function statusTone(status: string): "green" | "amber" | "red" | "blue" | "slate" {
  const s = status?.toUpperCase();
  if (s === "DELIVERED" || s === "CONFIRMED") return "green";
  if (s === "DISPATCHED" || s === "SHIPPED" || s === "OUT_FOR_DELIVERY" || s === "READY_FOR_PICKUP") return "blue";
  if (s === "CANCELLED") return "red";
  if (s === "PREPARING" || s === "PACKED" || s === "PENDING" || s === "PAYMENT_PENDING" || s === "AWAITING_PAYMENT") {
    return "amber";
  }
  return "slate";
}

export function SellerOrdersPage() {
  const { user } = useAuth();
  const isSupplierOnly = user?.primaryRole === "SUPPLIER" && !user?.roles?.includes("FARMER");
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [deliveryFilter, setDeliveryFilter] = useState("ALL");
  const [page, setPage] = useState(0);
  const [trackingNotes, setTrackingNotes] = useState<Record<string, string>>({});
  const [detailOrder, setDetailOrder] = useState<SellerOrder | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SellerOrder | null>(null);

  const {
    data: orders,
    isLoading,
    isError,
    error: queryError,
    refetch,
  } = useQuery({
    queryKey: ["farmer", "seller-orders"],
    queryFn: farmerApi.mySellerOrders,
  });

  const { data: earnings } = useQuery({
    queryKey: ["farmer", "earnings"],
    queryFn: farmerApi.earnings,
    enabled: !isSupplierOnly,
  });

  const { data: fullParentOrder, isLoading: detailLoading } = useQuery({
    queryKey: ["marketplace", "order", detailOrder?.orderId],
    queryFn: () => marketplaceApi.getOrder(detailOrder!.orderId),
    enabled: Boolean(detailOrder?.orderId),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status, note }: { id: string; status: string; note?: string }) =>
      farmerApi.updateSellerOrderStatus(id, status, note),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["farmer", "seller-orders"] });
      queryClient.invalidateQueries({ queryKey: ["farmer", "earnings"] });
      queryClient.invalidateQueries({ queryKey: ["seller", "products"] });
      queryClient.invalidateQueries({ queryKey: ["marketplace", "orders"] });
      setCancelTarget(null);
      success(
        `Order ${updated.sellerOrderNumber} → ${updated.status}`,
        updated.status === "CANCELLED"
          ? "Reserved stock has been safely restored to your inventory."
          : "Fulfillment status and buyer notification updated.",
      );
    },
    onError: (err) => error("Status update failed", extractErrorMessage(err)),
  });

  const filtered = useMemo(() => {
    const list = orders || [];
    return list.filter((so) => {
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matches =
          so.sellerOrderNumber.toLowerCase().includes(q) ||
          (so.orderNumber || "").toLowerCase().includes(q) ||
          (so.shippingName || "").toLowerCase().includes(q) ||
          (so.shippingCity || "").toLowerCase().includes(q) ||
          so.items.some((i) => i.productName.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (statusFilter !== "ALL") {
        if (statusFilter === "PENDING") {
          if (!["PENDING", "PAYMENT_PENDING", "AWAITING_PAYMENT"].includes(so.status.toUpperCase())) return false;
        } else if (so.status.toUpperCase() !== statusFilter) {
          return false;
        }
      }
      if (deliveryFilter !== "ALL" && so.deliveryMode !== deliveryFilter) return false;
      return true;
    });
  }, [orders, search, statusFilter, deliveryFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const paginated = filtered.slice(safePage * PAGE_SIZE, (safePage + 1) * PAGE_SIZE);

  const handleStatusClick = (so: SellerOrder, nextStatus: string) => {
    if (nextStatus === "CANCELLED") {
      setCancelTarget(so);
      return;
    }
    const note = trackingNotes[so.id] ?? so.trackingNote;
    updateStatusMutation.mutate({ id: so.id, status: nextStatus, note });
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: "Dashboard", to: "/dashboard" },
          { label: "Seller Order Management" },
        ]}
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Badge tone="green">Order Fulfillment & Stock Safety</Badge>
          <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
            Incoming Orders & Fulfillment Workflow
          </h1>
          <p className="mt-1 text-sm text-[#667085] dark:text-[#A9B4C4]">
            Confirm, prepare, dispatch, or cancel split seller orders with atomic stock protection and transparent
            commission breakdowns.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/seller/products">
            <Button variant="outline">Manage Products</Button>
          </Link>
          {!isSupplierOnly && (
            <Link to="/app/farmer/store">
              <Button variant="secondary" icon={<IndianRupee className="h-4 w-4" />}>
                Payouts & Earnings
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* Sub-Navigation */}
      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        <Link
          to="/seller/products"
          className="rounded-xl px-4 py-2 text-sm font-semibold text-[#667085] hover:bg-[#F5F1E8] dark:text-[#A9B4C4] dark:hover:bg-[#263B53]"
        >
          Products
        </Link>
        <Link
          to="/seller/orders"
          className="rounded-xl bg-[#17283D] px-4 py-2 text-sm font-semibold text-white dark:bg-[#F18B45]"
        >
          Incoming Orders ({orders?.length ?? 0})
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

      {/* Earnings Summary */}
      {earnings && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card>
            <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Gross Orders Value</span>
            <p className="mt-1 font-display text-2xl font-bold">{formatCurrencyINR(earnings.totalGrossInr)}</p>
          </Card>
          <Card>
            <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Platform Commission</span>
            <p className="mt-1 font-display text-2xl font-bold">{formatCurrencyINR(earnings.totalCommissionInr)}</p>
          </Card>
          <Card>
            <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Pending Settlement</span>
            <p className="mt-1 font-display text-2xl font-bold text-amber-600">
              {formatCurrencyINR(earnings.pendingSettlementInr)}
            </p>
          </Card>
          <Card>
            <span className="text-xs text-[#667085] dark:text-[#A9B4C4]">Total Settled</span>
            <p className="mt-1 font-display text-2xl font-bold text-[#F18B45]">
              {formatCurrencyINR(earnings.settledInr)}
            </p>
          </Card>
        </div>
      )}

      {/* Search & Filters */}
      <Card padding="p-4">
        <div className="grid gap-3 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3.5 h-4 w-4 text-[#667085]" />
            <input
              type="search"
              aria-label="Search seller orders"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
              placeholder="Search order #, item name, buyer city..."
              className="min-h-11 w-full rounded-xl border border-[#E5E1D8] bg-white pl-10 pr-4 text-sm dark:border-[#2C415A] dark:bg-[#0F1B2B]"
            />
          </div>
          <div className="md:col-span-4">
            <Select
              aria-label="Filter by order status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="ALL">All Statuses</option>
              <option value="PENDING">Pending / Awaiting Payment</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PREPARING">Preparing</option>
              <option value="READY_FOR_PICKUP">Ready for Pickup</option>
              <option value="DISPATCHED">Dispatched</option>
              <option value="DELIVERED">Delivered</option>
              <option value="CANCELLED">Cancelled</option>
            </Select>
          </div>
          <div className="md:col-span-3">
            <Select
              aria-label="Filter by fulfillment method"
              value={deliveryFilter}
              onChange={(e) => {
                setDeliveryFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="ALL">All Delivery Modes</option>
              <option value="FARMWISE_PARTNER">FarmWise Partner</option>
              <option value="FARMER_MANAGED">Farmer Managed</option>
              <option value="CUSTOMER_PICKUP">Customer Pickup</option>
            </Select>
          </div>
        </div>
      </Card>

      {/* Orders List */}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-44" />
          <Skeleton className="h-44" />
        </div>
      ) : isError ? (
        <Card className="space-y-3 border-red-300 bg-red-50/70 dark:border-red-900 dark:bg-red-950/30">
          <div className="flex items-center gap-2 font-bold text-red-700 dark:text-red-300">
            <AlertCircle className="h-5 w-5" />
            Failed to load incoming orders
          </div>
          <p className="text-xs text-red-600 dark:text-red-300">{extractErrorMessage(queryError)}</p>
          <Button size="sm" variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        </Card>
      ) : paginated.length === 0 ? (
        <EmptyState
          icon={<Package className="h-6 w-6" />}
          title={orders && orders.length > 0 ? "No orders match your filters" : "No incoming orders yet"}
          description={
            orders && orders.length > 0
              ? "Clear status or delivery filters to see all seller orders."
              : "Once buyers order your products from the marketplace, split fulfillment orders appear here."
          }
          action={
            <Link to="/seller/products">
              <Button size="sm">View My Products</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {paginated.map((so) => {
            const currentUp = so.status.toUpperCase();
            const isTerminal = currentUp === "CANCELLED" || currentUp === "DELIVERED";
            const cannotCancel = ["SHIPPED", "DISPATCHED", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"].includes(
              currentUp,
            );

            return (
              <Card key={so.id} className="space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="font-display text-lg font-bold">{so.sellerOrderNumber}</h2>
                      <Badge tone={statusTone(so.status)}>{so.status.replace(/_/g, " ")}</Badge>
                      {so.paymentStatus && <Badge tone="slate">Payment: {so.paymentStatus}</Badge>}
                    </div>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      Placed {formatDateTime(so.createdAt)} • Fulfillment: <strong>{so.deliveryMode}</strong>
                      {so.shippingName ? ` • Buyer: ${so.shippingName}` : ""}
                      {so.shippingCity ? ` (${so.shippingCity}, ${so.shippingState})` : ""}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-right text-xs">
                      <p className="font-display text-lg font-bold text-[#17283D] dark:text-[#F18B45]">
                        Net {formatCurrencyINR(so.netSellerAmountInr)}
                      </p>
                      <p className="text-[#667085] dark:text-[#A9B4C4]">
                        Gross {formatCurrencyINR(so.subtotalInr)} − {so.commissionRatePct}% fee
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setDetailOrder(so)}
                      icon={<Eye className="h-3.5 w-3.5" />}
                    >
                      Details
                    </Button>
                  </div>
                </div>

                {/* Line Items */}
                <div className="rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#0F1B2B]">
                  <p className="mb-1.5 font-semibold text-[#667085] dark:text-[#A9B4C4]">Ordered Items</p>
                  <div className="space-y-1">
                    {so.items.map((item) => (
                      <div key={item.id} className="flex items-center justify-between gap-2">
                        <span>
                          <strong>{item.productName}</strong> × {item.quantity} ({item.unit})
                        </span>
                        <span className="font-semibold">{formatCurrencyINR(item.lineTotalInr)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Delivery Summary */}
                {so.shippingAddress && (
                  <p className="flex items-center gap-1.5 text-xs text-[#667085] dark:text-[#A9B4C4]">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-[#F18B45]" />
                    <span>
                      <strong>Delivery Destination:</strong> {so.shippingAddress}, {so.shippingCity}, {so.shippingState}{" "}
                      {so.shippingPostalCode}
                    </span>
                  </p>
                )}

                {/* Tracking Note + Workflow Buttons */}
                <div className="space-y-3 border-t border-[#E5E1D8] pt-3 dark:border-[#2C415A]">
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="min-w-60 flex-1">
                      <Input
                        aria-label={`Tracking note for ${so.sellerOrderNumber}`}
                        placeholder="Add dispatch / pickup note (optional)..."
                        value={trackingNotes[so.id] ?? so.trackingNote ?? ""}
                        disabled={isTerminal}
                        onChange={(e) =>
                          setTrackingNotes((prev) => ({
                            ...prev,
                            [so.id]: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {WORKFLOW_STEPS.map((step) => {
                      const active = currentUp === step.status;
                      const disabled =
                        updateStatusMutation.isPending ||
                        isTerminal ||
                        active ||
                        (step.status === "CANCELLED" && cannotCancel);

                      return (
                        <Button
                          key={step.status}
                          size="sm"
                          variant={active ? "primary" : step.status === "CANCELLED" ? "ghost" : "outline"}
                          disabled={disabled}
                          onClick={() => handleStatusClick(so, step.status)}
                        >
                          {active && <CheckCircle2 className="h-3.5 w-3.5" />}
                          {step.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Pagination page={safePage} totalPages={totalPages} onPageChange={setPage} />

      {/* Order Detail Modal */}
      <Modal
        open={Boolean(detailOrder)}
        onClose={() => setDetailOrder(null)}
        title={`Order Details: ${detailOrder?.sellerOrderNumber || ""}`}
        maxWidth="max-w-2xl"
      >
        {detailLoading ? (
          <Skeleton className="h-48" />
        ) : detailOrder ? (
          <div className="space-y-4 text-xs">
            <div className="grid gap-3 rounded-xl bg-[#F5F1E8] p-3.5 dark:bg-[#263B53] sm:grid-cols-2">
              <div>
                <span className="text-[#667085] dark:text-[#A9B4C4]">Parent Order & Payment</span>
                <p className="font-bold">
                  {fullParentOrder?.orderNumber || detailOrder.orderNumber || detailOrder.orderId}
                </p>
                <p>
                  Payment: <strong>{fullParentOrder?.paymentStatus || detailOrder.paymentStatus || "—"}</strong>
                </p>
              </div>
              <div>
                <span className="text-[#667085] dark:text-[#A9B4C4]">Fulfillment Mode</span>
                <p className="flex items-center gap-1 font-bold">
                  <Truck className="h-3.5 w-3.5 text-[#F18B45]" />
                  {detailOrder.deliveryMode}
                </p>
                <p>Status: {detailOrder.status}</p>
              </div>
            </div>

            {fullParentOrder && (
              <div className="rounded-xl border border-[#E5E1D8] p-3.5 dark:border-[#2C415A]">
                <p className="font-bold">Buyer Shipping / Pickup Info</p>
                <p className="mt-1">
                  {fullParentOrder.shippingName} • {fullParentOrder.shippingPhone}
                </p>
                <p className="text-[#667085] dark:text-[#A9B4C4]">
                  {fullParentOrder.shippingAddress}, {fullParentOrder.shippingCity}, {fullParentOrder.shippingState} —{" "}
                  {fullParentOrder.shippingPostalCode}
                </p>
                {fullParentOrder.notes && (
                  <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">
                    <strong>Buyer Note:</strong> {fullParentOrder.notes}
                  </p>
                )}
                {fullParentOrder.paymentNotice && (
                  <p className="mt-2 rounded-lg bg-amber-50 p-2 text-amber-950 dark:bg-amber-950/30 dark:text-amber-200">
                    {fullParentOrder.paymentNotice}
                  </p>
                )}
              </div>
            )}

            <div className="rounded-xl border border-[#E5E1D8] p-3.5 dark:border-[#2C415A]">
              <p className="font-bold">Line Items & Net Payout</p>
              <div className="mt-2 space-y-1.5">
                {detailOrder.items.map((i) => (
                  <div key={i.id} className="flex justify-between">
                    <span>
                      {i.productName} ({i.unit}) × {i.quantity}
                    </span>
                    <span className="font-semibold">{formatCurrencyINR(i.lineTotalInr)}</span>
                  </div>
                ))}
              </div>
              <div className="mt-3 space-y-1 border-t border-[#E5E1D8] pt-2 dark:border-[#2C415A]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrencyINR(detailOrder.subtotalInr)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Platform Commission ({detailOrder.commissionRatePct}%)</span>
                  <span>− {formatCurrencyINR(detailOrder.commissionAmountInr)}</span>
                </div>
                <div className="flex justify-between font-bold text-[#17283D] dark:text-[#F18B45]">
                  <span>Net Seller Payable</span>
                  <span>{formatCurrencyINR(detailOrder.netSellerAmountInr)}</span>
                </div>
              </div>
            </div>

            {fullParentOrder?.statusHistory && fullParentOrder.statusHistory.length > 0 && (
              <div className="rounded-xl border border-[#E5E1D8] p-3.5 dark:border-[#2C415A]">
                <p className="font-bold">Status History</p>
                <div className="mt-2 space-y-1.5">
                  {fullParentOrder.statusHistory.map((h) => (
                    <div key={h.id} className="flex justify-between text-[11px]">
                      <span>
                        {h.fromStatus ? `${h.fromStatus} → ` : ""}
                        <strong>{h.toStatus}</strong>
                        {h.reason ? ` (${h.reason})` : ""}
                      </span>
                      <span className="text-[#667085] dark:text-[#A9B4C4]">{formatDate(h.createdAt)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        onClose={() => setCancelTarget(null)}
        onConfirm={() =>
          cancelTarget &&
          updateStatusMutation.mutate({
            id: cancelTarget.id,
            status: "CANCELLED",
            note: trackingNotes[cancelTarget.id] || "Cancelled by seller before dispatch",
          })
        }
        loading={updateStatusMutation.isPending}
        title="Cancel Seller Order & Restore Stock?"
        description={`Cancelling ${cancelTarget?.sellerOrderNumber || ""} will mark this split order cancelled and automatically restore item quantities back to your product stock.`}
        confirmLabel="Confirm Cancellation"
      />
    </div>
  );
}
