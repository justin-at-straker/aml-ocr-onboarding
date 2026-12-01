import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "../../lib/utils"

const alertVariants = cva(
  "relative flex w-full items-start gap-2.5 rounded-xl border px-4 py-3 text-sm transition-colors [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "border-brand-border bg-brand-surface text-brand-ink",
        warning: "border-amber-300 bg-amber-50 text-amber-950 [&>svg]:text-orange-700",
        success: "border-green-200 bg-green-50 text-green-900 [&>svg]:text-green-700",
        destructive: "border-red-200 bg-red-50 text-red-800 [&>svg]:text-red-700",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  }
)

export type AlertProps = ComponentProps<"div"> & VariantProps<typeof alertVariants>

export function Alert({ className, variant, ...props }: AlertProps) {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  )
}

export function AlertTitle({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-title"
      className={cn("font-semibold leading-snug tracking-tight", className)}
      {...props}
    />
  )
}

export function AlertDescription({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-description"
      className={cn("text-[13px] leading-relaxed [&_p]:leading-relaxed", className)}
      {...props}
    />
  )
}
