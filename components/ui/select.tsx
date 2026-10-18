import * as React from "react";

import { cn } from "@/lib/utils";

/** A native <select>: accessible by default and a good picker on phones. Styled like Input, with its own chevron so the arrow has room from the border. */
const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<"select">>(
  ({ className, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        "select-chevron flex h-12 w-full rounded-full border border-input bg-surface px-5 pr-11 py-1 text-base transition-colors focus-visible:outline-none focus-visible:border-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  ),
);
Select.displayName = "Select";

export { Select };
