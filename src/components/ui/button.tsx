import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-full border border-transparent bg-clip-padding text-sm font-semibold whitespace-nowrap outline-none select-none transition-all duration-200 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4 focus-visible:ring-2 focus-visible:ring-ring/45 focus-visible:ring-offset-2 focus-visible:ring-offset-background aria-invalid:border-destructive aria-invalid:ring-2 aria-invalid:ring-destructive/25 dark:aria-invalid:border-destructive/60 dark:aria-invalid:ring-destructive/35",
  {
    variants: {
      variant: {
        default:
          "bg-primary/80 text-primary-foreground shadow-[0_0_36px_-10px_color-mix(in_oklab,var(--primary)_28%,transparent),0_0_28px_-16px_color-mix(in_oklab,var(--ds-accent-soft)_14%,transparent)] backdrop-blur-md [a]:hover:bg-primary/86 hover:shadow-[0_0_48px_-8px_color-mix(in_oklab,var(--primary)_34%,transparent),0_0_36px_-14px_color-mix(in_oklab,var(--ds-accent-soft)_18%,transparent)]",
        outline:
          "border-border/45 bg-background/35 text-foreground backdrop-blur-md hover:bg-muted/55 hover:border-border/70 aria-expanded:bg-muted/50 aria-expanded:text-foreground dark:border-white/10 dark:bg-white/[0.04] dark:hover:bg-white/[0.08]",
        secondary:
          "bg-secondary/90 text-secondary-foreground shadow-sm backdrop-blur-sm hover:bg-secondary aria-expanded:bg-secondary",
        ghost:
          "hover:bg-muted/55 hover:text-foreground aria-expanded:bg-muted/55 aria-expanded:text-foreground dark:hover:bg-white/[0.06]",
        destructive:
          "bg-destructive/12 text-destructive backdrop-blur-sm hover:bg-destructive/20 focus-visible:ring-destructive/30 dark:bg-destructive/18 dark:hover:bg-destructive/28",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3.5 has-data-[icon=inline-start]:pl-3.5",
        xs: "h-7 gap-1 rounded-full px-3 text-xs in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 rounded-full px-3.5 text-[0.8125rem] in-data-[slot=button-group]:rounded-full has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3 [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 gap-2 px-6 text-[0.9375rem] has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "size-9 rounded-2xl",
        "icon-xs":
          "size-7 rounded-2xl in-data-[slot=button-group]:rounded-2xl [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 rounded-2xl in-data-[slot=button-group]:rounded-2xl",
        "icon-lg": "size-10 rounded-2xl",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
