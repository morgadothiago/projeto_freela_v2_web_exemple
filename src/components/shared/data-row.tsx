import * as React from "react"
import { cn } from "@/lib/utils"

export interface DataRowProps {
  icon?: React.ReactNode
  label: string
  value: string
  mono?: boolean
  valueClass?: string
  className?: string
}

const DataRow = React.forwardRef<HTMLDivElement, DataRowProps>(
  ({ icon, label, value, mono = false, valueClass = "", className }, ref) => (
    <div
      ref={ref}
      className={cn(
        "flex items-start justify-between gap-4",
        className
      )}
    >
      <span className="flex items-center gap-1.5 text-sm text-gray-400 whitespace-nowrap flex-shrink-0">
        {icon}
        {label}
      </span>
      <span
        className={cn(
          "text-sm text-gray-800 text-right break-all",
          mono && "font-mono text-xs",
          valueClass
        )}
      >
        {value}
      </span>
    </div>
  )
)
DataRow.displayName = "DataRow"

export { DataRow }