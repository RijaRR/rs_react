export function StepSummary({
  currentStep,
  currentStepIndex,
  totalSteps,
  validation
}) {
  const errorCount = Object.keys(validation.errors).length;
  const isDraftStep = validation.visibleFieldCount === 0;

  return (
    <div className="summary-card">
      <span className="summary-label">Étape active</span>
      <strong>
        {currentStepIndex + 1} / {totalSteps} · {currentStep.title}
      </strong>
      <p>{currentStep.description}</p>
      <div className="summary-status">
        <span>
          {isDraftStep
            ? "Étape en préparation"
            : validation.isValid
              ? "Prête pour la suite"
              : "À compléter"}
        </span>
        <strong>
          {isDraftStep
            ? "Cette étape n'a pas encore de champs déclarés dans le moteur."
            : validation.isValid
            ? "Tous les champs visibles sont valides."
            : `${errorCount} champ${
                errorCount > 1 ? "s" : ""
              } demande${errorCount > 1 ? "nt" : ""} une correction.`}
        </strong>
      </div>
    </div>
  );
}
