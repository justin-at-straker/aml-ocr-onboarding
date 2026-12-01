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
import { Alert, AlertDescription } from "../ui/alert"
import { Badge, type BadgeProps } from "../ui/badge"
import { CodeBlock } from "./code-block"

export type ToolProps = ComponentProps<typeof Collapsible>

export function Tool({ className, ...props }: ToolProps) {
  return (
    <Collapsible
      className={cn(
        "group w-full overflow-hidden rounded-xl border bg-card shadow-xs/5",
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
  "output-error": "error",
}

function getStatusIcon(status: string): ReactNode {
  switch (status) {
    case "approval-requested":
      return <ClockIcon aria-hidden="true" />
    case "approval-responded":
      return <CheckCircleIcon aria-hidden="true" />
    case "input-available":
      return <ClockIcon className="animate-pulse" aria-hidden="true" />
    case "input-streaming":
      return <CircleIcon aria-hidden="true" />
    case "output-available":
      return <CheckCircleIcon aria-hidden="true" />
    case "output-denied":
    case "output-error":
      return <XCircleIcon aria-hidden="true" />
    default:
      return <CircleIcon aria-hidden="true" />
  }
}

export function getStatusBadge(status: ToolPart["state"]) {
  const label = statusLabels[status] ?? status
  return (
    <Badge variant={statusVariants[status] ?? "secondary"} size="sm">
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
        "flex h-auto w-full cursor-pointer items-center justify-between gap-2.5 rounded-none border-none bg-muted/50 px-3 py-2.5 text-left text-foreground transition-colors hover:bg-accent",
        className
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-wrap items-center gap-2">
        <WrenchIcon className="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
        <span className="text-xs font-medium text-foreground">{title ?? derivedName}</span>
        {getStatusBadge(state)}
      </span>
      <ChevronDownIcon
        className="size-4 shrink-0 text-muted-foreground transition-transform duration-200 group-data-open:rotate-180"
        aria-hidden="true"
      />
    </CollapsibleTrigger>
  )
}

export type ToolContentProps = ComponentProps<typeof CollapsiblePanel>

export function ToolContent({ className, ...props }: ToolContentProps) {
  return (
    <CollapsiblePanel
      className={cn("flex flex-col gap-3 border-t bg-card p-3", className)}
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
      <h4 className="m-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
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
      <h4 className="m-0 font-mono text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
        {errorText ? "Error" : "Result"}
      </h4>
      {errorText ? (
        <Alert variant="error" className="px-3 py-2 text-xs">
          <AlertDescription>{errorText}</AlertDescription>
        </Alert>
      ) : (
        rendered
      )}
    </div>
  )
}
