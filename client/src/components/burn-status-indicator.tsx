import { CheckCircle, XCircle, AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils";

type BurnStatus = "allowed" | "restricted" | "conditional";

interface BurnStatusIndicatorProps {
  status: BurnStatus;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
}

const statusConfig = {
  allowed: {
    icon: CheckCircle,
    label: "CAN BURN",
    bgClass: "bg-green-500/10 dark:bg-green-500/20",
    textClass: "text-green-700 dark:text-green-400",
    borderClass: "border-green-500/30",
  },
  restricted: {
    icon: XCircle,
    label: "CANNOT BURN",
    bgClass: "bg-red-500/10 dark:bg-red-500/20",
    textClass: "text-red-700 dark:text-red-400",
    borderClass: "border-red-500/30",
  },
  conditional: {
    icon: AlertTriangle,
    label: "CONDITIONAL",
    bgClass: "bg-yellow-500/10 dark:bg-yellow-500/20",
    textClass: "text-yellow-700 dark:text-yellow-400",
    borderClass: "border-yellow-500/30",
  },
};

const sizeClasses = {
  sm: {
    container: "px-3 py-1.5 gap-1.5",
    icon: "h-4 w-4",
    text: "text-sm font-medium",
  },
  md: {
    container: "px-4 py-2.5 gap-2",
    icon: "h-5 w-5",
    text: "text-base font-semibold",
  },
  lg: {
    container: "px-6 py-3 gap-3",
    icon: "h-7 w-7",
    text: "text-xl font-bold",
  },
};

export function BurnStatusIndicator({ 
  status, 
  size = "md",
  showLabel = true 
}: BurnStatusIndicatorProps) {
  const config = statusConfig[status];
  const sizes = sizeClasses[size];
  const Icon = config.icon;

  return (
    <div
      className={cn(
        "inline-flex items-center rounded-lg border",
        config.bgClass,
        config.borderClass,
        sizes.container
      )}
      data-testid={`burn-status-${status}`}
    >
      <Icon className={cn(config.textClass, sizes.icon)} />
      {showLabel && (
        <span className={cn(config.textClass, sizes.text)}>
          {config.label}
        </span>
      )}
    </div>
  );
}

export function BurnStatusCard({ 
  status,
  reasons,
}: { 
  status: BurnStatus;
  reasons?: string[];
}) {
  const config = statusConfig[status];

  return (
    <div 
      className={cn(
        "rounded-lg border p-6",
        config.bgClass,
        config.borderClass
      )}
      data-testid="burn-status-card"
    >
      <div className="flex items-center justify-center mb-4">
        <BurnStatusIndicator status={status} size="lg" />
      </div>
      
      {reasons && reasons.length > 0 && (
        <div className="mt-4 space-y-2">
          <p className="text-sm font-medium text-center text-muted-foreground">
            {status === "restricted" ? "Restrictions due to:" : "Conditions:"}
          </p>
          <ul className="text-sm space-y-1">
            {reasons.map((reason, index) => (
              <li key={index} className="flex items-start gap-2">
                <span className={cn("mt-1.5 h-1.5 w-1.5 rounded-full flex-shrink-0", 
                  status === "restricted" ? "bg-red-500" : 
                  status === "conditional" ? "bg-yellow-500" : "bg-green-500"
                )} />
                <span className="text-muted-foreground">{reason}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
