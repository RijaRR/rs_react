const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3001";

async function parseApiResponse(response) {
  const payload = await response.json().catch(() => null);

  if (!response.ok) {
    const error = new Error(payload?.message || "Une erreur serveur est survenue.");
    error.statusCode = response.status;
    throw error;
  }

  return payload;
}

export async function createPaymentIntent(payload) {
  const response = await fetch(`${API_URL}/api/payment/create-intent`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const result = await parseApiResponse(response);
  return result.payment;
}

export async function getPaymentStatus(successionId) {
  const response = await fetch(`${API_URL}/api/payment/status/${successionId}`);
  const result = await parseApiResponse(response);
  return result.payment;
}

export async function confirmDevPayment(payload) {
  const response = await fetch(`${API_URL}/api/payment/dev-confirm`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  const result = await parseApiResponse(response);
  return result.payment;
}

export function getSuccessionPdfUrl(successionId) {
  if (!successionId) {
    return "";
  }

  return `${API_URL}/api/succession/${successionId}/pdf`;
}
