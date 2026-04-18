import * as React from "react"
import { Input as InputPrimitive } from "@base-ui/react/input"

import { cn } from "@/lib/utils"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-xl border border-border/35 bg-background/28 px-3.5 py-2 text-sm leading-normal backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 ease-out outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground/85 focus-visible:border-primary/30 focus-visible:bg-background/42 focus-visible:ring-2 focus-visible:ring-primary/22 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive/50 aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:border-white/[0.07] dark:bg-white/[0.035] dark:focus-visible:bg-white/[0.055] dark:aria-invalid:border-destructive/40",
        className
      )}
      {...props}
    />
  )
}

export { Input }
