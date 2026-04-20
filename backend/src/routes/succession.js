import { Router } from "express";
import {
  getSuccessionById,
  getSuccessionPdf,
  saveSuccession
} from "../services/successionService.js";

const successionRouter = Router();
export const successionPublicRouter = Router();

successionRouter.post("/save", async (req, res, next) => {
  try {
    const succession = await saveSuccession(req.body, req.auth.clientId);
    const statusCode = req.body?.id ? 200 : 201;

    return res.status(statusCode).json({
      status: "success",
      succession
    });
  } catch (error) {
    next(error);
  }
});

successionRouter.get("/:id", async (req, res, next) => {
  try {
    const succession = await getSuccessionById(req.params, req.auth.clientId);

    return res.json({
      status: "success",
      succession
    });
  } catch (error) {
    next(error);
  }
});

successionPublicRouter.get("/:id/pdf", async (req, res, next) => {
  try {
    const pdf = await getSuccessionPdf(req.params);

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader("Content-Disposition", `inline; filename="${pdf.fileName}"`);
    res.setHeader("Content-Length", pdf.buffer.length);

    return res.send(pdf.buffer);
  } catch (error) {
    next(error);
  }
});

export default successionRouter;
