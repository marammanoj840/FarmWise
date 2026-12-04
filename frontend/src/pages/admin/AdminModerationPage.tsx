import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, CheckCircle2, FolderKanban, IndianRupee, Plus, Settings, ShieldAlert, Truck, XCircle } from "lucide-react";
import { adminApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { formatCurrencyINR, formatDateTime } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Modal } from "@/components/ui/Modal";
import { Breadcrumbs } from "@/components/ui/Feedback";

export function AdminModerationPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [tab, setTab] = useState<"moderation" | "categories" | "orders" | "payouts" | "payments" | "disputes" | "settings">("moderation");
  const [broadcastOpen, setBroadcastOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [catName, setCatName] = useState("");
  const [catDesc, setCatDesc] = useState("");
  const [assignPartnerMap, setAssignPartnerMap] = useState<Record<string, string>>({});
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");

  const { data: products } = useQuery({ queryKey: ["admin", "products"], queryFn: () => adminApi.products(0, 50) });
  const { data: produce } = useQuery({ queryKey: ["admin", "produce"], queryFn: () => adminApi.produce(0, 50) });
  const { data: contacts } = useQuery({ queryKey: ["admin", "contacts"], queryFn: () => adminApi.contactInquiries(0, 50) });
  const { data: categories } = useQuery({ queryKey: ["admin", "categories"], queryFn: adminApi.categories });
  const { data: sellerOrders } = useQuery({ queryKey: ["admin", "seller-orders"], queryFn: adminApi.sellerOrders });
  const { data: deliveryPartners } = useQuery({ queryKey: ["admin", "delivery"], queryFn: adminApi.deliveryPartners });
  const { data: payouts } = useQuery({ queryKey: ["admin", "payouts"], queryFn: adminApi.payouts });
  const { data: payments } = useQuery({ queryKey: ["admin", "payments"], queryFn: adminApi.payments });
  const { data: refunds } = useQuery({ queryKey: ["admin", "refunds"], queryFn: adminApi.refunds });
  const { data: tickets } = useQuery({ queryKey: ["admin", "tickets"], queryFn: adminApi.supportTickets });
  const { data: disputes } = useQuery({ queryKey: ["admin", "disputes"], queryFn: adminApi.disputes });
  const { data: settings } = useQuery({ queryKey: ["admin", "settings"], queryFn: adminApi.settings });

  const createCat = useMutation({
    mutationFn: () => adminApi.createCategory({ name: catName.trim(), description: catDesc.trim() || undefined, active: true }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      setCatName("");
      setCatDesc("");
      success("Category added");
    },
  });

  const toggleCatActive = useMutation({
    mutationFn: ({ id, name, description, active }: { id: string; name: string; description?: string; active: boolean }) =>
      adminApi.updateCategory(id, { name, description, active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "categories"] });
      success("Category updated");
    },
  });

  const moderateProd = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.moderateProduct(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      success("Product moderation saved");
    },
  });

  const moderateProduce = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) => adminApi.moderateProduce(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "produce"] });
      success("Produce listing moderated");
    },
  });

  const resolveContact = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      adminApi.updateContactInquiry(id, status, "Reviewed by Admin"),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "contacts"] });
      success("Inquiry updated");
    },
  });

  const assignDelivery = useMutation({
    mutationFn: ({ sellerOrderId, deliveryPartnerUserId }: { sellerOrderId: string; deliveryPartnerUserId: string }) =>
      adminApi.assignDelivery({ sellerOrderId, deliveryPartnerUserId, notes: "Assigned by Admin" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "seller-orders"] });
      success("Delivery partner assigned");
    },
  });

  const settlePayout = useMutation({
    mutationFn: (sellerUserId: string) =>
      adminApi.settlePayout({ sellerUserId, payoutMethod: "BANK_TRANSFER", notes: "Admin batch settlement" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "payouts"] });
      success("Farmer payout settled");
    },
  });

  const issueRefund = useMutation({
    mutationFn: () =>
      adminApi.issueRefund({
        orderId: refundOrderId.trim(),
        amountInr: Number(refundAmount),
        reason: refundReason.trim(),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "refunds"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "payments"] });
      setRefundOrderId("");
      setRefundAmount("");
      setRefundReason("");
      success("Refund recorded");
    },
    onError: (err) => error("Refund failed", err instanceof Error ? err.message : "Could not process refund"),
  });

  const resolveDispute = useMutation({
    mutationFn: (id: string) =>
      adminApi.resolveDispute(id, {
        status: "RESOLVED",
        resolutionOutcome: "PARTIAL_REFUND",
        resolutionNote: "Reviewed and resolved by Admin.",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "disputes"] });
      success("Dispute resolved");
    },
  });

  const resolveTicket = useMutation({
    mutationFn: (id: string) =>
      adminApi.respondTicket(id, { status: "RESOLVED", adminResponse: "Handled by FarmWise Operations." }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "tickets"] });
      success("Ticket resolved");
    },
  });

  const updateSetting = useMutation({
    mutationFn: ({ key, value }: { key: string; value: string }) => adminApi.updateSetting(key, value),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      success("Platform setting updated");
    },
  });

  const broadcast = useMutation({
    mutationFn: () =>
      adminApi.broadcastNotification({
        notificationType: "SYSTEM",
        title,
        message,
        actionUrl: "/app/notifications",
      }),
    onSuccess: () => {
      setBroadcastOpen(false);
      setTitle("");
      setMessage("");
      success("Platform notification sent to all active users");
    },
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Admin", to: "/app/admin" }, { label: "Moderation & Operations" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="font-display text-3xl font-bold">Moderation, Logistics, Settlements & Governance</h1>
        <Button onClick={() => setBroadcastOpen(true)} icon={<Bell className="h-4 w-4" />}>
          Broadcast Platform Notification
        </Button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-[#E5E1D8] pb-2 dark:border-[#2C415A]">
        {[
          { id: "moderation", label: "Catalog & Contacts" },
          { id: "categories", label: `Categories (${categories?.length ?? 0})` },
          { id: "orders", label: `Split Orders (${sellerOrders?.length ?? 0})` },
          { id: "payouts", label: `Payouts (${payouts?.length ?? 0})` },
          { id: "payments", label: `Payments & Refunds (${(payments?.length ?? 0) + (refunds?.length ?? 0)})` },
          { id: "disputes", label: `Disputes & Tickets (${(disputes?.length ?? 0) + (tickets?.length ?? 0)})` },
          { id: "settings", label: "Commission & Settings" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
              tab === t.id
                ? "bg-[#17283D] text-white dark:bg-[#F18B45]"
                : "text-[#667085] hover:bg-[#E5E1D8]/50 dark:text-[#A9B4C4] dark:hover:bg-[#263B53]"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "moderation" && (
        <div className="space-y-6">
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Marketplace Products Moderation</h2>
            <div className="space-y-2.5">
              {(products?.items || []).map((p) => (
                <div key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div>
                    <p className="font-bold">{p.name} — {formatCurrencyINR(p.priceInr)}</p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">Seller: {p.farmerName || p.supplierName} ({p.sellerType}) • {p.categoryName}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={p.approvalStatus === "APPROVED" ? "teal" : p.approvalStatus === "REJECTED" ? "red" : "amber"}>
                      {p.approvalStatus}
                    </Badge>
                    <Button size="sm" variant="secondary" onClick={() => moderateProd.mutate({ id: p.id, status: "APPROVED" })} icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => moderateProd.mutate({ id: p.id, status: "REJECTED" })} icon={<XCircle className="h-3.5 w-3.5" />}>
                      Reject
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Produce Listings Moderation</h2>
            <div className="space-y-2.5">
              {(produce?.items || []).map((l) => (
                <div key={l.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div>
                    <p className="font-bold">{l.cropName} ({l.quantity} {l.unit})</p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">Farmer: {l.farmerName} • {l.location}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={l.moderationStatus === "APPROVED" ? "teal" : "red"}>{l.moderationStatus}</Badge>
                    <Button size="sm" variant="secondary" onClick={() => moderateProduce.mutate({ id: l.id, status: "APPROVED" })}>Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => moderateProduce.mutate({ id: l.id, status: "FLAGGED" })}>Flag</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Public Contact Inquiries</h2>
            <div className="space-y-2.5">
              {(contacts?.items || []).map((c) => (
                <div key={c.id} className="rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold">{c.subject} — {c.name} ({c.email})</span>
                    <div className="flex items-center gap-2">
                      <Badge tone={c.status === "RESOLVED" ? "teal" : "amber"}>{c.status}</Badge>
                      {c.status !== "RESOLVED" && (
                        <Button size="sm" variant="secondary" onClick={() => resolveContact.mutate({ id: c.id, status: "RESOLVED" })}>Mark Resolved</Button>
                      )}
                    </div>
                  </div>
                  <p className="mt-1.5 text-[#667085] dark:text-[#A9B4C4]">{c.message}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "categories" && (
        <div className="space-y-6">
          <Card className="space-y-4">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <FolderKanban className="h-5 w-5 text-[#F18B45]" /> Add Marketplace Category
            </h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (catName.trim()) createCat.mutate();
              }}
              className="grid gap-3 sm:grid-cols-3 sm:items-end"
            >
              <Input label="Category Name" placeholder="e.g. Telangana Millets" value={catName} onChange={(e) => setCatName(e.target.value)} required />
              <Input label="Description" placeholder="Korra, Jowar & Ragi harvests" value={catDesc} onChange={(e) => setCatDesc(e.target.value)} />
              <Button type="submit" variant="accent" loading={createCat.isPending} icon={<Plus className="h-4 w-4" />}>
                Create Category
              </Button>
            </form>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Active & Archived Categories ({categories?.length ?? 0})</h2>
            <div className="space-y-2.5">
              {(categories || []).map((c) => (
                <div key={c.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div>
                    <p className="font-bold">{c.name}</p>
                    <p className="text-[#667085] dark:text-[#A9B4C4]">{c.description || "No description"} • slug: {c.slug}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={c.active ? "teal" : "slate"}>{c.active ? "Active" : "Inactive"}</Badge>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => toggleCatActive.mutate({ id: c.id, name: c.name, description: c.description, active: !c.active })}
                    >
                      {c.active ? "Deactivate" : "Activate"}
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {tab === "orders" && (
        <div className="space-y-3">
          {(sellerOrders || []).map((so) => (
            <Card key={so.id} className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <p className="font-bold">{so.sellerOrderNumber} • {so.sellerName} ({so.sellerType})</p>
                <p className="text-[#667085] dark:text-[#A9B4C4]">Subtotal: {formatCurrencyINR(so.subtotalInr)} • Net Seller: {formatCurrencyINR(so.netSellerAmountInr)} ({so.status})</p>
              </div>
              <div className="flex items-center gap-2">
                <Select
                  value={assignPartnerMap[so.id] || ""}
                  onChange={(e) => setAssignPartnerMap((m) => ({ ...m, [so.id]: e.target.value }))}
                >
                  <option value="">Assign Partner...</option>
                  {(deliveryPartners || []).map((dp) => (
                    <option key={dp.id} value={dp.userId}>{dp.partnerName} ({dp.serviceDistricts})</option>
                  ))}
                </Select>
                <Button
                  size="sm"
                  disabled={!assignPartnerMap[so.id]}
                  onClick={() => assignDelivery.mutate({ sellerOrderId: so.id, deliveryPartnerUserId: assignPartnerMap[so.id] })}
                  icon={<Truck className="h-3.5 w-3.5" />}
                >
                  Assign
                </Button>
                <Button size="sm" variant="outline" onClick={() => settlePayout.mutate(so.sellerUserId)} icon={<IndianRupee className="h-3.5 w-3.5" />}>
                  Settle Payout
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "payouts" && (
        <div className="space-y-3">
          {(payouts || []).map((p) => (
            <Card key={p.id} className="flex items-center justify-between text-xs">
              <div>
                <p className="font-bold">{p.payoutReference} • {p.sellerName}</p>
                <p className="text-[#667085] dark:text-[#A9B4C4]">{p.payoutMethod} • {formatDateTime(p.createdAt)}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone="teal">{p.status}</Badge>
                <strong>{formatCurrencyINR(p.amountInr)}</strong>
              </div>
            </Card>
          ))}
        </div>
      )}

      {tab === "payments" && (
        <div className="space-y-6">
          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Payment Transactions ({payments?.length ?? 0})</h2>
            {(!payments || payments.length === 0) ? (
              <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">No payment transactions recorded yet.</p>
            ) : (
              <div className="space-y-2.5">
                {payments.map((pay) => (
                  <div
                    key={pay.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]"
                  >
                    <div>
                      <p className="font-bold">
                        {pay.orderNumber} • {pay.provider}
                      </p>
                      <p className="text-[#667085] dark:text-[#A9B4C4]">
                        Ref: {pay.providerPaymentId || pay.providerOrderId || pay.id} • {formatDateTime(pay.createdAt)}
                      </p>
                      {pay.statusNote && <p className="text-[#667085] dark:text-[#A9B4C4]">{pay.statusNote}</p>}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={pay.signatureVerified ? "teal" : "slate"}>
                        {pay.signatureVerified ? "Signature Verified" : "Unverified"}
                      </Badge>
                      <Badge tone={pay.status === "CAPTURED" ? "teal" : pay.status === "FAILED" ? "red" : "amber"}>
                        {pay.status}
                      </Badge>
                      <strong>{formatCurrencyINR(pay.amountInr)}</strong>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRefundOrderId(pay.orderId);
                          setRefundAmount(String(pay.amountInr));
                        }}
                      >
                        Refund...
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Issue Order Refund</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (refundOrderId && refundAmount && refundReason) issueRefund.mutate();
              }}
              className="grid gap-3 sm:grid-cols-4 sm:items-end"
            >
              <Input
                label="Order ID (UUID)"
                placeholder="Select via Refund... button or paste UUID"
                value={refundOrderId}
                onChange={(e) => setRefundOrderId(e.target.value)}
                required
              />
              <Input
                label="Refund Amount (INR)"
                type="number"
                step="0.01"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                required
              />
              <Input
                label="Reason"
                placeholder="Quality / transit adjustment"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                required
              />
              <Button type="submit" loading={issueRefund.isPending}>
                Record Refund
              </Button>
            </form>
          </Card>

          <Card className="space-y-3">
            <h2 className="text-lg font-bold">Recorded Refunds ({refunds?.length ?? 0})</h2>
            {(!refunds || refunds.length === 0) ? (
              <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">No refunds processed yet.</p>
            ) : (
              <div className="space-y-2.5">
                {refunds.map((rf) => (
                  <div
                    key={rf.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]"
                  >
                    <div>
                      <p className="font-bold">{rf.providerRefundId || rf.id}</p>
                      <p className="text-[#667085] dark:text-[#A9B4C4]">
                        Order: {rf.orderId} • {rf.reason}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge tone="teal">{rf.status}</Badge>
                      <strong>{formatCurrencyINR(rf.amountInr)}</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      )}

      {tab === "disputes" && (
        <div className="space-y-4">
          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold"><ShieldAlert className="h-4 w-4 text-[#F18B45]" /> Order Disputes</h2>
            {(disputes || []).map((d) => (
              <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                <div>
                  <p className="font-bold">{d.disputeNumber} • {d.reason} ({d.raisedByName})</p>
                  <p>{d.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={d.status === "RESOLVED" ? "teal" : "amber"}>{d.status}</Badge>
                  {d.status !== "RESOLVED" && (
                    <Button size="sm" onClick={() => resolveDispute.mutate(d.id)}>Resolve</Button>
                  )}
                </div>
              </div>
            ))}
          </Card>

          <Card className="space-y-3">
            <h2 className="font-bold">Support Tickets</h2>
            {(tickets || []).map((tk) => (
              <div key={tk.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                <div>
                  <p className="font-bold">{tk.ticketNumber} • {tk.subject} ({tk.userName})</p>
                  <p>{tk.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={tk.status === "RESOLVED" ? "teal" : "amber"}>{tk.status}</Badge>
                  {tk.status !== "RESOLVED" && (
                    <Button size="sm" onClick={() => resolveTicket.mutate(tk.id)}>Mark Resolved</Button>
                  )}
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}

      {tab === "settings" && (
        <Card className="space-y-3">
          <h2 className="flex items-center gap-2 font-bold"><Settings className="h-4 w-4 text-[#F18B45]" /> Platform Commission & Operations Settings</h2>
          {(settings || []).map((s) => (
            <form
              key={s.id}
              onSubmit={(e) => {
                e.preventDefault();
                const val = (e.currentTarget.elements.namedItem("val") as HTMLInputElement).value;
                updateSetting.mutate({ key: s.settingKey, value: val });
              }}
              className="flex flex-wrap items-end gap-3 rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]"
            >
              <div className="flex-1">
                <p className="font-bold">{s.settingKey}</p>
                {s.description && <p className="text-[#667085] dark:text-[#A9B4C4]">{s.description}</p>}
              </div>
              <Input name="val" defaultValue={s.settingValue} className="w-40" />
              <Button size="sm" type="submit">Update</Button>
            </form>
          ))}
        </Card>
      )}

      <Modal open={broadcastOpen} onClose={() => setBroadcastOpen(false)} title="Broadcast Notification to All Active Users">
        <div className="space-y-4">
          <Input label="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Textarea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setBroadcastOpen(false)}>Cancel</Button>
            <Button loading={broadcast.isPending} disabled={!title || !message} onClick={() => broadcast.mutate()}>Send Broadcast</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
