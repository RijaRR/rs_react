import { verifyAccessToken } from "../lib/jwt.js";

function extractBearerToken(authorizationHeader) {
  if (!authorizationHeader) {
    return null;
  }

  const [scheme, token] = authorizationHeader.split(" ");

  if (scheme !== "Bearer" || !token) {
    return null;
  }

  return token;
}

export function requireAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req.get("authorization"));

    if (!token) {
      const error = new Error("Authentification requise.");
      error.statusCode = 401;
      throw error;
    }

    const payload = verifyAccessToken(token);

    req.auth = {
      clientId: payload.sub,
      email: payload.email
    };

    next();
  } catch (error) {
    if (!error.statusCode) {
      error.statusCode = 401;
      error.message = "Jeton d'acces invalide ou expire.";
    }

    next(error);
  }
}
