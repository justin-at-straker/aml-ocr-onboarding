import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  AlertOctagonIcon,
  AlertTriangleIcon,
  CheckCircle2Icon,
  CheckIcon,
  InfoIcon,
  ShieldCheckIcon,
} from "lucide-react"
import type { ComplianceAlert } from "./compliance-alerts"
import { Badge } from "./components/ui/badge"
import { Card } from "./components/ui/card"
import { cn } from "./lib/utils"

export type AckRecord = { fingerprint: string; at: string }

export interface ComplianceAlertsPanelProps {
  alerts: ComplianceAlert[]
  getAck: (alert: ComplianceAlert) => AckRecord | null
  onAckChange: (
    alert: ComplianceAlert,
    checked: boolean,
    details: { source: string; cancel: () => void }
  ) => void
  compact?: boolean
}

export function ComplianceAlertsPanel({
  alerts,
  getAck,
  onAckChange,
  compact = false,
}: ComplianceAlertsPanelProps) {
  const unacknowledged = alerts.filter((alert) => !getAck(alert))
  const acknowledgedCount = alerts.length - unacknowledged.length

  if (alerts.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-3 px-4 py-10 text-center">
        <div className="grid size-11 place-items-center rounded-xl border border-green-200 bg-green-50 text-green-700">
          <ShieldCheckIcon className="size-5.5" aria-hidden="true" />
        </div>
        <div className="space-y-1">
          <h3 className="m-0 text-sm font-semibold text-brand-ink">
            No compliance alerts raised
          </h3>
          <p className="m-0 text-xs leading-relaxed text-brand-slate">
            Upload a document or update onboarding details. Any AML/CDD risks, expired IDs, or
            verification checks requiring officer acknowledgement will appear here.
          </p>
        </div>
      </div>
    )
  }

  return (
    <section
      className={cn(
        "flex flex-col gap-3",
        !compact &&
          cn(
            "rounded-xl border-[1.5px] p-4.5 transition-colors",
            unacknowledged.length === 0
              ? "border-green-300 bg-green-50"
              : "border-amber-300 bg-amber-50"
          )
      )}
      aria-label="Compliance alerts"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs leading-relaxed text-brand-slate">
          Compliance officer sign-off required for each flagged risk before submission.
        </p>
        <Badge
          variant={unacknowledged.length === 0 ? "success" : "destructive"}
          className="font-mono text-[11px]"
        >
          {acknowledgedCount} / {alerts.length} acknowledged
        </Badge>
      </div>

      <div className="flex flex-col gap-2.5">
        {alerts.map((alert) => {
          const ack = getAck(alert)
          return (
            <Card
              key={alert.id}
              className={cn(
                "animate-card-in gap-2 rounded-xl px-3.5 py-3 shadow-none transition-all duration-200",
                ack
                  ? "border-green-200 bg-white"
                  : alert.severity === "critical"
                    ? "border-red-300 bg-[#fffafa]"
                    : alert.severity === "high"
                      ? "border-orange-300 bg-[#fffcf8]"
                      : "border-[#bfd2ff] bg-[#fafcff]"
              )}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    alert.severity === "critical"
                      ? "destructive"
                      : alert.severity === "high"
                        ? "warning"
                        : "info"
                  }
                  className="px-2 py-0.5 font-mono text-[10.5px] font-bold uppercase tracking-wider"
                >
                  {alert.severity === "critical" ? (
                    <AlertOctagonIcon aria-hidden="true" />
                  ) : alert.severity === "high" ? (
                    <AlertTriangleIcon aria-hidden="true" />
                  ) : (
                    <InfoIcon aria-hidden="true" />
                  )}
                  {alert.severity}
                </Badge>
                <h3 className="m-0 min-w-36 flex-1 text-[13.5px] font-bold text-brand-ink">
                  {alert.title}
                </h3>
                {ack && (
                  <Badge variant="success" className="px-2 py-0.5 font-mono text-[10.5px]">
                    <CheckCircle2Icon aria-hidden="true" />
                    {ack.at}
                  </Badge>
                )}
              </div>

              <p className="m-0 text-xs leading-relaxed text-brand-slate">{alert.detail}</p>
              <p className="m-0 text-xs leading-relaxed text-brand-slate">
                <strong className="font-semibold text-brand-ink">Required check:</strong>{" "}
                {alert.action}
              </p>

              <Field className="mt-0.5 flex-row items-center gap-2 border-t border-dashed border-brand-border pt-2">
                <Checkbox
                  name={`ack-${alert.id}`}
                  checked={Boolean(ack)}
                  onCheckedChange={(next, details) =>
                    onAckChange(alert, next === true, details)
                  }
                >
                  <CheckboxIndicator>
                    <CheckIcon className="size-3.5" aria-hidden="true" />
                  </CheckboxIndicator>
                </Checkbox>
                <FieldLabel className="cursor-pointer text-xs font-semibold text-brand-ink">
                  {alert.ackLabel}
                </FieldLabel>
              </Field>
            </Card>
          )
        })}
      </div>
    </section>
  )
}
