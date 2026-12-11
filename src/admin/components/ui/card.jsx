import * as React from "react";
import { cn } from "../../lib/utils";

/*
 * Cards are frosted glass panes (18px radius, a white edge, a soft shadow), as in the CRM.
 * The section-card head: 16px in, a 15px bold title, an 11px note under it.
 */
export const Card = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("glass rounded-glass text-card-foreground", className)} {...props} />
));
Card.displayName = "Card";

export const CardHeader = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex flex-col gap-0.5 px-4 pb-3 pt-4", className)} {...props} />
));
CardHeader.displayName = "CardHeader";

export const CardTitle = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("text-[15px] font-bold leading-snug", className)} {...props} />
));
CardTitle.displayName = "CardTitle";

export const CardDescription = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("text-label leading-snug text-muted-foreground", className)} {...props} />
));
CardDescription.displayName = "CardDescription";

export const CardContent = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("px-4 pb-4", className)} {...props} />
));
CardContent.displayName = "CardContent";

export const CardFooter = React.forwardRef(({ className, ...props }, ref) => (
  <div ref={ref} className={cn("flex items-center px-4 pb-4", className)} {...props} />
));
CardFooter.displayName = "CardFooter";

/**
 * The CRM's card title row: an icon in a 32px soft circle, a 15px bold title with an 11px note
 * under it, and whatever belongs at the right end (a "View all" link, a control).
 */
export function CardHead({ icon: Icon, title, note, action, className, as: Heading = "h2" }) {
  return (
    <div className={cn("flex flex-wrap items-center gap-x-2.5 gap-y-2 px-4 pb-3 pt-4", className)}>
      {Icon && (
        <span aria-hidden="true" className="flex size-8 shrink-0 items-center justify-center rounded-full bg-circle text-circle-foreground">
          <Icon className="size-4" strokeWidth={2.1} />
        </span>
      )}
      <div className="min-w-0 flex-1">
        <Heading className="text-[15px] font-bold leading-snug">{title}</Heading>
        {note && <p className="text-label leading-snug text-ink-muted">{note}</p>}
      </div>
      {action}
    </div>
  );
}
