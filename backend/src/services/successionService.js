import { z } from "zod";
import { prisma } from "../lib/prisma.js";
import { buildSuccessionPdf } from "./successionPdfService.js";
import { generateAccompanyingLetter, generateCustomChecklist } from "./aiService.js";

const successionPayloadSchema = z.object({
  formDefinition: z.record(z.string(), z.unknown()).or(z.array(z.unknown())),
  formData: z.record(z.string(), z.unknown()).default({}),
  currentStep: z.string().trim().min(1).max(100).optional().nullable()
});

export const successionSaveSchema = z.object({
  id: z.string().trim().min(1).optional(),
  title: z.string().trim().min(1).max(255),
  formDefinition: successionPayloadSchema.shape.formDefinition,
  formData: successionPayloadSchema.shape.formData,
  currentStep: successionPayloadSchema.shape.currentStep
});

export const successionParamsSchema = z.object({
  id: z.string().trim().min(1)
});

export async function getSuccessionPdf(rawParams) {
  const params = successionParamsSchema.parse(rawParams);
  const succession = await prisma.succession.findUnique({
    where: {
      id: params.id
    },
    select: {
      id: true,
      title: true,
      formData: true,
      paid: true,
      status: true,
      paidAt: true,
      paymentIntentId: true
    }
  });

  if (!succession) {
    const error = new Error("Session de succession introuvable.");
    error.statusCode = 404;
    throw error;
  }

  if (!succession.paid) {
    const error = new Error("Acces au PDF refuse tant que le paiement n'est pas confirme.");
    error.statusCode = 402;
    throw error;
  }

  const [aiLetter, aiChecklist] = await Promise.all([
    generateAccompanyingLetter(succession.formData),
    generateCustomChecklist(succession.formData)
  ]);

  return buildSuccessionPdf({
    succession,
    aiLetter,
    aiChecklist
  });
}

export async function saveSuccession(rawPayload, clientId) {
  const payload = successionSaveSchema.parse(rawPayload);
  const client = await prisma.client.findUnique({
    where: {
      id: clientId
    }
  });

  if (!client) {
    const error = new Error("Client introuvable.");
    error.statusCode = 404;
    throw error;
  }

  const successionData = {
    clientId,
    title: payload.title,
    formDefinition: payload.formDefinition,
    formData: payload.formData,
    currentStep: payload.currentStep ?? null
  };

  if (payload.id) {
    const existingSuccession = await prisma.succession.findUnique({
      where: {
        id: payload.id
      },
      select: {
        id: true,
        clientId: true
      }
    });

    if (!existingSuccession || existingSuccession.clientId !== clientId) {
      const error = new Error("Session de succession introuvable.");
      error.statusCode = 404;
      throw error;
    }

    return prisma.succession.update({
      where: {
        id: payload.id
      },
      data: successionData
    });
  }

  return prisma.succession.create({
    data: successionData
  });
}

export async function getSuccessionById(rawParams, clientId) {
  const params = successionParamsSchema.parse(rawParams);
  const succession = await prisma.succession.findUnique({
    where: {
      id: params.id
    },
    include: {
      client: {
        select: {
          id: true,
          email: true,
          firstName: true,
          lastName: true,
          phone: true,
          createdAt: true,
          updatedAt: true
        }
      }
    }
  });

  if (!succession) {
    const error = new Error("Session de succession introuvable.");
    error.statusCode = 404;
    throw error;
  }

  if (succession.clientId !== clientId) {
    const error = new Error("Session de succession introuvable.");
    error.statusCode = 404;
    throw error;
  }

  return succession;
}
