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
        "m-0 inline-block bg-[linear-gradient(110deg,#4d5661_35%,#3366ff_50%,#4d5661_65%)] bg-size-[220%_100%] bg-clip-text text-[13px] font-medium text-transparent animate-[aiShimmer_1.8s_linear_infinite]",
        className
      )}
      {...props}
    >
      {children}
    </p>
  )
})
