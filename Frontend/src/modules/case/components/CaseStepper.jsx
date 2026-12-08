import React from "react";
import { useNavigate } from "react-router-dom";
import { Check } from "lucide-react";
import { CASE_STEPS } from "../utils/caseSteps";
import { cn } from "../../../ui";

// Langkah cuma bisa diklik kalau semua langkah sebelumnya lengkap (activeLimit dari useCaseSteps)
const CaseStepper = ({ caseId, completion, activeLimit, currentPath }) => {
  const navigate = useNavigate();

  return (
    <div className="mx-auto flex max-w-xl items-start px-2">
      {CASE_STEPS.map((step, index) => {
        const isDone = completion[index];
        const isCurrent = step.path === currentPath;
        const isReachable = index <= activeLimit;

        return (
          <React.Fragment key={step.key}>
            <button
              type="button"
              disabled={!isReachable}
              onClick={() => isReachable && navigate(`/cases/${caseId}/${step.path}`)}
              title={isReachable ? step.label : "Lengkapi langkah sebelumnya dulu"}
              className={cn("flex shrink-0 flex-col items-center gap-1.5", isReachable ? "cursor-pointer" : "cursor-not-allowed")}
            >
              <span
                className={cn(
                  "flex h-9 w-9 items-center justify-center rounded-full border-2 text-sm font-semibold transition-colors",
                  isDone
                    ? "border-ok bg-ok text-white"
                    : isCurrent
                    ? "border-accent bg-accent-soft text-accent-ink"
                    : isReachable
                    ? "border-line-strong text-muted"
                    : "border-line text-faint"
                )}
              >
                {isDone ? <Check size={16} strokeWidth={3} /> : index + 1}
              </span>
              <span className={cn("whitespace-nowrap text-xs font-medium", isCurrent ? "text-accent-ink" : isReachable ? "text-muted" : "text-faint")}>{step.label}</span>
            </button>

            {index < CASE_STEPS.length - 1 && <div className={cn("mx-2 mt-[18px] h-0.5 flex-1 rounded-full", completion[index] ? "bg-ok" : "bg-line")} />}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default CaseStepper;
