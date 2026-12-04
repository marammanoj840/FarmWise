import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { Calendar, CheckCircle2, Plus, Trash2, Users } from "lucide-react";
import { calendarApi, cultivationApi, farmApi } from "@/api/services";
import { useToast } from "@/context/ToastContext";
import { extractErrorMessage, formatCurrencyINR, formatDate } from "@/utils/format";
import { Badge, Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Input, Select, Textarea } from "@/components/ui/Field";
import { Breadcrumbs, EmptyState } from "@/components/ui/Feedback";

const addDaysIso = (days: number) => new Date(Date.now() + days * 86400000).toISOString().slice(0, 10);

const INITIAL_CALENDAR_DEFAULTS = {
  farmId: "",
  cropName: "Paddy (Rice)",
  season: "Kharif",
  sowingStart: addDaysIso(0),
  sowingEnd: addDaysIso(14),
  expectedHarvestStart: addDaysIso(115),
  expectedHarvestEnd: addDaysIso(130),
  notes: "",
};

const INITIAL_LABOR_DEFAULTS = {
  farmId: "",
  workDate: addDaysIso(0),
  taskType: "Weeding & Mulching",
  workerCount: 4,
  hoursWorked: 8,
  wageTotalInr: 2400,
  notes: "",
};

export function CropCalendarPage() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();
  const [tab, setTab] = useState<"calendar" | "labor">("calendar");

  const { data: farms } = useQuery({ queryKey: ["farms", "all"], queryFn: () => farmApi.list(undefined, 0, 50) });
  const { data: calendars } = useQuery({ queryKey: ["calendar", "list"], queryFn: () => calendarApi.list() });
  const { data: labor } = useQuery({ queryKey: ["cultivation", "labor"], queryFn: () => cultivationApi.listLabor() });

  const calForm = useForm({
    defaultValues: INITIAL_CALENDAR_DEFAULTS,
  });

  const laborForm = useForm({
    defaultValues: INITIAL_LABOR_DEFAULTS,
  });

  const createCalendar = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      calendarApi.create({
        ...v,
        farmId: v.farmId || null,
        milestones: [
          { stage: "Land Prep & Sowing", targetDate: v.sowingStart, activity: "Basal nutrients & seed treatment", completed: false },
          { stage: "Vegetative Top-Dress", targetDate: v.sowingEnd, activity: "Weed control & nitrogen split", completed: false },
          { stage: "Harvest Readiness", targetDate: v.expectedHarvestStart, activity: "Moisture check & harvest booking", completed: false },
        ],
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["calendar", "list"] });
      success("Crop calendar created");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const toggleMilestone = useMutation({
    mutationFn: ({ calId, milestones, idx }: { calId: string; milestones: { stage: string; targetDate: string; activity: string; completed: boolean }[]; idx: number }) => {
      const updated = milestones.map((m, i) => (i === idx ? { ...m, completed: !m.completed } : m));
      return calendarApi.update(calId, { milestones: updated });
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["calendar", "list"] }),
  });

  const deleteCalendar = useMutation({
    mutationFn: calendarApi.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["calendar", "list"] }),
  });

  const createLabor = useMutation({
    mutationFn: (v: Record<string, unknown>) =>
      cultivationApi.createLabor({
        ...v,
        workerCount: Number(v.workerCount),
        hoursWorked: Number(v.hoursWorked),
        wageTotalInr: Number(v.wageTotalInr),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["cultivation", "labor"] });
      success("Labor entry recorded");
    },
    onError: (err) => error("Failed", extractErrorMessage(err)),
  });

  const deleteLabor = useMutation({
    mutationFn: cultivationApi.deleteLabor,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["cultivation", "labor"] }),
  });

  const totalWages = (labor || []).reduce((acc, r) => acc + r.wageTotalInr, 0);

  return (
    <div className="space-y-6">
      <Breadcrumbs items={[{ label: "Dashboard", to: "/app/farmer" }, { label: "Crop Calendar & Labor" }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold">Visual Crop Calendar & Farm Labor Tracker</h1>
          <p className="text-sm text-[#667085] dark:text-[#A9B4C4]">
            Plan Kharif & Yasangi sowing-to-harvest milestones and keep clear daily wage records in INR.
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant={tab === "calendar" ? "primary" : "outline"} onClick={() => setTab("calendar")} icon={<Calendar className="h-4 w-4" />}>
            Crop Calendars
          </Button>
          <Button variant={tab === "labor" ? "primary" : "outline"} onClick={() => setTab("labor")} icon={<Users className="h-4 w-4" />}>
            Farm Labor ({formatCurrencyINR(totalWages)})
          </Button>
        </div>
      </div>

      {tab === "calendar" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="h-fit space-y-4 lg:col-span-4">
            <h2 className="font-bold">Create Crop Calendar</h2>
            <form onSubmit={calForm.handleSubmit((v) => createCalendar.mutate(v))} className="space-y-3">
              <Select label="Farm (Optional)" {...calForm.register("farmId")}>
                <option value="">General Plan</option>
                {(farms?.items || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
              <Input label="Crop Name" required {...calForm.register("cropName", { required: true })} />
              <Select label="Season" {...calForm.register("season")}>
                <option value="Kharif">Kharif (Vanakalam)</option>
                <option value="Rabi">Rabi (Yasangi)</option>
                <option value="Zaid">Zaid</option>
              </Select>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Sowing Start" type="date" required {...calForm.register("sowingStart", { required: true })} />
                <Input label="Sowing End" type="date" required {...calForm.register("sowingEnd", { required: true })} />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <Input label="Harvest Start" type="date" required {...calForm.register("expectedHarvestStart", { required: true })} />
                <Input label="Harvest End" type="date" required {...calForm.register("expectedHarvestEnd", { required: true })} />
              </div>
              <Textarea label="Notes" {...calForm.register("notes")} />
              <Button type="submit" loading={createCalendar.isPending} className="w-full" icon={<Plus className="h-4 w-4" />}>
                Save Crop Calendar
              </Button>
            </form>
          </Card>

          <div className="space-y-4 lg:col-span-8">
            {!calendars || calendars.length === 0 ? (
              <EmptyState icon={<Calendar className="h-6 w-6" />} title="No calendars scheduled" description="Add your first seasonal crop calendar to track field milestones." />
            ) : (
              calendars.map((c) => (
                <Card key={c.id} className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-lg font-bold">{c.cropName}</h3>
                        <Badge tone="green">{c.season}</Badge>
                        <Badge tone="slate">{c.status}</Badge>
                      </div>
                      <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                        Sowing: {formatDate(c.sowingStart)} – {formatDate(c.sowingEnd)} • Harvest: {formatDate(c.expectedHarvestStart)} – {formatDate(c.expectedHarvestEnd)}
                      </p>
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => deleteCalendar.mutate(c.id)} icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />} />
                  </div>
                  <div className="space-y-2">
                    {c.milestones.map((m, idx) => (
                      <button
                        key={`${c.id}-${idx}`}
                        type="button"
                        onClick={() => toggleMilestone.mutate({ calId: c.id, milestones: c.milestones, idx })}
                        className="flex w-full items-center justify-between rounded-xl border border-[#E5E1D8] p-2.5 text-left text-xs hover:bg-[#F5F1E8] dark:border-[#2C415A] dark:hover:bg-[#263B53]"
                      >
                        <span className="flex items-center gap-2">
                          <CheckCircle2 className={`h-4 w-4 ${m.completed ? "text-[#F18B45]" : "text-slate-400"}`} />
                          <span className={m.completed ? "line-through opacity-70" : "font-semibold"}>{m.stage}: {m.activity}</span>
                        </span>
                        <span className="text-[#667085]">{formatDate(m.targetDate)}</span>
                      </button>
                    ))}
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "labor" && (
        <div className="grid gap-6 lg:grid-cols-12">
          <Card className="h-fit space-y-4 lg:col-span-4">
            <h2 className="font-bold">Log Farm Labor Record</h2>
            <form onSubmit={laborForm.handleSubmit((v) => createLabor.mutate(v))} className="space-y-3">
              <Select label="Farm" required {...laborForm.register("farmId", { required: true })}>
                <option value="">Select farm...</option>
                {(farms?.items || []).map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
              </Select>
              <Input label="Work Date" type="date" required {...laborForm.register("workDate", { required: true })} />
              <Input label="Task Type" required {...laborForm.register("taskType", { required: true })} />
              <div className="grid gap-3 sm:grid-cols-3">
                <Input label="Workers" type="number" required {...laborForm.register("workerCount", { required: true })} />
                <Input label="Hours" type="number" step="0.5" required {...laborForm.register("hoursWorked", { required: true })} />
                <Input label="Wages (₹)" type="number" required {...laborForm.register("wageTotalInr", { required: true })} />
              </div>
              <Textarea label="Notes" {...laborForm.register("notes")} />
              <Button type="submit" loading={createLabor.isPending} className="w-full" icon={<Plus className="h-4 w-4" />}>
                Save Labor Record
              </Button>
            </form>
          </Card>

          <div className="space-y-3 lg:col-span-8">
            {(labor || []).length === 0 ? (
              <EmptyState icon={<Users className="h-6 w-6" />} title="No labor entries yet" description="Record worker counts, hours, and INR wages per field operation." />
            ) : (
              (labor || []).map((l) => (
                <Card key={l.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="font-bold">{l.taskType}</h3>
                    <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">
                      {formatDate(l.workDate)} • {l.workerCount} workers × {l.hoursWorked} hrs
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-display text-lg font-bold">{formatCurrencyINR(l.wageTotalInr)}</span>
                    <Button size="sm" variant="ghost" onClick={() => deleteLabor.mutate(l.id)} icon={<Trash2 className="h-3.5 w-3.5 text-red-600" />} />
                  </div>
                </Card>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
