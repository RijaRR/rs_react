import { getValueAtPath } from "./pathUtils.js";

function normalizeDate(value) {
  if (!value) {
    return null;
  }

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

function getWholeYearsBetween(fromDate, toDate) {
  let years = toDate.getFullYear() - fromDate.getFullYear();
  const monthDelta = toDate.getMonth() - fromDate.getMonth();

  if (
    monthDelta < 0 ||
    (monthDelta === 0 && toDate.getDate() < fromDate.getDate())
  ) {
    years -= 1;
  }

  return years;
}

export function isHeirMinor(birthDateValue, referenceDate = new Date()) {
  const birthDate = normalizeDate(birthDateValue);

  if (!birthDate) {
    return false;
  }

  return getWholeYearsBetween(birthDate, referenceDate) < 18;
}

function getAgeFromDate(dateValue, referenceDate = new Date()) {
  const date = normalizeDate(dateValue);

  if (!date) {
    return null;
  }

  return getWholeYearsBetween(date, referenceDate);
}

function getNumericValue(value) {
  if (value === "" || value == null) {
    return null;
  }

  const parsedValue = Number(value);

  if (Number.isNaN(parsedValue)) {
    return null;
  }

  return parsedValue;
}

export function getRepeaterItemCount(field, stepValues) {
  const rawValue = getValueAtPath(stepValues, field.sourceCountField);
  const parsedValue = Number.parseInt(rawValue, 10);

  if (Number.isNaN(parsedValue) || parsedValue < 1) {
    return 0;
  }

  return Math.min(parsedValue, 6);
}

export function evaluateCondition(condition, values) {
  if (!condition) {
    return true;
  }

  if (Array.isArray(condition.all)) {
    return condition.all.every((item) => evaluateCondition(item, values));
  }

  if (Array.isArray(condition.any)) {
    return condition.any.some((item) => evaluateCondition(item, values));
  }

  const leftValue = getValueAtPath(values, condition.field);
  const numericLeftValue = getNumericValue(leftValue);

  if (condition.operator === "equals") {
    return leftValue === condition.value;
  }

  if (condition.operator === "notEquals") {
    return leftValue !== condition.value;
  }

  if (condition.operator === "includes") {
    return Array.isArray(leftValue) && leftValue.includes(condition.value);
  }

  if (condition.operator === "filled") {
    return Boolean(String(leftValue || "").trim());
  }

  if (condition.operator === "greaterThan") {
    return numericLeftValue !== null && numericLeftValue > condition.value;
  }

  if (condition.operator === "greaterThanOrEqual") {
    return numericLeftValue !== null && numericLeftValue >= condition.value;
  }

  if (condition.operator === "lessThan") {
    return numericLeftValue !== null && numericLeftValue < condition.value;
  }

  if (condition.operator === "lessThanOrEqual") {
    return numericLeftValue !== null && numericLeftValue <= condition.value;
  }

  if (condition.operator === "ageLessThan") {
    const age = getAgeFromDate(leftValue);
    return age !== null && age < condition.value;
  }

  return true;
}

function getFieldVisibilityCondition(field) {
  return field.afficherSi || field.condition;
}

export function getCurrentStep(definition, currentStepId) {
  return (
    definition.steps.find((step) => step.id === currentStepId) || definition.steps[0]
  );
}

export function getStepIndex(definition, stepId) {
  return definition.steps.findIndex((step) => step.id === stepId);
}

export function getNextStep(definition, stepId) {
  const currentIndex = getStepIndex(definition, stepId);
  return definition.steps[currentIndex + 1] || null;
}

export function getVisibleFields(step, values) {
  const stepValues = values[step.id] || {};

  return getVisibleFieldsForContext(step.fields || [], stepValues);
}

export function getVisibleFieldsForContext(fields, values) {
  return (fields || []).filter((field) =>
    evaluateCondition(getFieldVisibilityCondition(field), values)
  );
}

export function validateField(field, stepValues) {
  const value = getValueAtPath(stepValues, field.id) || "";
  const rawValue = getValueAtPath(stepValues, field.id);
  const trimmedValue = String(value).trim();
  const rules = field.validation || {};

  if (field.type === "checkbox") {
    if (rules.required && rawValue !== true) {
      return "Ce champ est obligatoire.";
    }

    return "";
  }

  if (rules.required && !trimmedValue) {
    return "Ce champ est obligatoire.";
  }

  if (!trimmedValue) {
    return "";
  }

  if (rules.minLength && trimmedValue.length < rules.minLength) {
    return `Merci de saisir au moins ${rules.minLength} caractères.`;
  }

  if (rules.pattern) {
    const pattern = new RegExp(rules.pattern);

    if (!pattern.test(trimmedValue)) {
      return rules.patternMessage || "Merci de saisir une valeur valide.";
    }
  }

  if (rules.number) {
    const numericValue = getNumericValue(value);

    if (numericValue === null) {
      return "Merci de saisir un nombre valide.";
    }

    if (rules.integer && !Number.isInteger(numericValue)) {
      return "Merci de saisir un nombre entier.";
    }

    if (rules.min != null && numericValue < rules.min) {
      return `Merci de saisir une valeur supérieure ou égale à ${rules.min}.`;
    }

    if (rules.max != null && numericValue > rules.max) {
      return `Merci de saisir une valeur inférieure ou égale à ${rules.max}.`;
    }
  }

  if (rules.email) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(trimmedValue)) {
      return "Merci de saisir une adresse email valide.";
    }
  }

  if (rules.date) {
    const date = normalizeDate(trimmedValue);

    if (!date) {
      return "Merci de saisir une date valide.";
    }
  }

  if (rules.beforeField) {
    const currentDate = normalizeDate(trimmedValue);
    const comparisonDate = normalizeDate(getValueAtPath(stepValues, rules.beforeField));

    if (currentDate && comparisonDate && currentDate >= comparisonDate) {
      return (
        rules.beforeFieldMessage ||
        "Cette date doit être antérieure à la date de référence."
      );
    }
  }

  if (rules.afterField) {
    const currentDate = normalizeDate(trimmedValue);
    const comparisonDate = normalizeDate(getValueAtPath(stepValues, rules.afterField));

    if (currentDate && comparisonDate && currentDate <= comparisonDate) {
      return (
        rules.afterFieldMessage ||
        "Cette date doit être postérieure à la date de référence."
      );
    }
  }

  return "";
}

