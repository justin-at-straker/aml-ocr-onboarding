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
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "./components/ui/empty"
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
      <Empty className="px-4 py-10">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ShieldCheckIcon className="text-success-foreground" aria-hidden="true" />
          </EmptyMedia>
          <EmptyTitle className="text-sm">No compliance alerts raised</EmptyTitle>
          <EmptyDescription className="text-xs leading-relaxed">
            Upload a document or update onboarding details. Any AML/CDD risks, expired IDs, or
            verification checks requiring officer acknowledgement will appear here.
          </EmptyDescription>
        </EmptyHeader>
      </Empty>
    )
  }

  return (
    <section
      className={cn(
        "flex flex-col gap-3",
        !compact &&
          cn(
            "rounded-2xl border p-4 transition-colors",
            unacknowledged.length === 0
              ? "border-success/32 bg-success/4"
              : "border-warning/32 bg-warning/4"
          )
      )}
      aria-label="Compliance alerts"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 text-xs leading-relaxed text-muted-foreground">
          Compliance officer sign-off required for each flagged risk before submission.
        </p>
        <Badge
          variant={unacknowledged.length === 0 ? "success" : "error"}
          className="font-mono"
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
                "animate-card-in gap-2 rounded-xl px-3.5 py-3 transition-colors duration-200",
                ack
                  ? "border-success/32 bg-card"
                  : alert.severity === "critical"
                    ? "border-destructive/32 bg-destructive/4"
                    : alert.severity === "high"
                      ? "border-warning/32 bg-warning/4"
                      : "border-info/32 bg-info/4"
              )}
            >
              <div className="flex flex-wrap items-center gap-1.5">
                <Badge
                  variant={
                    alert.severity === "critical"
                      ? "error"
                      : alert.severity === "high"
                        ? "warning"
                        : "info"
                  }
                  size="sm"
                  className="font-mono uppercase tracking-wider"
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
                <h3 className="m-0 min-w-36 flex-1 text-[13px] font-semibold text-foreground">
                  {alert.title}
                </h3>
                {ack && (
                  <Badge variant="success" size="sm" className="font-mono">
                    <CheckCircle2Icon aria-hidden="true" />
                    {ack.at}
                  </Badge>
                )}
              </div>

              <p className="m-0 text-xs leading-relaxed text-muted-foreground">{alert.detail}</p>
              <p className="m-0 text-xs leading-relaxed text-muted-foreground">
                <strong className="font-medium text-foreground">Required check:</strong>{" "}
                {alert.action}
              </p>

              <Field className="mt-0.5 flex-row items-center gap-2 border-t border-dashed pt-2">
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
            </Card>
          )
        })}
      </div>
    </section>
  )
}
