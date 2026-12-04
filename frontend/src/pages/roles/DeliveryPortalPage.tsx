import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Camera, MapPin, Truck } from "lucide-react";
import { logisticsApi, userApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Field";
import { Breadcrumbs, EmptyState } from "@/components/ui/Feedback";

export function DeliveryPortalPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [receiverName, setReceiverName] = useState("");
  const [notes, setNotes] = useState("");

  const { data: profile } = useQuery({ queryKey: ["delivery", "profile"], queryFn: userApi.getDeliveryProfile });
  const { data: zones } = useQuery({ queryKey: ["delivery", "zones"], queryFn: logisticsApi.zones });
  const { data: assignments } = useQuery({ queryKey: ["delivery", "assignments"], queryFn: logisticsApi.myAssignments });

  const updateStatus = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      logisticsApi.updateStatus(id, { status, notes: `Updated to ${status}` }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["delivery", "assignments"] });
      success("Delivery status updated");
    },
    onError: (err) => error("Update failed", extractErrorMessage(err)),
  });

  const uploadProof = useMutation({
    mutationFn: ({ id, file }: { id: string; file: File }) =>
      logisticsApi.uploadProof(id, { file, receiverName: receiverName || "Recipient", notes }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["delivery", "assignments"] });
      setReceiverName("");
      setNotes("");
      success("Delivery proof uploaded & marked Delivered");
    },
    onError: (err) => error("Upload failed", extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Delivery Partner Portal" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Delivery & Logistics Partner Workspace</h1>
          <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
            Manage assigned farm-to-buyer dispatches across Telangana & regional zones with proof-of-delivery photo uploads.
          </p>
        </div>
        {profile && (
          <Badge tone={profile.verificationStatus === "APPROVED" ? "green" : "amber"}>
            {profile.partnerName} • {profile.verificationStatus} • {profile.completedDeliveries} Completed
          </Badge>
        )}
      </div>

      <Card className="space-y-2">
        <h2 className="flex items-center gap-2 font-bold">
          <MapPin className="h-4 w-4 text-[#F18B45]" />
          Active Regional Delivery Zones
        </h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {(zones || []).map((z) => (
            <div key={z.id} className="rounded-xl border border-[#E5E1D8] p-2.5 text-xs dark:border-[#2C415A]">
              <p className="font-bold">{z.zoneName}</p>
              <p className="text-[#667085]">
                {z.district}, {z.state} • Base Fee {formatCurrencyINR(z.baseFeeInr)} (~{z.estimatedHours}h)
              </p>
            </div>
          ))}
        </div>
      </Card>

      {!assignments || assignments.length === 0 ? (
        <EmptyState icon={<Truck className="h-6 w-6" />} title="No delivery assignments yet" description="Assigned pickups from verified farms will appear here." />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <Card key={a.id} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-bold">Assignment {a.id.slice(0, 8)} • {a.district || a.state}</h3>
                  <p className="text-xs text-[#667085]">
                    <strong>Pickup:</strong> {a.pickupAddress} → <strong>Drop:</strong> {a.dropAddress}
                  </p>
                </div>
                <Badge tone={a.status === "DELIVERED" ? "green" : "amber"}>{a.status}</Badge>
              </div>

              <div className="flex flex-wrap gap-2">
                {["PICKUP_SCHEDULED", "PICKED_UP", "IN_TRANSIT", "OUT_FOR_DELIVERY", "DELIVERED"].map((st) => (
                  <Button
                    key={st}
                    size="sm"
                    variant={a.status === st ? "primary" : "outline"}
                    onClick={() => updateStatus.mutate({ id: a.id, status: st })}
                  >
                    {st}
                  </Button>
                ))}
              </div>

              <div className="grid gap-3 rounded-xl bg-[#F5F1E8] p-3 text-xs dark:bg-[#263B53] sm:grid-cols-3 sm:items-end">
                <Input label="Receiver Name" value={receiverName} onChange={(e) => setReceiverName(e.target.value)} placeholder="Customer name" />
                <Input label="Delivery Notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Gate / OTP confirmation" />
                <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#17283D] px-4 py-2.5 font-semibold text-white hover:bg-[#263B53] dark:bg-[#F18B45] dark:hover:bg-[#E07A35]">
                  <Camera className="h-4 w-4" />
                  Upload Proof Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) uploadProof.mutate({ id: a.id, file: f });
                    }}
                  />
                </label>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
