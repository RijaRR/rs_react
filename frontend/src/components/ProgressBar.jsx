export function ProgressBar({
  steps,
  currentStepId,
  currentStepIndex,
  onStepChange
}) {
  const completion = ((currentStepIndex + 1) / steps.length) * 100;

  return (
    <div className="progress-card">
      <div className="progress-meta">
        <span>Progression</span>
        <strong>
          {currentStepIndex + 1} / {steps.length}
        </strong>
      </div>

      <div
        className="progress-track"
        aria-hidden="true"
      >
        <span
          className="progress-fill"
          style={{ width: `${completion}%` }}
        />
      </div>

      <div className="steps-list" aria-label="Étapes du formulaire">
        {steps.map((step, index) => {
          const isActive = step.id === currentStepId;
          const isDone = index < currentStepIndex;

          return (
            <button
              key={step.id}
              className={`step-pill${isActive ? " active" : ""}${
                isDone ? " done" : ""
              }`}
              type="button"
              onClick={() => onStepChange(step.id)}
            >
              <span>{String(index + 1).padStart(2, "0")}</span>
              <strong>{step.title}</strong>
            </button>
          );
        })}
      </div>
    </div>
  );
}
