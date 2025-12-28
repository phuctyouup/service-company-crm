// apps/web/src/portal/components/StepCard.tsx
import { Task } from "../types";
import { CheckCircle2, Clock, Circle, Calendar, FileText, ExternalLink } from "lucide-react";

interface StepCardProps {
  step: Task;
  onClick: () => void;
}

const StepCard = ({ step, onClick }: StepCardProps) => {
  const getStatusConfig = (status: string) => {
    switch (status) {
      case "completed":
        return {
          bg: "bg-gradient-to-br from-green-50 to-emerald-50",
          border: "border-green-200",
          hover: "hover:border-green-300 hover:shadow-md",
          badge: "bg-green-100 text-green-700 border border-green-200",
          icon: CheckCircle2,
          iconBg: "bg-gradient-to-br from-green-500 to-emerald-600",
          iconColor: "text-white",
          textColor: "text-gray-700",
        };
      case "in-progress":
        return {
          bg: "bg-gradient-to-br from-blue-50 to-indigo-50",
          border: "border-blue-200",
          hover: "hover:border-blue-300 hover:shadow-md",
          badge: "bg-blue-100 text-blue-700 border border-blue-200",
          icon: Clock,
          iconBg: "bg-gradient-to-br from-blue-500 to-indigo-600",
          iconColor: "text-white",
          textColor: "text-gray-700",
        };
      case "pending":
        return {
          bg: "bg-gradient-to-br from-amber-50 to-orange-50",
          border: "border-amber-200",
          hover: "hover:border-amber-300 hover:shadow-md",
          badge: "bg-amber-100 text-amber-700 border border-amber-200",
          icon: Clock,
          iconBg: "bg-gradient-to-br from-amber-500 to-orange-600",
          iconColor: "text-white",
          textColor: "text-gray-700",
        };
      default:
        return {
          bg: "bg-gradient-to-br from-gray-50 to-slate-50",
          border: "border-gray-200",
          hover: "hover:border-gray-300 hover:shadow-md",
          badge: "bg-gray-100 text-gray-600 border border-gray-200",
          icon: Circle,
          iconBg: "bg-gradient-to-br from-gray-400 to-slate-500",
          iconColor: "text-white",
          textColor: "text-gray-700",
        };
    }
  };

  const config = getStatusConfig(step.status);
  const StatusIcon = config.icon;

  const formatDate = (dateString?: string) => {
    if (!dateString) return null;
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  return (
    <div
      onClick={onClick}
      className={`relative border-2 rounded-2xl p-5 transition-all duration-300 cursor-pointer ${config.bg} ${config.border} ${config.hover} transform hover:-translate-y-1 group`}
    >
      {/* Top Section: Icon and Status Badge */}
      <div className="flex items-start justify-between mb-4">
        <div
          className={`w-12 h-12 rounded-xl ${config.iconBg} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform duration-300`}
        >
          <StatusIcon className={`w-6 h-6 ${config.iconColor}`} />
        </div>
        <span
          className={`px-3 py-1.5 rounded-full text-xs font-semibold ${config.badge} shadow-sm`}
        >
          {step.status.replace("-", " ").toUpperCase()}
        </span>
      </div>

      {/* Title and Description */}
      <div className="mb-4">
        <h4 className={`font-bold text-lg mb-2 ${config.textColor} group-hover:text-gray-900 transition-colors`}>
          {step.title}
        </h4>
        {step.description && (
          <p className="text-sm text-gray-600 leading-relaxed line-clamp-2">
            {step.description}
          </p>
        )}
      </div>

      {/* Meta Information */}
      <div className="space-y-2 pt-3 border-t border-gray-200/50">
        {/* Due Date */}
        {step.dueDate && (
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <Calendar className="w-4 h-4" />
            <span>Due: {formatDate(step.dueDate)}</span>
          </div>
        )}

        {/* Completed Date */}
        {step.status === "completed" && step.completedDate && (
          <div className="flex items-center gap-2 text-xs text-green-600">
            <CheckCircle2 className="w-4 h-4" />
            <span>Completed: {formatDate(step.completedDate)}</span>
          </div>
        )}

        {/* Document Type */}
        {step.documentType && (
          <div className="flex items-center gap-2 text-xs text-gray-600">
            <FileText className="w-4 h-4" />
            <span className="capitalize">{step.documentType.replace("-", " ")}</span>
          </div>
        )}

        {/* Action Indicator */}
        {(step.redirectUrl || step.documentType) && (
          <div className="flex items-center gap-2 text-xs text-indigo-600 font-medium pt-2">
            <ExternalLink className="w-4 h-4" />
            <span>
              {step.status === "completed" ? "View Document" : "Take Action"}
            </span>
          </div>
        )}
      </div>

      {/* Hover Effect Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-br from-white/0 to-white/50 opacity-0 group-hover:opacity-100 transition-opacity duration-300 rounded-2xl pointer-events-none" />
    </div>
  );
};

export default StepCard;
