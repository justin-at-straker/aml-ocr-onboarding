import { useState, type ComponentProps } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { cn } from "../../lib/utils"
import { Button } from "../ui/button"

export type CodeBlockProps = ComponentProps<"div"> & {
  code: string
  language?: string
}

export function CodeBlock({
  code,
  language = "json",
  className,
  ...props
}: CodeBlockProps) {
  const [copied, setCopied] = useState(false)

  async function handleCopy() {
    try {
      await navigator.clipboard?.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1600)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div
      className={cn("overflow-hidden rounded-lg border bg-code", className)}
      {...props}
    >
      <div className="flex items-center justify-between border-b bg-muted px-2.5 py-1">
        <span className="font-mono text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
          {language}
        </span>
        <Button
          variant="ghost"
          size="xs"
          onClick={handleCopy}
          aria-label="Copy tool payload"
          className="h-5 px-1.5 text-[11px] text-muted-foreground"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3 text-success-foreground" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </Button>
      </div>
      <pre className="m-0 max-h-44 overflow-auto px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-code-foreground">
        <code>{code}</code>
      </pre>
    </div>
  )
}
