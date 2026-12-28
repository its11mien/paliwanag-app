import type { IconType } from "react-icons";
import {
  FiBookOpen,
  FiCheckCircle,
  FiChevronRight,
  FiFileText,
  FiGithub,
  FiKey,
} from "react-icons/fi";
import { Badge } from "@/shared/components/Badge/Badge";
import { cn } from "@/shared/utils/cn.utils";
import { WORKFLOW_STEPPER_STYLES } from "./workflowStepper.styles";

export type WorkflowStep = "repo" | "files" | "key" | "notes";

interface WorkflowStepMeta {
  readonly id: WorkflowStep;
  readonly label: string;
  readonly activeIcon: IconType;
}

const WORKFLOW_STEPS: readonly WorkflowStepMeta[] = [
  { id: "repo", label: "Repo", activeIcon: FiGithub },
  { id: "files", label: "Files", activeIcon: FiFileText },
  { id: "key", label: "Key", activeIcon: FiKey },
  { id: "notes", label: "Notes", activeIcon: FiBookOpen },
] as const;

export interface WorkflowStepperProps {
  currentStep: WorkflowStep;
  repoLabel: string;
  isSample?: boolean;
  onStepClick?: (step: WorkflowStep) => void;
  className?: string;
}

export function WorkflowStepper({
  currentStep,
  repoLabel,
  isSample = false,
  onStepClick,
  className,
}: WorkflowStepperProps) {
  const currentIndex = Math.max(
    0,
    WORKFLOW_STEPS.findIndex((step) => step.id === currentStep),
  );
  const activeStepMeta = WORKFLOW_STEPS[currentIndex];
  const progressPercent = Math.round(
    ((currentIndex + 1) / WORKFLOW_STEPS.length) * 100,
  );

  return (
    <div className={cn(WORKFLOW_STEPPER_STYLES.BAR, className)}>
      <div className={WORKFLOW_STEPPER_STYLES.CONTAINER}>
        {/* Mobile compact bar */}
        <div className={WORKFLOW_STEPPER_STYLES.MOBILE_ROW}>
          <span className={WORKFLOW_STEPPER_STYLES.MOBILE_TEXT}>
            Step {currentIndex + 1} of {WORKFLOW_STEPS.length} ·{" "}
            {activeStepMeta.label}
          </span>
          <div className={WORKFLOW_STEPPER_STYLES.RIGHT_GROUP}>
            <span className={WORKFLOW_STEPPER_STYLES.REPO_LABEL}>
              {repoLabel}
            </span>
            {isSample && (
              <Badge tone="accent" size="sm">
                Sample
              </Badge>
            )}
          </div>
        </div>
        <div
          aria-hidden="true"
          className={WORKFLOW_STEPPER_STYLES.MOBILE_PROGRESS_TRACK}
        >
          <div
            className={WORKFLOW_STEPPER_STYLES.MOBILE_PROGRESS_FILL}
            style={{ width: `${progressPercent}%` }}
          />
        </div>

        {/* Desktop hairline stepper */}
        <nav
          aria-label="Workflow progress"
          className={WORKFLOW_STEPPER_STYLES.NAV}
        >
          <ol className={WORKFLOW_STEPPER_STYLES.LIST}>
            {WORKFLOW_STEPS.map((step, index) => {
              const isActive = index === currentIndex;
              const isCompleted = index < currentIndex;
              const ActiveIcon = step.activeIcon;

              return (
                <li key={step.id} className={WORKFLOW_STEPPER_STYLES.ITEM}>
                  {index > 0 && (
                    <FiChevronRight
                      aria-hidden="true"
                      className={WORKFLOW_STEPPER_STYLES.SEPARATOR}
                    />
                  )}

                  {isActive ? (
                    <span
                      aria-current="step"
                      className={cn(
                        WORKFLOW_STEPPER_STYLES.STEP_BASE,
                        WORKFLOW_STEPPER_STYLES.STEP_ACTIVE,
                      )}
                    >
                      <ActiveIcon
                        aria-hidden="true"
                        className={WORKFLOW_STEPPER_STYLES.ICON_BASE}
                      />
                      <span>{step.label}</span>
                    </span>
                  ) : isCompleted && onStepClick ? (
                    <button
                      type="button"
                      onClick={() => onStepClick(step.id)}
                      className={cn(
                        WORKFLOW_STEPPER_STYLES.STEP_BASE,
                        WORKFLOW_STEPPER_STYLES.STEP_COMPLETED_BUTTON,
                      )}
                    >
                      <FiCheckCircle
                        aria-hidden="true"
                        className={cn(
                          WORKFLOW_STEPPER_STYLES.ICON_BASE,
                          WORKFLOW_STEPPER_STYLES.ICON_COMPLETED,
                        )}
                      />
                      <span>{step.label}</span>
                    </button>
                  ) : (
                    <span
                      className={cn(
                        WORKFLOW_STEPPER_STYLES.STEP_BASE,
                        isCompleted
                          ? WORKFLOW_STEPPER_STYLES.STEP_COMPLETED
                          : WORKFLOW_STEPPER_STYLES.STEP_UPCOMING,
                      )}
                    >
                      <FiCheckCircle
                        aria-hidden="true"
                        className={cn(
                          WORKFLOW_STEPPER_STYLES.ICON_BASE,
                          isCompleted
                            ? WORKFLOW_STEPPER_STYLES.ICON_COMPLETED
                            : WORKFLOW_STEPPER_STYLES.ICON_UPCOMING,
                        )}
                      />
                      <span>{step.label}</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </nav>

        <div className="hidden shrink-0 items-center gap-2.5 md:flex">
          <span className={WORKFLOW_STEPPER_STYLES.REPO_LABEL}>{repoLabel}</span>
          {isSample && (
            <Badge tone="accent" size="sm">
              Sample
            </Badge>
          )}
        </div>
      </div>
    </div>
  );
}