function validateRepeaterField(field, stepValues) {
  const errors = {};
  const items = getValueAtPath(stepValues, field.id) || [];
  const itemCount = getRepeaterItemCount(field, stepValues);

  for (let index = 0; index < itemCount; index += 1) {
    const itemValues = items[index] || {};
    const visibleNestedFields = getVisibleFieldsForContext(field.fields || [], itemValues);

    for (const nestedField of visibleNestedFields) {
      const fieldError = validateField(nestedField, itemValues);

      if (fieldError) {
        errors[`${field.id}.${index}.${nestedField.id}`] = fieldError;
      }
    }
  }

  return errors;
}

function hasMinorHeir(step, values) {
  const stepValues = values[step.id] || {};
  const repeaterField = (step.fields || []).find((field) => field.type === "repeater");

  if (!repeaterField) {
    return false;
  }

  const items = getValueAtPath(stepValues, repeaterField.id) || [];
  const itemCount = getRepeaterItemCount(repeaterField, stepValues);
  const today = new Date();

  for (let index = 0; index < itemCount; index += 1) {
    if (isHeirMinor(items[index]?.birthDate, today)) {
      return true;
    }
  }

  return false;
}

export function validateStep(step, values) {
  const stepValues = values[step.id] || {};
  const visibleFields = getVisibleFields(step, values);

  const errors = visibleFields.reduce((accumulator, field) => {
    if (field.type === "repeater") {
      return {
        ...accumulator,
        ...validateRepeaterField(field, stepValues)
      };
    }

    const fieldError = validateField(field, stepValues);

    if (fieldError) {
      accumulator[field.id] = fieldError;
    }

    return accumulator;
  }, {});

  return {
    errors,
    visibleFieldCount: visibleFields.length,
    hasMinorHeir: hasMinorHeir(step, values),
    isValid: visibleFields.length > 0 && Object.keys(errors).length === 0
  };
}
