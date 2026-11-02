"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type SearchInputProps = Omit<React.ComponentProps<typeof Input>, "type" | "value"> & {
  value: string;
  /** Empties the search. The field keeps focus so the learner can type again. */
  onClear: () => void;
  /** Shows a magnifier at the start of the field. */
  hasIcon?: boolean;
};

/**
 * A search field with its own clear button (the browser's × is hidden in globals.css, since it is tiny
 * and missing in Firefox). The button shows only while there is text; Escape clears too.
 */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onClear, hasIcon = false, className, onKeyDown, ...props }, ref) => {
    const inputRef = React.useRef<HTMLInputElement | null>(null);
    const hasText = value !== "";

    function setRefs(node: HTMLInputElement | null) {
      inputRef.current = node;
      if (typeof ref === "function") ref(node);
      else if (ref) ref.current = node;
    }

    function clear() {
      onClear();
      inputRef.current?.focus();
    }

    return (
      <div className="relative min-w-0 flex-1">
        {hasIcon && <Search aria-hidden className="pointer-events-none absolute left-4 top-1/2 size-4 -translate-y-1/2 text-ink-2" />}
        <Input
          ref={setRefs}
          type="search"
          value={value}
          onKeyDown={(event) => {
            onKeyDown?.(event);
            // With text, Escape clears it; with none, Escape is left to whatever is around the field.
            if (event.key === "Escape" && hasText && !event.defaultPrevented) {
              event.preventDefault();
              event.stopPropagation();
              clear();
            }
          }}
          className={cn(hasIcon && "pl-11", hasText && "pr-12", className)}
          {...props}
        />
        {hasText && (
          <button
            type="button"
            aria-label="Clear search"
            onClick={clear}
            className="absolute right-0.5 top-1/2 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-ink-2 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring md:hover:bg-secondary/50 md:hover:text-ink"
          >
            <X aria-hidden className="size-4" />
          </button>
        )}
      </div>
    );
  },
);
SearchInput.displayName = "SearchInput";
