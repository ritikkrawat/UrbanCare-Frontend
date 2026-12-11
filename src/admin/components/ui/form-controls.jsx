import * as React from "react";
import { cn } from "../../lib/utils";

/* Fields as in the CRM: 32px high, 8px radius, 14px text, a 3px soft orange focus ring. */
const fieldBase =
  "w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:bg-input/50 disabled:opacity-50 aria-[invalid=true]:border-destructive aria-[invalid=true]:ring-[3px] aria-[invalid=true]:ring-destructive/20 dark:bg-input/30";

export const Input = React.forwardRef(({ className, type = "text", ...props }, ref) => (
  <input ref={ref} type={type} className={cn(fieldBase, "h-8 py-1", className)} {...props} />
));
Input.displayName = "Input";

export const Textarea = React.forwardRef(({ className, ...props }, ref) => (
  <textarea ref={ref} className={cn(fieldBase, "min-h-16 py-2", className)} {...props} />
));
Textarea.displayName = "Textarea";

export const Label = React.forwardRef(({ className, ...props }, ref) => (
  // eslint-disable-next-line jsx-a11y/label-has-associated-control
  <label ref={ref} className={cn("flex select-none items-center gap-2 text-sm font-medium leading-none", className)} {...props} />
));
Label.displayName = "Label";

/** Label + control + hint/error, stacked. */
export function Field({ label, htmlFor, required, hint, error, className, children }) {
  return (
    <div className={cn("grid gap-2", className)}>
      {label && (
        <Label htmlFor={htmlFor}>
          <span>
            {label}
            {required && <span className="text-destructive"> *</span>}
          </span>
        </Label>
      )}
      {children}
      {error ? (
        <p className="text-chip text-destructive">{error}</p>
      ) : (
        hint && <p className="text-chip text-muted-foreground">{hint}</p>
      )}
    </div>
  );
}
