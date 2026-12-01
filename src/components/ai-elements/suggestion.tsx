import type { ComponentProps } from "react"
import { cn } from "../../lib/utils"

export type SuggestionsProps = ComponentProps<"div">

export function Suggestions({ className, ...props }: SuggestionsProps) {
  return <div className={cn("flex flex-col gap-2", className)} {...props} />
}

export type SuggestionProps = Omit<ComponentProps<"button">, "onClick"> & {
  suggestion: string
  onClick?: (suggestion: string) => void
}

export function Suggestion({
  suggestion,
  onClick,
  className,
  children,
  ...props
}: SuggestionProps) {
  return (
    <button
      type="button"
      className={cn(
        "cursor-pointer rounded-xl border border-brand-border bg-brand-surface px-3 py-2.5 text-left text-[13px] leading-snug text-brand-ink transition-colors hover:border-[#9fb7f5] hover:bg-[#eef4ff] hover:text-[#1b3ea8]",
        className
      )}
      onClick={() => onClick?.(suggestion)}
      {...props}
    >
      {children ?? suggestion}
    </button>
  )
}
