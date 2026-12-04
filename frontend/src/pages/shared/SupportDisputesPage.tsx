import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AlertCircle, HelpCircle, Plus } from "lucide-react";
import { supportApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatDateTime } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Breadcrumbs } from "@/components/ui/Feedback";

export function SupportDisputesPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  const { data: tickets } = useQuery({ queryKey: ["support", "tickets"], queryFn: supportApi.myTickets });
  const { data: disputes } = useQuery({ queryKey: ["support", "disputes"], queryFn: supportApi.myDisputes });

  const form = useForm({
    defaultValues: {
      category: "ORDER",
      priority: "MEDIUM",
      subject: "",
      description: "",
      orderId: "",
    },
  });

  const createTicket = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      supportApi.createTicket({
        ...v,
        orderId: v.orderId || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["support", "tickets"] });
      form.reset();
      success("Support ticket created");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Support & Disputes" }]} />

      <div>
        <h1 className="font-display text-3xl font-bold">Support Center & Order Disputes</h1>
        <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
          Open support requests with FarmWise Admin or track the status of active order disputes.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="h-fit space-y-4 lg:col-span-5">
          <h2 className="flex items-center gap-2 font-bold">
            <HelpCircle className="h-5 w-5 text-[#F18B45]" />
            Open Support Ticket
          </h2>
          <form onSubmit={form.handleSubmit((v) => createTicket.mutate(v))} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <Select label="Category" {...form.register("category")}>
                <option value="ORDER">Order & Delivery</option>
                <option value="PAYMENT">Payment & Payout</option>
                <option value="QUALITY">Produce Quality</option>
                <option value="ACCOUNT">Account / Verification</option>
                <option value="OTHER">Other</option>
              </Select>
              <Select label="Priority" {...form.register("priority")}>
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
              </Select>
            </div>
            <Input label="Subject" required {...form.register("subject", { required: true })} />
            <Textarea label="Description" required {...form.register("description", { required: true })} />
            <Button type="submit" loading={createTicket.isPending} className="w-full" icon={<Plus className="h-4 w-4" />}>
              Submit Ticket
            </Button>
          </form>
        </Card>

        <div className="space-y-5 lg:col-span-7">
          <Card className="space-y-3">
            <h2 className="font-bold">My Support Tickets</h2>
            {(tickets || []).length === 0 ? (
              <p className="text-xs text-[#667085]">No support tickets opened.</p>
            ) : (
              (tickets || []).map((t) => (
                <div key={t.id} className="rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{t.ticketNumber} • {t.subject}</span>
                    <Badge tone={t.status === "RESOLVED" ? "green" : "amber"}>{t.status}</Badge>
                  </div>
                  <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">{t.description}</p>
                  {t.adminResponse && (
                    <p className="mt-2 rounded-lg bg-[#F5F1E8] p-2 dark:bg-[#263B53]">
                      <strong>Admin Response:</strong> {t.adminResponse}
                    </p>
                  )}
                  <p className="mt-1 text-[10px] opacity-70">{formatDateTime(t.createdAt)}</p>
                </div>
              ))
            )}
          </Card>

          <Card className="space-y-3">
            <h2 className="flex items-center gap-2 font-bold">
              <AlertCircle className="h-4 w-4 text-amber-600" />
              My Order Disputes
            </h2>
            {(disputes || []).length === 0 ? (
              <p className="text-xs text-[#667085]">No order disputes filed.</p>
            ) : (
              (disputes || []).map((d) => (
                <div key={d.id} className="rounded-xl border border-[#E5E1D8] p-3 text-xs dark:border-[#2C415A]">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{d.disputeNumber} • {d.reason}</span>
                    <Badge tone={d.status === "RESOLVED" ? "green" : "amber"}>{d.status}</Badge>
                  </div>
                  <p className="mt-1 text-[#667085] dark:text-[#A9B4C4]">{d.description}</p>
                  {d.resolutionNote && (
                    <p className="mt-2 rounded-lg bg-[#F5F1E8] p-2 dark:bg-[#263B53]">
                      <strong>Resolution ({d.resolutionOutcome}):</strong> {d.resolutionNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
