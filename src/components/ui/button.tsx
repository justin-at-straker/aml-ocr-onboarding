import { cva, type VariantProps } from "class-variance-authority"
import type { ComponentProps } from "react"
import { cn } from "../../lib/utils"

const buttonVariants = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-semibold whitespace-nowrap transition-all duration-150 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "border border-brand-blue bg-brand-blue text-white hover:border-brand-blue-hover hover:bg-brand-blue-hover",
        secondary:
          "border border-brand-border bg-brand-surface text-brand-ink hover:border-[#9fb7f5] hover:bg-[#eef4ff] hover:text-[#1b3ea8]",
        outline:
          "border border-brand-border bg-white text-brand-ink hover:border-[#9fb7f5] hover:bg-[#eef4ff] hover:text-[#1b3ea8]",
        ghost:
          "border border-transparent bg-transparent text-brand-slate hover:bg-muted hover:text-brand-ink",
        destructive:
          "border border-red-200 bg-red-50 text-red-800 hover:border-red-300 hover:bg-red-100",
      },
      size: {
        default: "h-9 px-4 py-2",
        sm: "h-8 px-3 text-xs",
        xs: "h-7 px-2 text-[11px]",
        icon: "size-9 p-0",
        "icon-sm": "size-8 p-0",
        "icon-xs": "size-7 p-0",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export type ShadcnButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonVariants>

export function ShadcnButton({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ShadcnButtonProps) {
  return (
    <button
      type={type}
      data-slot="shadcn-button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
}

export { buttonVariants }
