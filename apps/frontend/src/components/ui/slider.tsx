"use client";

import * as SliderPrimitive from "@radix-ui/react-slider";
import type * as React from "react";

import { cn } from "@/lib/utils";

interface SliderProps
  extends React.ComponentProps<typeof SliderPrimitive.Root> {
  thumbProps?: React.ComponentProps<typeof SliderPrimitive.Thumb>;
}

function Slider({ className, thumbProps, ...props }: SliderProps) {
  return (
    <SliderPrimitive.Root
      className={cn(
        "relative flex w-full touch-none items-center select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50",
        className,
      )}
      data-slot="slider"
      {...props}
    >
      <SliderPrimitive.Track
        className="relative h-1.5 w-full grow overflow-hidden rounded-full bg-fill-hover"
        data-slot="slider-track"
      >
        <SliderPrimitive.Range
          className="absolute h-full bg-brand"
          data-slot="slider-range"
        />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb
        className="block size-5 cursor-grab rounded-full border border-line bg-white shadow-sm transition-[box-shadow] focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:outline-none active:cursor-grabbing data-[disabled]:cursor-not-allowed"
        data-slot="slider-thumb"
        {...thumbProps}
      />
    </SliderPrimitive.Root>
  );
}

export { Slider };
