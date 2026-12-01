import { useState, type ComponentProps } from "react"
import { CheckIcon, CopyIcon } from "lucide-react"
import { cn } from "../../lib/utils"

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
      className={cn(
        "overflow-hidden rounded-lg border border-brand-border bg-brand-page",
        className
      )}
      {...props}
    >
      <div className="flex items-center justify-between border-b border-brand-border bg-muted px-2.5 py-1">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-brand-slate">
          {language}
        </span>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-medium text-brand-slate transition-colors hover:bg-white hover:text-brand-ink"
          onClick={handleCopy}
          aria-label="Copy tool payload"
        >
          {copied ? (
            <>
              <CheckIcon className="size-3" aria-hidden="true" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <CopyIcon className="size-3" aria-hidden="true" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="m-0 max-h-44 overflow-auto px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-brand-ink">
        <code>{code}</code>
      </pre>
    </div>
  )
}
