import { Separator as SeparatorPrimitive } from "@base-ui/react/separator"
import type React from "react"
import { cn } from "../../lib/utils"

export function Separator({
  className,
  orientation = "horizontal",
  ...props
}: SeparatorPrimitive.Props): React.ReactElement {
  return (
    <SeparatorPrimitive
      className={cn(
        "shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:not-[[class^='h-']]:not-[[class*='_h-']]:self-stretch",
        className
      )}
      // Avoid colliding with @ui-sdk/core/web.css [data-slot="separator"] rules.
      data-slot="coss-separator"
      orientation={orientation}
      {...props}
    />
  )
}

export { SeparatorPrimitive }
