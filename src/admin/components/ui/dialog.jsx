import * as React from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import * as AlertDialogPrimitive from "@radix-ui/react-alert-dialog";
import { X } from "lucide-react";
import { cn } from "../../lib/utils";
import { buttonVariants } from "./button";

// Behind a dialog or side panel: a light ink scrim (never black) with a touch of blur, as in the CRM.
const overlayClass =
  "fixed inset-0 z-50 bg-[var(--scrim)] backdrop-blur-[2px] duration-100 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0";

const centeredClass =
  "glass-float fixed left-[50%] top-[50%] z-50 grid w-[calc(100%-2rem)] max-w-lg translate-x-[-50%] translate-y-[-50%] gap-4 rounded-xl p-4 text-body text-popover-foreground outline-none duration-100 data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[state=closed]:slide-out-to-left-1/2 data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-left-1/2 data-[state=open]:slide-in-from-top-[48%]";

const closeButtonClass =
  "absolute right-2 top-2 flex size-7 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none [&_svg]:size-4";

// ── Dialog ───────────────────────────────────────────────────────────────────
export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

export const DialogContent = React.forwardRef(({ className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className={overlayClass} />
    <DialogPrimitive.Content ref={ref} className={cn(centeredClass, className)} {...props}>
      {children}
      <DialogPrimitive.Close className={closeButtonClass}>
        <X />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
DialogContent.displayName = "DialogContent";

export const DialogHeader = ({ className, ...props }) => (
  <div className={cn("flex flex-col gap-2 pr-6 text-left", className)} {...props} />
);
export const DialogFooter = ({ className, ...props }) => (
  <div className={cn("-mx-4 -mb-4 flex flex-col-reverse gap-2 rounded-b-xl border-t border-glass-rule bg-muted/50 p-4 sm:flex-row sm:justify-end", className)} {...props} />
);
export const DialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Title ref={ref} className={cn("text-base font-semibold leading-none", className)} {...props} />
));
DialogTitle.displayName = "DialogTitle";
export const DialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <DialogPrimitive.Description ref={ref} className={cn("text-body text-muted-foreground", className)} {...props} />
));
DialogDescription.displayName = "DialogDescription";

// ── Sheet (side panel) ───────────────────────────────────────────────────────
export const Sheet = DialogPrimitive.Root;
export const SheetClose = DialogPrimitive.Close;

const sheetSides = {
  right:
    "inset-y-0 right-0 h-full w-full data-[state=closed]:slide-out-to-right-10 data-[state=open]:slide-in-from-right-10 sm:max-w-md",
  left:
    "inset-y-0 left-0 h-full w-3/4 data-[state=closed]:slide-out-to-left-10 data-[state=open]:slide-in-from-left-10 sm:max-w-xs",
};

export const SheetContent = React.forwardRef(({ side = "right", className, children, ...props }, ref) => (
  <DialogPrimitive.Portal>
    <DialogPrimitive.Overlay className={overlayClass} />
    <DialogPrimitive.Content
      ref={ref}
      className={cn(
        "glass-float fixed z-50 flex flex-col text-body text-popover-foreground outline-none duration-200 ease-out data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
        sheetSides[side],
        className
      )}
      {...props}
    >
      {children}
      <DialogPrimitive.Close className={closeButtonClass}>
        <X />
        <span className="sr-only">Close</span>
      </DialogPrimitive.Close>
    </DialogPrimitive.Content>
  </DialogPrimitive.Portal>
));
SheetContent.displayName = "SheetContent";

export const SheetHeader = ({ className, ...props }) => (
  <div className={cn("flex flex-col gap-1.5 border-b border-glass-rule px-5 py-4 pr-12", className)} {...props} />
);
export const SheetBody = ({ className, ...props }) => (
  <div className={cn("flex-1 overflow-y-auto px-5 py-4", className)} {...props} />
);
export const SheetFooter = ({ className, ...props }) => (
  <div className={cn("flex flex-col-reverse gap-2 border-t border-glass-rule bg-muted/50 px-5 py-3 sm:flex-row sm:justify-end", className)} {...props} />
);
export const SheetTitle = DialogTitle;
export const SheetDescription = DialogDescription;

// ── Alert dialog (confirmations) ─────────────────────────────────────────────
export const AlertDialog = AlertDialogPrimitive.Root;

export const AlertDialogContent = React.forwardRef(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Portal>
    <AlertDialogPrimitive.Overlay className={overlayClass} />
    <AlertDialogPrimitive.Content ref={ref} className={cn(centeredClass, "max-w-sm", className)} {...props} />
  </AlertDialogPrimitive.Portal>
));
AlertDialogContent.displayName = "AlertDialogContent";

export const AlertDialogTitle = React.forwardRef(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Title ref={ref} className={cn("text-base font-semibold leading-none", className)} {...props} />
));
AlertDialogTitle.displayName = "AlertDialogTitle";

export const AlertDialogDescription = React.forwardRef(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Description ref={ref} className={cn("text-body text-muted-foreground", className)} {...props} />
));
AlertDialogDescription.displayName = "AlertDialogDescription";

export const AlertDialogCancel = React.forwardRef(({ className, ...props }, ref) => (
  <AlertDialogPrimitive.Cancel ref={ref} className={cn(buttonVariants({ variant: "outline" }), className)} {...props} />
));
AlertDialogCancel.displayName = "AlertDialogCancel";
