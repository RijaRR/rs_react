import { create } from "zustand";
import { persist } from "zustand/middleware";
import { getFormDefinition } from "../services/formDefinition";
import { setValueAtPath } from "../services/pathUtils";

const formDefinition = getFormDefinition();

function createInitialValues(definition) {
  return definition.steps.reduce((accumulator, step) => {
    accumulator[step.id] = {};
    return accumulator;
  }, {});
}

function sanitizeStepId(definition, stepId) {
  const hasMatch = definition.steps.some((step) => step.id === stepId);
  return hasMatch ? stepId : definition.steps[0].id;
}

export const useWizardStore = create(
  persist(
    (set) => ({
      currentStepId: formDefinition.steps[0].id,
      values: createInitialValues(formDefinition),
      touchedFields: {},
      setCurrentStepId: (definition, stepId) =>
        set({
          currentStepId: sanitizeStepId(definition, stepId)
        }),
      setFieldValue: (stepId, fieldId, value) =>
        set((state) => ({
          values: {
            ...state.values,
            [stepId]: setValueAtPath(state.values[stepId] || {}, fieldId, value)
          }
        })),
      markFieldTouched: (stepId, fieldId) =>
        set((state) => ({
          touchedFields: {
            ...state.touchedFields,
            [stepId]: setValueAtPath(
              state.touchedFields[stepId] || {},
              fieldId,
              true
            )
          }
        }))
    }),
    {
      name: formDefinition.storageKey,
      partialize: (state) => ({
        currentStepId: state.currentStepId,
        values: state.values
      }),
      merge: (persistedState, currentState) => {
        const state = persistedState || {};

        return {
          ...currentState,
          ...state,
          currentStepId: sanitizeStepId(
            formDefinition,
            state.currentStepId || currentState.currentStepId
          ),
          values: {
            ...currentState.values,
            ...(state.values || {})
          }
        };
      }
    }
  )
);
