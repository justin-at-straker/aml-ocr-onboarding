import type { ComponentProps } from "react"
import { cn } from "../../lib/utils"

export type SuggestionsProps = ComponentProps<"div">

export function Suggestions({ className, ...props }: SuggestionsProps) {
  return <div className={cn("flex flex-col divide-y border-y", className)} {...props} />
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
        "cursor-pointer px-1 py-2.5 text-left text-[13px] leading-snug text-muted-foreground transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none",
        className
      )}
      onClick={() => onClick?.(suggestion)}
      {...props}
    >
      {children ?? suggestion}
    </button>
  )
}
