import {
  Collapsible,
  CollapsiblePanel,
  CollapsibleTrigger,
} from "@ui-sdk/react/collapsible"
import type { DynamicToolUIPart, ToolUIPart } from "ai"
import { ChevronDownIcon } from "lucide-react"
import type { ComponentProps, ReactNode } from "react"
import { isValidElement } from "react"
import { cn } from "../../lib/utils"
import { Alert, AlertDescription } from "../ui/alert"
import { CodeBlock } from "./code-block"

export type ToolProps = ComponentProps<typeof Collapsible>

export function Tool({ className, ...props }: ToolProps) {
  return (
    <Collapsible
      className={cn(
        "group w-full overflow-hidden rounded-lg border bg-background",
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

const statusClasses: Record<string, string> = {
  "approval-requested": "text-warning-foreground",
  "approval-responded": "text-info-foreground",
  "input-available": "text-info-foreground",
  "input-streaming": "text-muted-foreground",
  "output-available": "text-success-foreground",
  "output-denied": "text-warning-foreground",
  "output-error": "text-destructive-foreground",
}

export function getStatusBadge(status: ToolPart["state"]) {
  const label = statusLabels[status] ?? status
  return (
    <span className={cn("text-xs font-medium", statusClasses[status] ?? "text-muted-foreground")}>
      {label}
    </span>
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
        "flex h-auto w-full cursor-pointer items-center justify-between gap-2.5 rounded-none border-none bg-muted/60 px-3 py-2 text-left text-foreground transition-colors hover:bg-accent",
        className
      )}
      {...props}
    >
      <span className="flex min-w-0 flex-wrap items-baseline gap-2">
        <span className="text-xs font-medium text-foreground">{title ?? derivedName}</span>
        {getStatusBadge(state)}
      </span>
      <ChevronDownIcon
        className="size-3.5 shrink-0 text-muted-foreground transition-transform duration-150 group-data-open:rotate-180"
        aria-hidden="true"
      />
    </CollapsibleTrigger>
  )
}

export type ToolContentProps = ComponentProps<typeof CollapsiblePanel>

export function ToolContent({ className, ...props }: ToolContentProps) {
  return (
    <CollapsiblePanel
      className={cn("flex flex-col gap-3 border-t bg-background p-3", className)}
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
      <h4 className="m-0 text-xs font-medium text-muted-foreground">Parameters</h4>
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
      <h4 className="m-0 text-xs font-medium text-muted-foreground">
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
