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
        "cursor-pointer rounded-xl border bg-card bg-clip-padding px-3 py-2.5 text-left text-[13px] leading-snug text-card-foreground shadow-xs/5 transition-colors hover:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 focus-visible:outline-none",
        className
      )}
      onClick={() => onClick?.(suggestion)}
      {...props}
    >
      {children ?? suggestion}
    </button>
  )
}
