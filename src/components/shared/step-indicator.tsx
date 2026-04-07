import * as React from "react"
import { cn } from "@/lib/utils"

export interface StepIndicatorProps {
  current: number
  total: number
  className?: string
}

const StepIndicator = React.forwardRef<HTMLDivElement, StepIndicatorProps>(
  ({ current, total, className }, ref) => {
    return (
      <div
        ref={ref}
        className={cn("flex items-center gap-2", className)}
      >
        {Array.from({ length: total }, (_, i) => i + 1).map((step) => (
          <React.Fragment key={step}>
            {/* Bolinha */}
            <div
              className={cn(
                "w-3 h-3 rounded-full transition-all",
                step === current
                  ? "bg-orange-500 scale-110"
                  : step < current
                  ? "bg-orange-500"
                  : "bg-gray-200"
              )}
            />
            {/* Linha entre os passos */}
            {step < total && (
              <div
                className={cn(
                  "flex-1 h-0.5 transition-all",
                  step < current ? "bg-orange-500" : "bg-gray-200"
                )}
                style={{ minWidth: "20px" }}
              />
            )}
          </React.Fragment>
        ))}
      </div>
    )
  }
)
StepIndicator.displayName = "StepIndicator"

export { StepIndicator }