import express, { Router } from "express";
import {
  confirmDevPaymentForSuccession,
  createPaymentIntentForSuccession,
  getPublicPaymentStatus,
  handleStripeWebhook
} from "../services/paymentService.js";

const paymentRouter = Router();
export const paymentWebhookRouter = Router();

paymentRouter.post("/create-intent", async (req, res, next) => {
  try {
    const payment = await createPaymentIntentForSuccession(req.body);

    return res.status(req.body?.successionId ? 200 : 201).json({
      status: "success",
      payment
    });
  } catch (error) {
    next(error);
  }
});

paymentRouter.post("/dev-confirm", async (req, res, next) => {
  try {
    const payment = await confirmDevPaymentForSuccession(req.body);

    return res.status(req.body?.successionId ? 200 : 201).json({
      status: "success",
      payment
    });
  } catch (error) {
    next(error);
  }
});

paymentRouter.get("/status/:id", async (req, res, next) => {
  try {
    const payment = await getPublicPaymentStatus(req.params);

    return res.json({
      status: "success",
      payment
    });
  } catch (error) {
    next(error);
  }
});

paymentWebhookRouter.post("/", express.raw({ type: "application/json" }), async (req, res, next) => {
  try {
    const signature = req.get("stripe-signature");
    const result = await handleStripeWebhook(req.body, signature);

    return res.json({
      received: true,
      processed: result.processed,
      alreadyProcessed: result.alreadyProcessed
    });
  } catch (error) {
    next(error);
  }
});

export default paymentRouter;
