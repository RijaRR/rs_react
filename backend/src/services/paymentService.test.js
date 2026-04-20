import { describe, it, expect, vi, beforeEach } from 'vitest';
import { handleStripeWebhook } from './paymentService.js';
import { prisma } from '../lib/prisma.js';
import Stripe from 'stripe';

vi.mock('stripe');
vi.mock('../lib/prisma.js', () => ({
    prisma: {
        stripeWebhookEvent: {
            findUnique: vi.fn(),
            create: vi.fn(),
        },
        succession: {
            update: vi.fn(),
        },
        $transaction: vi.fn((callback) => callback({
            stripeWebhookEvent: { create: vi.fn() },
            succession: { update: vi.fn() },
        })),
    },
}));

describe('Webhook Service', () => {
    let mockStripe;

    beforeEach(() => {
        vi.clearAllMocks();
        mockStripe = {
            webhooks: {
                constructEvent: vi.fn(),
            },
        };
        Stripe.mockImplementation(() => mockStripe);
        process.env.STRIPE_WEBHOOK_SECRET = 'whsec_test';
        process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    });

    it('should throw error if signature is missing', async () => {
        await expect(handleStripeWebhook({}, null)).rejects.toThrow('Signature Stripe manquante.');
    });

    it('should process payment_intent.succeeded and mark succession as paid', async () => {
        const event = {
            id: 'evt_123',
            type: 'payment_intent.succeeded',
            data: {
                object: {
                    id: 'pi_123',
                    metadata: { successionId: 'succ_456' }
                }
            }
        };

        mockStripe.webhooks.constructEvent.mockReturnValue(event);
        prisma.stripeWebhookEvent.findUnique.mockResolvedValue(null);

        const result = await handleStripeWebhook('raw_body', 'valid_sig');

        expect(result.processed).toBe(true);
        expect(prisma.$transaction).toHaveBeenCalled();
    });

    it('should skip processing if event already exists', async () => {
        const event = { id: 'evt_already_seen' };
        mockStripe.webhooks.constructEvent.mockReturnValue(event);
        prisma.stripeWebhookEvent.findUnique.mockResolvedValue({ id: 'evt_already_seen' });

        const result = await handleStripeWebhook('raw_body', 'valid_sig');

        expect(result.alreadyProcessed).toBe(true);
        expect(result.processed).toBe(false);
    });
});
