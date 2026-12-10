import { CircleCheck, TriangleAlert, CircleX, ShieldCheck } from "lucide-react";
import { overallStatus, type Check } from "@/lib/checks";
import { cn } from "@/lib/utils";
const icons = { pass: CircleCheck, warn: TriangleAlert, fail: CircleX };
const colors = { pass: "text-ok", warn: "text-warn", fail: "text-bad" };
export function Status({ status }: { status: "Checked" | "Needs review" }) {
  const Icon = status === "Checked" ? CircleCheck : TriangleAlert;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium",
        status === "Checked" ? "bg-ok/10 text-ok" : "bg-warn/10 text-warn",
      )}
    >
      <Icon className="size-3.5" aria-hidden="true" />
      {status}
    </span>
  );
}
export function ChecksCard({ checks }: { checks: Check[] }) {
  return (
    <section className="mt-7 border-t pt-6" aria-label="Invoice checks">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h3 className="flex items-center gap-2 text-base font-semibold">
          <ShieldCheck className="size-4 text-brand" aria-hidden="true" />
          Checks
        </h3>
        <span aria-live="polite">
          <Status status={overallStatus(checks)} />
        </span>
      </div>
      <ul className="divide-y">
        {checks.map((check) => {
          const Icon = icons[check.status];
          return (
            <li key={check.id} className="flex gap-2.5 py-3">
              <Icon
                className={cn("mt-0.5 size-4 shrink-0", colors[check.status])}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1">
                <div className="flex justify-between gap-2">
                  <span className="text-xs font-medium">{check.label}</span>
                  <span className={cn("text-[10px] font-medium capitalize", colors[check.status])}>
                    {check.status}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[10px] leading-5 text-muted-foreground">
                  {check.reason}
                </p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">
        Amounts allow a difference of 0.01. Tax uses subtotal × rate; discounts that change the
        taxable base need review.
      </p>
    </section>
  );
}
