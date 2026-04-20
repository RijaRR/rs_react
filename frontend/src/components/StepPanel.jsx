import { FieldRenderer } from "./fields/FieldRenderer";

export function StepPanel({
  definition,
  step,
  nextStep,
  fields,
  values,
  touchedFields,
  errors,
  isStepValid,
  hasMinorHeir,
  onFieldChange,
  onFieldBlur,
  onContinue,
  footerContent,
  isContinueDisabled
}) {
  const stepValues = values[step.id] || {};
  const stepTouched = touchedFields[step.id] || {};

  return (
    <section className="form-panel">
      <header className="panel-header">
        <p className="panel-kicker">{step.badge}</p>
        <h2>{step.title}</h2>
        <p>{step.description}</p>
      </header>

      <div className="field-grid">
        {fields.length > 0 ? (
          fields.map((field) => (
            <FieldRenderer
              key={field.id}
              field={field}
              definition={definition}
              values={values}
              touchedFields={touchedFields}
              value={stepValues[field.id] || ""}
              error={errors[field.id]}
              errors={errors}
              showError={Boolean(stepTouched[field.id])}
              onChange={(nextValue) => onFieldChange(field.id, nextValue)}
              onFieldChange={onFieldChange}
              onBlur={() => onFieldBlur(field.id)}
              onFieldBlur={onFieldBlur}
            />
          ))
        ) : (
          <div className="empty-step-card">
            <strong>Aucun champ déclaré pour cette étape</strong>
            <p>
              La structure JSON est prête à accueillir les prochains champs sans
              changer le moteur de rendu.
            </p>
          </div>
        )}
      </div>

      {hasMinorHeir ? (
        <aside className="warning-card" role="alert">
          <strong>Attention: au moins un héritier est mineur.</strong>
          <p>
            Un héritier mineur implique généralement des vérifications et pièces
            complémentaires lors du traitement du dossier de succession.
          </p>
        </aside>
      ) : null}

      <footer className="panel-footer">
        <div>
          <span className="footer-label">Persistance locale</span>
          <strong>Les données sont restaurées automatiquement au rechargement.</strong>
        </div>
        <button
          className="primary-action"
          type="button"
          disabled={!isStepValid || isContinueDisabled}
          onClick={onContinue}
        >
          {step.submitLabel ||
            (nextStep
              ? `Continuer vers l'étape ${nextStep.badge.split(" ")[1]}`
              : "Fin du formulaire")}
        </button>
      </footer>

      {footerContent}
    </section>
  );
}
