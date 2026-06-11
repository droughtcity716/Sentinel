import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const variantMap: Record<string, string> = {
    Active: "bg-emerald-500/15 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/25",
    Closed: "bg-slate-500/15 text-slate-700 border-slate-500/20 hover:bg-slate-500/25",
    Pending: "bg-amber-500/15 text-amber-700 border-amber-500/20 hover:bg-amber-500/25",
    Appealing: "bg-purple-500/15 text-purple-700 border-purple-500/20 hover:bg-purple-500/25",
    Expected: "bg-blue-500/15 text-blue-700 border-blue-500/20 hover:bg-blue-500/25",
    Submitted: "bg-amber-500/15 text-amber-700 border-amber-500/20 hover:bg-amber-500/25",
    Received: "bg-emerald-500/15 text-emerald-700 border-emerald-500/20 hover:bg-emerald-500/25",
    Outstanding: "bg-red-500/15 text-red-700 border-red-500/20 hover:bg-red-500/25",
    Partial: "bg-amber-500/15 text-amber-700 border-amber-500/20 hover:bg-amber-500/25",
    Disputed: "bg-red-500/15 text-red-700 border-red-500/20 hover:bg-red-500/25",
  };

  const styles = variantMap[status] || "bg-slate-100 text-slate-800 border-slate-200";

  return (
    <Badge variant="outline" className={cn("font-medium transition-colors", styles, className)}>
      {status}
    </Badge>
  );
}

export function PriorityBadge({ priority, className }: { priority: string; className?: string }) {
  const variantMap: Record<string, string> = {
    Critical: "bg-red-500 text-white border-red-600 hover:bg-red-600",
    High: "bg-amber-500 text-amber-950 border-amber-600 hover:bg-amber-600",
    Medium: "bg-yellow-400 text-yellow-950 border-yellow-500 hover:bg-yellow-500",
    Low: "bg-blue-100 text-blue-800 border-blue-200 hover:bg-blue-200",
  };

  const styles = variantMap[priority] || "bg-slate-100 text-slate-800 border-slate-200";

  return (
    <Badge className={cn("font-semibold shadow-none", styles, className)}>
      {priority}
    </Badge>
  );
}

export function RiskBadge({ level, className }: { level: string; className?: string }) {
  const variantMap: Record<string, string> = {
    High: "bg-red-500/15 text-red-700 border-red-500/20",
    Medium: "bg-amber-500/15 text-amber-700 border-amber-500/20",
    Low: "bg-emerald-500/15 text-emerald-700 border-emerald-500/20",
  };

  const styles = variantMap[level] || "bg-slate-100 text-slate-800 border-slate-200";

  return (
    <Badge variant="outline" className={cn("font-medium", styles, className)}>
      {level} Risk
    </Badge>
  );
}

export function AccumulationBar({ percent }: { percent: number }) {
  const color = percent >= 85 ? "bg-red-500" : percent >= 60 ? "bg-amber-500" : "bg-emerald-500";
  
  return (
    <div className="w-full flex items-center gap-2">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div 
          className={cn("h-full transition-all duration-500", color)} 
          style={{ width: `${Math.min(100, Math.max(0, percent))}%` }}
        />
      </div>
      <span className="text-xs font-medium text-slate-600 w-9 text-right">{percent.toFixed(0)}%</span>
    </div>
  );
}
