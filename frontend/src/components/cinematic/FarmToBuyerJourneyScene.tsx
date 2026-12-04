import { useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, CheckCircle2, IndianRupee, ShieldCheck, Sprout, Truck } from "lucide-react";

const NODES = [
  { id: "farm", label: "Verified Farmer Listing", icon: Sprout, desc: "Farmers list grains, pulses, vegetables, turmeric, oilseeds & spices with retail and wholesale MOQ pricing." },
  { id: "verify", label: "Admin Approval Gate", icon: ShieldCheck, desc: "No unverified product publishes automatically—storefronts and listings pass backend Admin moderation." },
  { id: "logistics", label: "Split Orders & Logistics", icon: Truck, desc: "Farmer-managed dispatch, FarmWise delivery partners, or farm-gate pickup with audit trails." },
  { id: "payout", label: "Transparent Settlement", icon: IndianRupee, desc: "Clear platform commission %, HMAC payment verification, and auditable INR seller payouts." },
];

export function FarmToBuyerJourneyScene() {
  const [selected, setSelected] = useState(NODES[0]);

  return (
    <div className="rounded-2xl border border-[#E5E1D8] bg-white p-5 shadow-sm dark:border-[#2C415A] dark:bg-[#17283D]">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold text-[#17283D] dark:text-[#F5F1E8]">Direct Farm-to-Buyer & Wholesale Pipeline</h3>
          <p className="text-xs text-[#667085] dark:text-[#A9B4C4]">Select any milestone to inspect backend marketplace workflow</p>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE0] px-3 py-1 text-xs font-semibold text-[#17283D] dark:bg-[#263B53] dark:text-[#F18B45]">
          <CheckCircle2 className="h-3.5 w-3.5 text-[#2F8F83]" /> Server-Enforced Approval & Checkout
        </span>
      </div>

      <div className="grid gap-3 md:grid-cols-4">
        {NODES.map((node, i) => {
          const Icon = node.icon;
          const isSelected = selected.id === node.id;
          return (
            <motion.button
              key={node.id}
              type="button"
              whileHover={{ y: -2 }}
              onClick={() => setSelected(node)}
              className={`relative flex flex-col items-start rounded-xl border p-4 text-left transition ${
                isSelected
                  ? "border-[#F18B45] bg-[#FAF5EC] dark:border-[#F18B45] dark:bg-[#263B53]"
                  : "border-[#E5E1D8] bg-white hover:border-[#17283D]/40 dark:border-[#2C415A] dark:bg-[#17283D]"
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span
                  className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                    isSelected ? "bg-[#F18B45] text-[#17283D]" : "bg-[#17283D] text-[#F5F1E8] dark:bg-[#0F1B2B]"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                {i < NODES.length - 1 && (
                  <ArrowRight className="hidden h-4 w-4 text-[#667085] md:block" />
                )}
              </div>
              <p className="mt-3 text-sm font-bold text-[#17283D] dark:text-[#F5F1E8]">{node.label}</p>
              <p className="mt-0.5 text-[11px] font-medium text-[#667085] dark:text-[#A9B4C4]">Step 0{i + 1}</p>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-4 rounded-xl border border-[#E5E1D8] bg-[#F5F1E8] p-4 text-sm dark:border-[#2C415A] dark:bg-[#0F1B2B]">
        <span className="font-bold text-[#17283D] dark:text-[#F18B45]">{selected.label}: </span>
        <span className="text-[#4E5A6C] dark:text-[#CBD4E0]">{selected.desc}</span>
      </div>
    </div>
  );
}
