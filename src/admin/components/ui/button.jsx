import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";
import { cn } from "../../lib/utils";

/*
 * Buttons, sized as in the CRM: 32px by default (h-8, 14px text, 8px radius), 28px `sm`, 24px `xs`,
 * 36px `lg`. Filled = flat burnt orange (#C4470D, white text). Hover is a neutral grey, never orange.
 * Pressing nudges the button down 1px.
 */
const buttonVariants = cva(
  "inline-flex shrink-0 select-none items-center justify-center whitespace-nowrap rounded-lg border border-transparent bg-clip-padding text-sm font-medium outline-none transition-all focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 active:translate-y-px disabled:pointer-events-none disabled:opacity-50 aria-[invalid=true]:border-destructive [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/80",
        destructive:
          "bg-destructive/10 text-destructive hover:bg-destructive/20 focus-visible:border-destructive/40 focus-visible:ring-destructive/20 dark:bg-destructive/20 dark:hover:bg-destructive/30",
        /** Solid red, for the confirm button of a delete. */
        "destructive-solid": "bg-destructive-solid text-white hover:bg-destructive-solid/90",
        outline:
          "border-border bg-background hover:bg-muted hover:text-foreground aria-expanded:bg-muted data-[state=open]:bg-muted dark:border-input dark:bg-input/30 dark:hover:bg-input/50",
        /** The quiet button that sits on glass (Refresh, More, column picker). */
        glass: "glass-field border-glass-line hover:bg-glass-strong hover:text-foreground data-[state=open]:bg-glass-strong",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-muted hover:text-foreground aria-expanded:bg-muted data-[state=open]:bg-muted dark:hover:bg-muted/50",
        link: "text-link underline-offset-4 hover:underline",
      },
      size: {
        default: "h-8 gap-1.5 px-2.5",
        xs: "h-6 gap-1 rounded-md px-2 text-xs [&_svg:not([class*='size-'])]:size-3",
        sm: "h-7 gap-1 rounded-md px-2.5 text-[0.8rem] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-9 gap-1.5 px-2.5",
        /** The page's one primary action (Add officer, Save): 36px, 10px radius, bold, a soft orange shadow. */
        cta: "h-9 gap-1.5 rounded-[10px] px-4 font-semibold shadow-[0_2px_6px_-3px_rgba(150,60,20,0.45)]",
        icon: "size-8",
        "icon-xs": "size-6 rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-7 rounded-md",
        "icon-lg": "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  }
);

const Button = React.forwardRef(({ className, variant, size, asChild = false, type, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return (
    <Comp
      ref={ref}
      type={asChild ? undefined : type || "button"}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
});
Button.displayName = "Button";

export { Button, buttonVariants };
