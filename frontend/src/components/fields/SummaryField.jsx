import { getValueAtPath } from "../../services/pathUtils";
import { getVisibleFieldsForContext } from "../../services/formEngine";

function getStepsToSummarize(definition, currentField) {
  const sourceStepIds = currentField.sourceStepIds;

  if (Array.isArray(sourceStepIds) && sourceStepIds.length > 0) {
    return definition.steps.filter((step) => sourceStepIds.includes(step.id));
  }

  return definition.steps.filter((step) => step.id !== currentField.stepId);
}

function formatPrimitiveValue(field, value) {
  if (value == null || value === "") {
    return "Non renseigné";
  }

  if (field.type === "checkbox") {
    return value ? "Oui" : "Non";
  }

  if (field.type === "select") {
    const selectedOption = (field.options || []).find(
      (option) => option.value === value
    );

    return selectedOption?.label || String(value);
  }

  if (field.type === "date") {
    const [year, month, day] = String(value).split("-");

    if (year && month && day) {
      return `${day}/${month}/${year}`;
    }
  }

  return String(value);
}

function renderRepeaterValue(field, value) {
  const items = Array.isArray(value) ? value : [];

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="summary-repeater-list">
      {items.map((item, index) => {
        const visibleFields = getVisibleFieldsForContext(field.fields || [], item || {});

        return (
          <article className="summary-repeater-card" key={`${field.id}-${index}`}>
            <div className="summary-repeater-title">
              {field.itemLabel || field.label} {index + 1}
            </div>
            <dl className="summary-list">
              {visibleFields.map((nestedField) => (
                <div className="summary-item" key={`${field.id}-${index}-${nestedField.id}`}>
                  <dt>{nestedField.label}</dt>
                  <dd>{formatPrimitiveValue(nestedField, item?.[nestedField.id])}</dd>
                </div>
              ))}
            </dl>
          </article>
        );
      })}
    </div>
  );
}

function renderFieldValue(field, stepValues) {
  const value = getValueAtPath(stepValues, field.id);

  if (field.type === "repeater") {
    return renderRepeaterValue(field, value);
  }

  return <span>{formatPrimitiveValue(field, value)}</span>;
}

export function SummaryField({ field, definition, values }) {
  const steps = getStepsToSummarize(definition, field);

  return (
    <section className="summary-field">
      <div className="summary-field-header">
        <span className="field-label">{field.label}</span>
        {field.helpText ? <p className="field-help">{field.helpText}</p> : null}
      </div>

      <div className="summary-sections">
        {steps.map((step) => {
          const stepValues = values[step.id] || {};
          const visibleFields = getVisibleFieldsForContext(step.fields || [], stepValues).filter(
            (stepField) => stepField.type !== "summary"
          );

          return (
            <section className="summary-section-card" key={step.id}>
              <div className="summary-section-header">
                <span className="summary-section-badge">{step.badge}</span>
                <h3>{step.title}</h3>
              </div>

              <dl className="summary-list">
                {visibleFields.map((stepField) => (
                  <div className="summary-item" key={`${step.id}-${stepField.id}`}>
                    <dt>{stepField.label}</dt>
                    <dd>{renderFieldValue(stepField, stepValues)}</dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>
    </section>
  );
}
