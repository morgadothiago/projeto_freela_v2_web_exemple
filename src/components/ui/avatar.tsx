import * as React from "react"
import { cn } from "@/lib/utils"
import { User } from "lucide-react"

export interface AvatarProps extends React.HTMLAttributes<HTMLDivElement> {
  src?: string | null
  alt?: string
  fallback?: string
  size?: "sm" | "md" | "lg" | "xl"
}

const sizeClasses = {
  sm: "w-8 h-8 text-xs",
  md: "w-10 h-10 text-sm",
  lg: "w-12 h-12 text-base",
  xl: "w-16 h-16 text-lg",
}

const Avatar = React.forwardRef<HTMLDivElement, AvatarProps>(
  ({ className, src, alt, fallback, size = "md", ...props }, ref) => {
    const [error, setError] = React.useState(false)
    
    const initials = fallback || (alt ? alt.split(" ").map(n => n[0]).join("").slice(0, 2).toUpperCase() : "?")

    return (
      <div
        ref={ref}
        className={cn(
          "relative flex shrink-0 overflow-hidden rounded-full bg-orange-100 items-center justify-center",
          sizeClasses[size],
          className
        )}
        {...props}
      >
        {src && !error ? (
          <img
            src={src}
            alt={alt || "Avatar"}
            className="aspect-square h-full w-full object-cover"
            onError={() => setError(true)}
          />
        ) : (
          <span className="font-medium text-orange-600">{initials}</span>
        )}
      </div>
    )
  }
)
Avatar.displayName = "Avatar"

// Avatar com ícone de usuário como fallback
const UserAvatar = React.forwardRef<HTMLDivElement, Omit<AvatarProps, "fallback">>(
  (props, ref) => (
    <Avatar
      ref={ref}
      {...props}
      className={cn("bg-orange-100", props.className)}
    >
      <User className="w-1/2 h-1/2 text-orange-500" />
    </Avatar>
  )
)
UserAvatar.displayName = "UserAvatar"

export { Avatar, UserAvatar }