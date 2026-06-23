import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-xl text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/25 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent disabled:pointer-events-none disabled:opacity-40",
  {
    variants: {
      variant: {
        default: "border border-white/20 bg-gradient-to-r from-white via-zinc-200 to-zinc-400 text-black shadow-glow hover:-translate-y-0.5 hover:border-white/35 hover:brightness-110 active:translate-y-0",
        secondary: "border border-white/12 bg-white/[.055] text-zinc-200 shadow-[inset_0_1px_0_rgba(255,255,255,.055)] hover:-translate-y-0.5 hover:border-white/22 hover:bg-white/[.095] hover:text-white active:scale-[0.98]",
        ghost: "text-zinc-400 hover:bg-white/[.065] hover:text-zinc-100 active:scale-[0.98]",
        outline: "border border-white/16 text-zinc-200 hover:-translate-y-0.5 hover:border-white/28 hover:bg-white/[.07] hover:text-white",
        danger: "border border-white/12 bg-white/[.045] text-zinc-300 hover:border-white/24 hover:bg-white/[.085] hover:text-white",
        success: "border border-white/12 bg-white/[.055] text-zinc-200 hover:border-white/24 hover:bg-white/[.095] hover:text-white",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3 text-xs rounded-lg",
        lg: "h-12 px-8 text-base rounded-2xl",
        icon: "h-9 w-9 rounded-xl",
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
);

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(({ className, variant, size, asChild = false, ...props }, ref) => {
  const Comp = asChild ? Slot : "button";
  return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
});
Button.displayName = "Button";

export { Button, buttonVariants };
