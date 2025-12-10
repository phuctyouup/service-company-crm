// apps/web/src/portal/components/StepCard.tsx
import { Task } from "../types";

interface StepCardProps {
  step: Task;
  onClick: () => void;
}

const StepCard = ({ step, onClick }: StepCardProps) => {
  const getStatusStyles = (status: string) => {
    switch (status) {
      case "completed":
        return {
          bg: "bg-green-50 border-green-200 hover:bg-green-100",
          badge: "bg-green-100 text-green-800",
          icon: "✓",
          iconBg: "bg-green-500"
        };
      case "in-progress":
        return {
          bg: "bg-blue-50 border-blue-200 hover:bg-blue-100",
          badge: "bg-blue-100 text-blue-800",
          icon: "⟳",
          iconBg: "bg-blue-500"
        };
      default:
        return {
          bg: "bg-gray-50 border-gray-200 hover:bg-gray-100",
          badge: "bg-gray-100 text-gray-600",
          icon: "○",
          iconBg: "bg-gray-400"
        };
    }
  };

  const styles = getStatusStyles(step.status);

  return (
    <div
      onClick={onClick}
      className={`border-2 rounded-xl p-4 transition-all cursor-pointer ${styles.bg}`}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3 flex-1">
          <div className={`w-10 h-10 rounded-full ${styles.iconBg} text-white flex items-center justify-center text-xl font-bold`}>
            {styles.icon}
          </div>
          <div className="flex-1">
            <h4 className="font-semibold text-gray-900">{step.title}</h4>
            <p className="text-sm text-gray-600 mt-0.5">{step.description}</p>
          </div>
        </div>
        <div className={`px-3 py-1 rounded-full text-xs font-medium ${styles.badge}`}>
          {step.status.replace('-', ' ').toUpperCase()}
        </div>
      </div>
    </div>
  );
};

export default StepCard;
