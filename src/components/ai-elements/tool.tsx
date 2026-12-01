import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible"
import type { DynamicToolUIPart, ToolUIPart } from "ai"
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CircleIcon,
  ClockIcon,
  WrenchIcon,
  XCircleIcon,
} from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { isValidElement } from "react"
import { cn } from "../../lib/utils"
import { Badge, type BadgeProps } from "../ui/badge"
import { CodeBlock } from "./code-block"

export type ToolProps = ComponentProps<typeof Collapsible>

export function Tool({ className, ...props }: ToolProps) {
  return (
    <Collapsible
      className={cn(
        "group w-full overflow-hidden rounded-xl border border-brand-border bg-white",
        className
      )}
      {...props}
    />
  )
}

export type ToolPart = ToolUIPart | DynamicToolUIPart

export type ToolHeaderProps = {
  title?: string
  className?: string
} & (
  | { type: ToolUIPart["type"]; state: ToolUIPart["state"]; toolName?: never }
  | {
      type: DynamicToolUIPart["type"]
      state: DynamicToolUIPart["state"]
      toolName: string
    }
)

const statusLabels: Record<string, string> = {
  "approval-requested": "Awaiting Approval",
  "approval-responded": "Responded",
  "input-available": "Running",
  "input-streaming": "Pending",
  "output-available": "Completed",
  "output-denied": "Denied",
  "output-error": "Error",
}

const statusVariants: Record<string, BadgeProps["variant"]> = {
  "approval-requested": "warning",
  "approval-responded": "info",
  "input-available": "info",
  "input-streaming": "secondary",
  "output-available": "success",
  "output-denied": "warning",
  "output-error": "destructive",
}

function getStatusIcon(status: string): ReactNode {
  switch (status) {
    case "approval-requested":
      return <ClockIcon className="size-3.5" aria-hidden="true" />
    case "approval-responded":
      return <CheckCircleIcon className="size-3.5" aria-hidden="true" />
    case "input-available":
      return <ClockIcon className="size-3.5 animate-pulse" aria-hidden="true" />
    case "input-streaming":
      return <CircleIcon className="size-3.5" aria-hidden="true" />
    case "output-available":
      return <CheckCircleIcon className="size-3.5" aria-hidden="true" />
    case "output-denied":
    case "output-error":
      return <XCircleIcon className="size-3.5" aria-hidden="true" />
    default:
      return <CircleIcon className="size-3.5" aria-hidden="true" />
  }
}

export function getStatusBadge(status: ToolPart["state"]) {
  const label = statusLabels[status] ?? status
  return (
    <Badge
      variant={statusVariants[status] ?? "secondary"}
      className="px-2 py-0.5 text-[11px]"
    >
      {getStatusIcon(status)}
      <span>{label}</span>
    </Badge>
  )
}

export function ToolHeader({
  className,
  title,
  type,
  state,
  toolName,
  ...props
}: ToolHeaderProps) {
  const derivedName =
    type === "dynamic-tool" ? toolName : type.split("-").slice(1).join("-")

  return (
    <CollapsibleTrigger
      data-no-default-chevron
      className={cn(
        "flex h-auto w-full cursor-pointer items-center justify-between gap-2.5 rounded-none border-none bg-brand-surface px-3 py-2.5 text-left text-brand-ink transition-colors hover:bg-[#eef4ff]",
        className
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        <WrenchIcon className="size-3.5 shrink-0 text-brand-slate" aria-hidden="true" />
        <span className="text-xs font-semibold text-brand-ink">{title ?? derivedName}</span>
        {getStatusBadge(state)}
      </span>
      <ChevronDownIcon
        className="size-4 shrink-0 text-brand-slate transition-transform duration-200 group-data-open:rotate-180"
        aria-hidden="true"
      />
    </CollapsibleTrigger>
  )
}

export type ToolContentProps = ComponentProps<typeof CollapsiblePanel>

export function ToolContent({ className, ...props }: ToolContentProps) {
  return (
    <CollapsiblePanel
      className={cn(
        "flex flex-col gap-3 border-t border-brand-border bg-white p-3",
        className
      )}
      {...props}
    />
  )
}

export type ToolInputProps = ComponentProps<"div"> & {
  input: ToolPart["input"]
}

export function ToolInput({ className, input, ...props }: ToolInputProps) {
  return (
    <div className={cn("flex flex-col gap-1.5 overflow-hidden", className)} {...props}>
      <h4 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
        Parameters
      </h4>
      <CodeBlock code={JSON.stringify(input ?? {}, null, 2)} language="json" />
    </div>
  )
}

export type ToolOutputProps = ComponentProps<"div"> & {
  output?: ToolPart["output"]
  errorText?: ToolPart["errorText"]
}

export function ToolOutput({
  className,
  output,
  errorText,
  ...props
}: ToolOutputProps) {
  if (output === undefined && !errorText) {
    return null
  }

  let rendered: ReactNode = <div>{output as ReactNode}</div>
  if (typeof output === "object" && output !== null && !isValidElement(output)) {
    rendered = <CodeBlock code={JSON.stringify(output, null, 2)} language="json" />
  } else if (typeof output === "string") {
    rendered = <CodeBlock code={output} language="json" />
  }

  return (
    <div className={cn("flex flex-col gap-1.5", className)} {...props}>
      <h4 className="m-0 font-mono text-[11px] font-semibold uppercase tracking-wider text-brand-slate">
        {errorText ? "Error" : "Result"}
      </h4>
      {errorText ? (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
          {errorText}
        </div>
      ) : (
        rendered
      )}
    </div>
  )
}
