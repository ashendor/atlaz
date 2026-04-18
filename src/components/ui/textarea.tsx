import * as React from "react"

import { cn } from "@/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-20 w-full rounded-xl border border-border/35 bg-background/28 px-3.5 py-3 text-sm leading-relaxed backdrop-blur-md transition-[border-color,box-shadow,background-color] duration-200 ease-out outline-none placeholder:text-muted-foreground/85 focus-visible:border-primary/30 focus-visible:bg-background/42 focus-visible:ring-2 focus-visible:ring-primary/22 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive/50 aria-invalid:ring-2 aria-invalid:ring-destructive/20 dark:border-white/[0.07] dark:bg-white/[0.035] dark:focus-visible:bg-white/[0.055]",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
