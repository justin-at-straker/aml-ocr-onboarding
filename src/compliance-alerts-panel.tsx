import { Checkbox, CheckboxIndicator } from "@ui-sdk/react/checkbox"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { CheckIcon } from "lucide-react"
import type { ComplianceAlert } from "./compliance-alerts"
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

const SEVERITY_LABELS: Record<ComplianceAlert["severity"], string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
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
      <div className="py-10 text-left">
        <h3 className="m-0 text-sm font-medium text-foreground">
          No compliance alerts raised
        </h3>
        <p className="m-0 mt-1 text-xs leading-relaxed text-muted-foreground">
          Upload a document or update onboarding details. Expired IDs, missing proof of address,
          or PEP flags requiring officer acknowledgement appear here.
        </p>
      </div>
    )
  }

  return (
    <section
      className={cn(
        "flex flex-col gap-4",
        !compact && "border-t pt-6"
      )}
      aria-label="Compliance alerts"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="m-0 text-xs leading-relaxed text-muted-foreground">
          Officer sign-off required for each flagged risk before submission.
        </p>
        <span
          className={cn(
            "text-xs font-medium tabular-nums",
            unacknowledged.length === 0
              ? "text-success-foreground"
              : "text-destructive-foreground"
          )}
        >
          {acknowledgedCount} / {alerts.length} acknowledged
        </span>
      </div>

      <div className="flex flex-col divide-y border-y">
        {alerts.map((alert) => {
          const ack = getAck(alert)
          return (
            <div
              key={alert.id}
              className="animate-card-in flex flex-col gap-2 py-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span
                    className={cn(
                      "text-xs font-semibold",
                      ack
                        ? "text-success-foreground"
                        : alert.severity === "critical"
                          ? "text-destructive-foreground"
                          : alert.severity === "high"
                            ? "text-warning-foreground"
                            : "text-info-foreground"
                    )}
                  >
                    {SEVERITY_LABELS[alert.severity]}
                  </span>
                  <h3 className="m-0 text-[13px] font-semibold text-foreground">
                    {alert.title}
                  </h3>
                </div>
                {ack && (
                  <span className="font-mono text-[11px] text-success-foreground tabular-nums">
                    Acknowledged {ack.at}
                  </span>
                )}
              </div>

              <p className="m-0 text-xs leading-relaxed text-muted-foreground">{alert.detail}</p>
              <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                <strong className="font-medium text-foreground">Required check:</strong>{" "}
                {alert.action}
              </p>

              <Field className="mt-1 flex-row items-center gap-2">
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
                <FieldLabel className="cursor-pointer text-xs font-medium text-foreground">
                  {alert.ackLabel}
                </FieldLabel>
              </Field>
            </div>
          )
        })}
      </div>
    </section>
  )
}
