import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold",
  {
    variants: {
      variant: {
        teal: "bg-teal-50 text-teal-800 ring-1 ring-inset ring-teal-600/20",
        amber: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-600/20",
        emerald: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-600/20",
        indigo: "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-600/20",
        stone: "bg-stone-100 text-stone-700 ring-1 ring-inset ring-stone-500/15",
      },
    },
    defaultVariants: {
      variant: "stone",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
