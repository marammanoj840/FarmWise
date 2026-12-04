import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Briefcase, Download, FileText, MessageSquare, Repeat } from "lucide-react";
import { userApi, wholesaleApi } from "@/api/services";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import type { Product, Quotation } from "@/types/api";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Breadcrumbs } from "@/components/ui/Feedback";

export function WholesalePortalPage() {
  const { user, hasRole } = useAuth();
  const isFarmer = hasRole("FARMER") && !hasRole("WHOLESALE_BUYER");
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const [tab, setTab] = useState<"catalog" | "quotations" | "recurring" | "business">("quotations");
  const [rfqProduct, setRfqProduct] = useState<Product | null>(null);
  const [rfqQty, setRfqQty] = useState(25);
  const [rfqPrice, setRfqPrice] = useState(0);
  const [rfqAddress, setRfqAddress] = useState("");
  const [rfqNotes, setRfqNotes] = useState("");
  const [activeQuote, setActiveQuote] = useState<Quotation | null>(null);
  const [negMessage, setNegMessage] = useState("");
  const [negPrice, setNegPrice] = useState("");

  const { data: catalog } = useQuery({ queryKey: ["wholesale", "catalog"], queryFn: () => wholesaleApi.catalog({ size: 30 }) });
  const { data: quotations } = useQuery({ queryKey: ["wholesale", "quotations"], queryFn: wholesaleApi.listQuotations });
  const { data: recurring } = useQuery({ queryKey: ["wholesale", "recurring"], queryFn: wholesaleApi.listRecurring });
  const { data: addresses } = useQuery({ queryKey: ["user", "addresses"], queryFn: userApi.listAddresses });
  const { data: business } = useQuery({
    queryKey: ["wholesale", "business"],
    queryFn: userApi.getBusinessProfile,
    enabled: hasRole("WHOLESALE_BUYER", "ADMIN", "SUPER_ADMIN"),
  });

  const defaultAddr = addresses?.find((a) => a.defaultAddress) || addresses?.[0];

  const openRfqModal = (p: Product) => {
    setRfqProduct(p);
    setRfqPrice(p.wholesalePriceInr || p.priceInr);
    if (!rfqAddress) {
      if (defaultAddr) {
        setRfqAddress(
          [defaultAddr.addressLine, defaultAddr.district, defaultAddr.state, defaultAddr.postalCode]
            .filter(Boolean)
            .join(", "),
        );
      } else if (business?.city || business?.district) {
        setRfqAddress([business.city, business.district, business.state].filter(Boolean).join(", "));
      }
    }
  };

  const createRfq = useMutation({
    mutationFn: () =>
      wholesaleApi.createQuotation({
        farmerUserId: rfqProduct!.farmerId,
        deliveryMode: "FARMWISE_PARTNER",
        deliveryAddress: rfqAddress,
        notes: rfqNotes,
        items: [
          {
            productId: rfqProduct!.id,
            requestedQuantity: rfqQty,
            proposedUnitPriceInr: rfqPrice || rfqProduct!.wholesalePriceInr || rfqProduct!.priceInr,
          },
        ],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["wholesale", "quotations"] });
      setRfqProduct(null);
      setTab("quotations");
      success("Wholesale RFQ submitted");
    },
    onError: (err) => error("RFQ failed", extractErrorMessage(err)),
  });

  const postMsg = useMutation({
    mutationFn: () =>
      wholesaleApi.postMessage(activeQuote!.id, {
        offeredTotalInr: negPrice ? Number(negPrice) : null,
        message: negMessage,
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["wholesale", "quotations"] });
      setActiveQuote(updated);
      setNegMessage("");
      setNegPrice("");
      success("Message sent");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const farmerConfirmQuote = useMutation({
    mutationFn: (q: Quotation) =>
      wholesaleApi.farmerQuote(q.id, {
        itemQuotes: q.items.map((it) => ({
          quotationItemId: it.id,
          quotedUnitPriceInr: it.quotedUnitPriceInr || it.proposedUnitPriceInr,
        })),
        message: "Farmer confirmed quoted unit rate for bulk dispatch.",
      }),
    onSuccess: (updated) => {
      queryClient.invalidateQueries({ queryKey: ["wholesale", "quotations"] });
      setActiveQuote(updated);
      success("Quotation officially quoted");
    },
  });

  const acceptToPo = useMutation({
    mutationFn: (q: Quotation) => {
      if (!defaultAddr?.phone && !user?.phone) {
        throw new Error("Please save a delivery address with phone number in Profile Settings before creating a Purchase Order.");
      }
      return wholesaleApi.acceptQuotation(q.id, {
        shippingName: defaultAddr?.recipientName || business?.businessName || user?.fullName || "Wholesale Buyer",
        shippingPhone: defaultAddr?.phone || user?.phone || "",
        shippingAddress: q.deliveryAddress || defaultAddr?.addressLine || "",
        shippingCity: defaultAddr?.district || business?.city || business?.district || "",
        shippingState: defaultAddr?.state || business?.state || "Telangana",
        shippingPostalCode: defaultAddr?.postalCode || "",
        deliveryMode: q.deliveryMode,
      });
    },
    onSuccess: (order) => {
      queryClient.invalidateQueries({ queryKey: ["wholesale", "quotations"] });
      success(`Converted to Purchase Order ${order.orderNumber}`);
    },
    onError: (err) => error("Accept failed", extractErrorMessage(err)),
  });

  const downloadInvoice = async (id: string) => {
    try {
      const blob = await wholesaleApi.downloadInvoice(id);
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `farmwise-wholesale-invoice-${id.slice(0, 8)}.pdf`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      error("Download failed", extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Wholesale B2B & Procurement" }]} />

      <div>
        <h1 className="font-display text-3xl font-bold">Wholesale Bulk Marketplace & B2B Quotes</h1>
        <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
          Request bulk RFQs directly from Telangana farmers, negotiate multi-round unit prices, convert accepted quotes
          to Purchase Orders, download GST invoices, and schedule recurring orders.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        {[
          { id: "catalog", label: `Bulk Catalog (${catalog?.items?.length ?? 0})` },
          { id: "quotations", label: `RFQs & Negotiations (${quotations?.length ?? 0})` },
          { id: "recurring", label: `Recurring Schedules (${recurring?.length ?? 0})` },
          ...(!isFarmer ? [{ id: "business", label: "Business GST Profile" }] : []),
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

      {tab === "catalog" && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {(catalog?.items || []).map((p) => (
            <Card key={p.id} className="flex flex-col justify-between space-y-3">
              <div>
                <Badge tone="green">{p.district || p.state}</Badge>
                <h2 className="mt-2 font-bold">{p.name}</h2>
                <p className="text-xs text-[#667085]">Seller: {p.farmerName || p.supplierName}</p>
                <p className="mt-2 font-display text-lg font-bold">
                  {formatCurrencyINR(p.wholesalePriceInr || p.priceInr)} / {p.unit}
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => openRfqModal(p)}
                icon={<Briefcase className="h-4 w-4" />}
              >
                Request Bulk Quote (RFQ)
              </Button>
            </Card>
          ))}
        </div>
      )}

      {tab === "quotations" && (
        <div className="space-y-4">
          {(quotations || []).map((q) => (
            <Card key={q.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">
                    {q.quotationNumber} • {q.businessName || q.buyerName} ↔ {q.farmerName}
                  </h3>
                  <p className="text-xs text-[#667085]">
                    Created {formatDate(q.createdAt)} • Proposed: {formatCurrencyINR(q.totalProposedInr)}{" "}
                    {q.totalAgreedInr ? `• Agreed: ${formatCurrencyINR(q.totalAgreedInr)}` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={q.status === "CONVERTED_TO_ORDER" ? "green" : "amber"}>{q.status}</Badge>
                  <Button size="sm" variant="outline" onClick={() => setActiveQuote(q)} icon={<MessageSquare className="h-3.5 w-3.5" />}>
                    Negotiate ({q.messages.length})
                  </Button>
                  {q.status === "QUOTED" && !isFarmer && (
                    <Button size="sm" onClick={() => acceptToPo.mutate(q)}>
                      Accept & Create PO
                    </Button>
                  )}
                  <Button size="sm" variant="outline" onClick={() => downloadInvoice(q.id)} icon={<Download className="h-3.5 w-3.5" />}>
                    Invoice PDF
                  </Button>
                </div>
              </div>
              <div className="space-y-1 text-xs">
                {q.items.map((it) => (
                  <div key={it.id} className="flex justify-between rounded-lg bg-[#F5F1E8] px-3 py-2 dark:bg-[#263B53]">
                    <span>{it.productName} × {it.requestedQuantity} {it.unit}</span>
                    <strong>{formatCurrencyINR(it.lineTotalInr)}</strong>
                  </div>
                ))}
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "recurring" && (
        <div className="space-y-3">
          {(recurring || []).map((ro) => (
            <Card key={ro.id} className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="flex items-center gap-2 font-bold">
                  <Repeat className="h-4 w-4 text-[#F18B45]" />
                  {ro.productName} × {ro.quantity} {ro.unit}
                </h3>
                <p className="text-xs text-[#667085]">
                  {ro.frequency} • Next Delivery: {formatDate(ro.nextDeliveryDate)} • {formatCurrencyINR(ro.agreedUnitPriceInr)}/{ro.unit}
                </p>
              </div>
              <Badge tone={ro.status === "ACTIVE" ? "green" : "slate"}>{ro.status}</Badge>
            </Card>
          ))}
        </div>
      )}

      {tab === "business" && business && (
        <Card className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold">
              <FileText className="h-5 w-5 text-[#F18B45]" />
              {business.businessName}
            </h2>
            <Badge tone={business.verificationStatus === "APPROVED" ? "green" : "amber"}>
              {business.verificationStatus}
            </Badge>
          </div>
          <p className="text-xs text-[#667085]">
            {business.businessType} • GSTIN: {business.gstin || "Not provided"} • {business.city}, {business.state}
          </p>
        </Card>
      )}

      <Modal open={Boolean(rfqProduct)} onClose={() => setRfqProduct(null)} title={`Bulk RFQ: ${rfqProduct?.name || ""}`}>
        <div className="space-y-3">
          <Input label="Requested Quantity" type="number" min={1} value={rfqQty} onChange={(e) => setRfqQty(Number(e.target.value))} />
          <Input label="Target Unit Price (₹)" type="number" value={rfqPrice} onChange={(e) => setRfqPrice(Number(e.target.value))} />
          <Input label="Delivery Address" value={rfqAddress} onChange={(e) => setRfqAddress(e.target.value)} />
          <Textarea label="Packaging / Schedule Notes" value={rfqNotes} onChange={(e) => setRfqNotes(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setRfqProduct(null)}>Cancel</Button>
            <Button loading={createRfq.isPending} onClick={() => createRfq.mutate()}>Submit RFQ</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(activeQuote)} onClose={() => setActiveQuote(null)} title={`Quotation Thread • ${activeQuote?.quotationNumber || ""}`}>
        {activeQuote && (
          <div className="space-y-4">
            <div className="max-h-60 space-y-2 overflow-y-auto">
              {activeQuote.messages.map((m) => (
                <div key={m.id} className="rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#263B53]">
                  <p className="font-bold">{m.senderName} ({m.senderRole})</p>
                  <p className="mt-1">{m.message}</p>
                  {m.offeredTotalInr && <p className="mt-1 font-semibold">Offer Total: {formatCurrencyINR(m.offeredTotalInr)}</p>}
                </div>
              ))}
            </div>
            <Input label="Counter Total (₹, optional)" type="number" value={negPrice} onChange={(e) => setNegPrice(e.target.value)} />
            <Textarea label="Negotiation Message" value={negMessage} onChange={(e) => setNegMessage(e.target.value)} />
            <div className="flex flex-wrap justify-between gap-2">
              {isFarmer && activeQuote.status === "REQUESTED" && (
                <Button variant="secondary" onClick={() => farmerConfirmQuote.mutate(activeQuote)}>
                  Send Official Farmer Quote
                </Button>
              )}
              <Button disabled={!negMessage} loading={postMsg.isPending} onClick={() => postMsg.mutate()}>
                Send Message
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
