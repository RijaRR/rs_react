import { describe, it, expect } from 'vitest';
import { validateField, evaluateCondition, validateStep } from './formEngine.js';

describe('Wizard Validation', () => {
    describe('evaluateCondition', () => {
        it('should return true for matching equals condition', () => {
            const values = { field1: 'value1' };
            const condition = { field: 'field1', operator: 'equals', value: 'value1' };
            expect(evaluateCondition(condition, values)).toBe(true);
        });

        it('should return false for non-matching equals condition', () => {
            const values = { field1: 'value2' };
            const condition = { field: 'field1', operator: 'equals', value: 'value1' };
            expect(evaluateCondition(condition, values)).toBe(false);
        });

        it('should return true if field is filled', () => {
            const values = { field1: 'something' };
            const condition = { field: 'field1', operator: 'filled' };
            expect(evaluateCondition(condition, values)).toBe(true);
        });
    });

    describe('validateField', () => {
        it('should return error message for empty required field', () => {
            const field = { id: 'name', validation: { required: true } };
            const values = { name: '' };
            expect(validateField(field, values)).toBe('Ce champ est obligatoire.');
        });

        it('should return error message for invalid email', () => {
            const field = { id: 'email', validation: { email: true } };
            const values = { email: 'invalid' };
            expect(validateField(field, values)).toBe('Merci de saisir une adresse email valide.');
        });

        it('should return empty string for valid field', () => {
            const field = { id: 'email', validation: { email: true, required: true } };
            const values = { email: 'test@example.com' };
            expect(validateField(field, values)).toBe('');
        });
    });

    describe('validateStep', () => {
        it('should mark step as invalid if fields have errors', () => {
            const step = {
                id: 'step1',
                fields: [{ id: 'name', validation: { required: true } }]
            };
            const values = { step1: { name: '' } };
            const result = validateStep(step, values);
            expect(result.isValid).toBe(false);
            expect(result.errors.name).toBeDefined();
        });

        it('should mark step as valid if all fields are valid', () => {
            const step = {
                id: 'step1',
                fields: [{ id: 'name', validation: { required: true } }]
            };
            const values = { step1: { name: 'John' } };
            const result = validateStep(step, values);
            expect(result.isValid).toBe(true);
            expect(Object.keys(result.errors).length).toBe(0);
        });
    });
});
