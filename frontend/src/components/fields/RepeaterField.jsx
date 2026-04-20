import { BasicField } from "./BasicField";
import { getValueAtPath } from "../../services/pathUtils";
import {
  evaluateCondition,
  getRepeaterItemCount,
  getVisibleFieldsForContext
} from "../../services/formEngine";

function getItemAlerts(field, itemValues) {
  return (field.itemAlerts || []).filter((alert) =>
    evaluateCondition(alert.afficherSi || alert.condition, itemValues)
  );
}

export function RepeaterField({
  field,
  values,
  touchedFields,
  errors,
  onFieldChange,
  onFieldBlur
}) {
  const stepValues = values[field.stepId] || {};
  const stepTouched = touchedFields[field.stepId] || {};
  const itemCount = getRepeaterItemCount(field, stepValues);
  const items = stepValues[field.id] || [];

  return (
    <section className="repeater-field">
      <div className="repeater-header">
        <span className="field-label">{field.label}</span>
        {field.helpText ? <p className="field-help">{field.helpText}</p> : null}
      </div>

      {itemCount > 0 ? (
        <div className="repeater-list">
          {Array.from({ length: itemCount }, (_, index) => {
            const itemValues = items[index] || {};
            const visibleNestedFields = getVisibleFieldsForContext(
              field.fields || [],
              itemValues
            );
            const itemAlerts = getItemAlerts(field, itemValues);
            const primaryAlert = itemAlerts[0] || null;
            const tone = primaryAlert?.tone || "default";

            return (
              <article
                className={`repeater-item-card${
                  tone !== "default" ? ` repeater-item-card-${tone}` : ""
                }`}
                key={`${field.id}-${index}`}
              >
                <div className="repeater-item-header">
                  <span className="repeater-item-index">
                    {field.itemLabel} {index + 1}
                  </span>
                  {primaryAlert ? (
                    <span
                      className={`repeater-item-badge repeater-item-badge-${tone}`}
                    >
                      {primaryAlert.label}
                    </span>
                  ) : null}
                </div>

                <div className="repeater-item-grid">
                  {visibleNestedFields.map((nestedField) => {
                    const fieldPath = `${field.id}.${index}.${nestedField.id}`;

                    return (
                      <BasicField
                        key={fieldPath}
                        field={{
                          ...nestedField,
                          id: fieldPath,
                          stepId: field.stepId
                        }}
                        value={itemValues[nestedField.id] || ""}
                        error={errors[fieldPath]}
                        showError={Boolean(getValueAtPath(stepTouched, fieldPath))}
                        onChange={(nextValue) => onFieldChange(fieldPath, nextValue)}
                        onBlur={() => onFieldBlur(fieldPath)}
                      />
                    );
                  })}
                </div>

                {itemAlerts.map((alert) => (
                  <p
                    className={`repeater-item-message repeater-item-message-${
                      alert.tone || "default"
                    }`}
                    key={alert.id || alert.label}
                  >
                    {alert.message}
                  </p>
                ))}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="empty-step-card">
          <strong>
            Commencez par indiquer le nombre de {field.itemLabel.toLowerCase()}s
          </strong>
          <p>
            Les fiches détaillées apparaîtront automatiquement dès qu&apos;un nombre
            valide sera saisi.
          </p>
        </div>
      )}
    </section>
  );
}
