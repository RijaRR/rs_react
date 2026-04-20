import { describe, it, expect } from 'vitest';
import { buildFileName, formatDate, formatCurrency } from './successionPdfService.js';

describe('PDF Service Utilities', () => {
    describe('formatDate', () => {
        it('should format YYYY-MM-DD to DD/MM/YYYY', () => {
            expect(formatDate('1985-12-01')).toBe('01/12/1985');
        });

        it('should return default message if date is empty', () => {
            expect(formatDate(null)).toBe('Non renseignee');
        });

        it('should return input as is if format is unknown', () => {
            expect(formatDate('01/12/1985')).toBe('01/12/1985');
        });
    });

    describe('formatCurrency', () => {
        it('should format number to EUR currency string', () => {
            // Using a regex to match because of non-breaking spaces in Intl.NumberFormat
            expect(formatCurrency(1500)).toMatch(/1\s?500,00\s?€/);
        });

        it('should handle zero', () => {
            expect(formatCurrency(0)).toMatch(/0,00\s?€/);
        });

        it('should handle invalid numbers', () => {
            expect(formatCurrency('invalid')).toBe('0,00 EUR');
        });
    });

    describe('buildFileName', () => {
        it('should generate filename with last name and current date', () => {
            const formData = { defunt: { lastName: 'Dupont' } };
            const fileName = buildFileName(formData);
            
            const today = new Date();
            const year = today.getFullYear();
            const month = String(today.getMonth() + 1).padStart(2, '0');
            const day = String(today.getDate()).padStart(2, '0');
            const expectedDate = `${year}${month}${day}`;

            expect(fileName).toBe(`succession_Dupont_${expectedDate}.pdf`);
        });

        it('should sanitize accents in last name', () => {
            const formData = { defunt: { lastName: 'Möller' } };
            const fileName = buildFileName(formData);
            expect(fileName).toContain('succession_Moller_');
        });
    });
});
