export function BasicField({
  field,
  value,
  error,
  showError,
  onChange,
  onBlur
}) {
  const fieldId = `${field.stepId}-${field.id}`;
  const hasError = showError && Boolean(error);
  const isSelectField = field.type === "select";
  const isCheckboxField = field.type === "checkbox";

  if (isCheckboxField) {
    return (
      <label
        className={`field-card checkbox-field${field.layout === "full" ? " full" : ""}${
          hasError ? " has-error" : ""
        }`}
        htmlFor={fieldId}
      >
        <span className="checkbox-input-row">
          <input
            id={fieldId}
            name={field.id}
            type="checkbox"
            checked={Boolean(value)}
            onChange={(event) => onChange(event.target.checked)}
            onBlur={onBlur}
          />
          <span className="checkbox-copy">
            <span className="field-label">
              {field.label}
              {field.validation?.required ? <em>Obligatoire</em> : null}
            </span>
            {field.helpText ? <span className="field-help">{field.helpText}</span> : null}
          </span>
        </span>
        {hasError ? <span className="field-error">{error}</span> : null}
      </label>
    );
  }

  return (
    <label
      className={`field-card${field.layout === "full" ? " full" : ""}${
        hasError ? " has-error" : ""
      }`}
      htmlFor={fieldId}
    >
      <span className="field-label">
        {field.label}
        {field.validation?.required ? <em>Obligatoire</em> : null}
      </span>

      {isSelectField ? (
        <select
          id={fieldId}
          name={field.id}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        >
          <option value="">{field.placeholder || "Sélectionner"}</option>
          {(field.options || []).map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <input
          id={fieldId}
          name={field.id}
          type={field.type}
          inputMode={field.inputMode}
          autoComplete={field.autoComplete}
          placeholder={field.placeholder}
          value={value}
          max={field.max}
          min={field.min}
          onChange={(event) => onChange(event.target.value)}
          onBlur={onBlur}
        />
      )}

      <span className="field-help">{field.helpText}</span>
      {hasError ? <span className="field-error">{error}</span> : null}
    </label>
  );
}
