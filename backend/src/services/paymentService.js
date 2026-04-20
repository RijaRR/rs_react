import Stripe from "stripe";
import { SuccessionStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma.js";

const PAYMENT_AMOUNT = 9700;
const PAYMENT_CURRENCY = "eur";

const jsonRecordSchema = z.record(z.string(), z.unknown());

const paymentCreateSchema = z.object({
  successionId: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).max(255).optional(),
  formDefinition: z.union([jsonRecordSchema, z.array(z.unknown())]),
  formData: jsonRecordSchema.default({}),
  currentStep: z.string().trim().min(1).max(100).optional().nullable()
});

const paymentStatusParamsSchema = z.object({
  id: z.string().trim().min(1)
});

function isStripeDevModeEnabled() {
  return ["1", "true", "yes", "on", "test", "development"].includes(
    String(process.env.STRIPE_DEV_MODE || "")
      .trim()
      .toLowerCase()
  );
}

function assertStripeSandboxConfiguration(secretKey) {
  if (isStripeDevModeEnabled() && !secretKey.startsWith("sk_test_")) {
    const error = new Error(
      "STRIPE_DEV_MODE exige une cle Stripe de test (`sk_test_...`)."
    );
    error.statusCode = 500;
    throw error;
  }
}

function getStripeClient() {
  const secretKey = process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    const error = new Error("STRIPE_SECRET_KEY est absente de l'environnement.");
    error.statusCode = 500;
    throw error;
  }

  assertStripeSandboxConfiguration(secretKey);

  return new Stripe(secretKey);
}

function getWebhookSecret() {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!webhookSecret) {
    const error = new Error("STRIPE_WEBHOOK_SECRET est absente de l'environnement.");
    error.statusCode = 500;
    throw error;
  }

  return webhookSecret;
}

function extractDeclarantEmail(formData) {
  return String(formData?.declarant?.email || "").trim().toLowerCase() || null;
}

function buildSuccessionTitle(payload) {
  if (payload.title) {
    return payload.title;
  }

  const firstName = String(payload.formData?.defunt?.firstName || "").trim();
  const lastName = String(payload.formData?.defunt?.lastName || "").trim();
  const fullName = [firstName, lastName].filter(Boolean).join(" ");

  return fullName ? `Succession ${fullName}` : "Succession sans titre";
}

async function upsertSuccessionDraft(payload) {
  const successionData = {
    title: buildSuccessionTitle(payload),
    formDefinition: payload.formDefinition,
    formData: payload.formData,
    currentStep: payload.currentStep ?? null,
    status: SuccessionStatus.SUBMITTED,
    submittedAt: new Date()
  };

  if (!payload.successionId) {
    return prisma.succession.create({
      data: successionData
    });
  }

  const existingSuccession = await prisma.succession.findUnique({
    where: {
      id: payload.successionId
    }
  });

  if (!existingSuccession) {
    const error = new Error("Session de succession introuvable.");
    error.statusCode = 404;
    throw error;
  }

  if (existingSuccession.paid) {
    return existingSuccession;
  }

  return prisma.succession.update({
    where: {
      id: payload.successionId
    },
    data: successionData
  });
}

async function markSuccessionAsPaid({ successionId, paymentIntentId, eventId, eventType }) {
  await prisma.$transaction(async (transaction) => {
    if (eventId && eventType) {
      await transaction.stripeWebhookEvent.create({
        data: {
          id: eventId,
          type: eventType,
          successionId,
          paymentIntentId
        }
      });
    }

    await transaction.succession.update({
      where: {
        id: successionId
      },
      data: {
        paid: true,
        paidAt: new Date(),
        paymentIntentId,
        status: SuccessionStatus.PAID
      }
    });
  });
}

async function getReusablePaymentIntent(stripe, paymentIntentId) {
  if (!paymentIntentId) {
    return null;
  }

  try {
    const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

    if (
      paymentIntent.client_secret &&
      !["canceled", "succeeded"].includes(paymentIntent.status)
    ) {
      return paymentIntent;
    }
  } catch (error) {
    console.warn("Impossible de reutiliser le PaymentIntent Stripe:", error.message);
  }

  return null;
}

function serializePaymentStatus(succession) {
  return {
    successionId: succession.id,
    title: succession.title,
    amount: PAYMENT_AMOUNT,
    currency: PAYMENT_CURRENCY,
    paid: succession.paid,
    status: succession.status,
    paidAt: succession.paidAt,
    paymentIntentId: succession.paymentIntentId
  };
}

