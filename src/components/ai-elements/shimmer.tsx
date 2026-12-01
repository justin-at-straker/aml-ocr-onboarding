import { memo, type ComponentProps } from "react"
import { cn } from "../../lib/utils"

export type ShimmerProps = ComponentProps<"p"> & {
  children: string
}

export const Shimmer = memo(function Shimmer({
  children,
  className,
  ...props
}: ShimmerProps) {
  return (
    <p
      className={cn(
        "m-0 inline-block bg-[linear-gradient(110deg,var(--muted-foreground)_35%,var(--foreground)_50%,var(--muted-foreground)_65%)] bg-size-[220%_100%] bg-clip-text text-xs font-medium text-transparent animate-[aiShimmer_1.8s_linear_infinite]",
        className
      )}
      {...props}
    >
      {children}
    </p>
  )
})