export async function createPaymentIntentForSuccession(rawPayload) {
  const payload = paymentCreateSchema.parse(rawPayload);
  const stripe = getStripeClient();
  const succession = await upsertSuccessionDraft(payload);

  if (succession.paid) {
    return {
      ...serializePaymentStatus(succession),
      clientSecret: null
    };
  }

  const reusableIntent = await getReusablePaymentIntent(stripe, succession.paymentIntentId);
  let paymentIntent = reusableIntent;

  if (!paymentIntent) {
    const useStripeDevMode = isStripeDevModeEnabled();

    paymentIntent = await stripe.paymentIntents.create({
      amount: PAYMENT_AMOUNT,
      currency: PAYMENT_CURRENCY,
      ...(useStripeDevMode
        ? {
            payment_method_types: ["card"]
          }
        : {
            automatic_payment_methods: {
              enabled: true
            }
          }),
      receipt_email: extractDeclarantEmail(payload.formData),
      description: succession.title,
      metadata: {
        successionId: succession.id,
        title: succession.title,
        environment: useStripeDevMode ? "dev" : "standard"
      }
    });

    await prisma.succession.update({
      where: {
        id: succession.id
      },
      data: {
        paymentIntentId: paymentIntent.id
      }
    });
  }

  return {
    ...serializePaymentStatus({
      ...succession,
      paymentIntentId: paymentIntent.id
    }),
    clientSecret: paymentIntent.client_secret
  };
}

export async function confirmDevPaymentForSuccession(rawPayload) {
  if (!isStripeDevModeEnabled()) {
    const error = new Error(
      "Le paiement automatique de test est reserve au mode dev Stripe."
    );
    error.statusCode = 403;
    throw error;
  }

  const payment = await createPaymentIntentForSuccession(rawPayload);

  if (payment.paid || !payment.paymentIntentId) {
    return {
      ...payment,
      devMode: true
    };
  }

  const stripe = getStripeClient();
  const confirmedIntent = await stripe.paymentIntents.confirm(payment.paymentIntentId, {
    payment_method: "pm_card_visa"
  });

  if (confirmedIntent.status === "succeeded") {
    await markSuccessionAsPaid({
      successionId: payment.successionId,
      paymentIntentId: confirmedIntent.id,
      eventId: `dev_${confirmedIntent.id}`,
      eventType: "payment_intent.succeeded"
    });

    return {
      ...payment,
      paid: true,
      status: SuccessionStatus.PAID,
      paidAt: new Date(),
      paymentIntentId: confirmedIntent.id,
      clientSecret: confirmedIntent.client_secret,
      devMode: true
    };
  }

  return {
    ...payment,
    paymentIntentId: confirmedIntent.id,
    clientSecret: confirmedIntent.client_secret,
    devMode: true
  };
}

export async function getPublicPaymentStatus(rawParams) {
  const params = paymentStatusParamsSchema.parse(rawParams);
  const succession = await prisma.succession.findUnique({
    where: {
      id: params.id
    }
  });

  if (!succession) {
    const error = new Error("Session de succession introuvable.");
    error.statusCode = 404;
    throw error;
  }

  return serializePaymentStatus(succession);
}

export async function handleStripeWebhook(rawBody, signature) {
  if (!signature) {
    const error = new Error("Signature Stripe manquante.");
    error.statusCode = 400;
    throw error;
  }

  let event;

  try {
    const stripe = getStripeClient();
    event = stripe.webhooks.constructEvent(rawBody, signature, getWebhookSecret());
  } catch (error) {
    error.statusCode = 400;
    error.message = "Signature Stripe invalide.";
    throw error;
  }

  const existingEvent = await prisma.stripeWebhookEvent.findUnique({
    where: {
      id: event.id
    }
  });

  if (existingEvent) {
    return {
      processed: false,
      alreadyProcessed: true
    };
  }

  if (event.type !== "payment_intent.succeeded") {
    await prisma.stripeWebhookEvent.create({
      data: {
        id: event.id,
        type: event.type,
        paymentIntentId: event.data.object?.id || null
      }
    });

    return {
      processed: false,
      alreadyProcessed: false
    };
  }

  const paymentIntent = event.data.object;
  const successionId = paymentIntent.metadata?.successionId;

  if (!successionId) {
    const error = new Error("Metadata Stripe incomplete: successionId absent.");
    error.statusCode = 400;
    throw error;
  }

  await markSuccessionAsPaid({
    successionId,
    paymentIntentId: paymentIntent.id,
    eventId: event.id,
    eventType: event.type
  });

  return {
    processed: true,
    alreadyProcessed: false
  };
}
