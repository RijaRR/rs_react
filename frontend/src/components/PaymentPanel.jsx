import { useMemo, useState } from "react";
import { Elements, PaymentElement, useElements, useStripe } from "@stripe/react-stripe-js";
import { loadStripe } from "@stripe/stripe-js";

const isStripeDevMode =
  ["1", "true", "yes", "on", "test", "development"].includes(
    String(import.meta.env.VITE_STRIPE_DEV_MODE || "")
      .trim()
      .toLowerCase()
  );

const stripePromise = (() => {
  const publishableKey = import.meta.env.VITE_STRIPE_PUBLIC_KEY;
  return publishableKey ? loadStripe(publishableKey) : Promise.resolve(null);
})();

function PaymentForm({
  disabled,
  onPaymentPending,
  onPaymentConfirmed
}) {
  const stripe = useStripe();
  const elements = useElements();
  const [errorMessage, setErrorMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    if (!stripe || !elements) {
      setErrorMessage("Stripe Elements n'est pas encore pret.");
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    onPaymentPending();

    const result = await stripe.confirmPayment({
      elements,
      redirect: "if_required"
    });

    if (result.error) {
      setErrorMessage(result.error.message || "Le paiement a ete refuse.");
      setIsSubmitting(false);
      return;
    }

    onPaymentConfirmed(result.paymentIntent);
    setIsSubmitting(false);
  }

  return (
    <form className="payment-form" onSubmit={handleSubmit}>
      <PaymentElement />
      {errorMessage ? <p className="payment-error">{errorMessage}</p> : null}
      <button
        className="primary-action payment-submit"
        type="submit"
        disabled={disabled || isSubmitting || !stripe || !elements}
      >
        {isSubmitting ? "Confirmation en cours..." : "Payer 97,00 EUR"}
      </button>
    </form>
  );
}

export function PaymentPanel({
  clientSecret,
  isBusy,
  isPaid,
  pdfUrl,
  statusMessage,
  onDevPayment,
  onPaymentPending,
  onPaymentConfirmed
}) {
  const options = useMemo(
    () => ({
      clientSecret,
      appearance: {
        theme: "stripe",
        variables: {
          colorPrimary: "#8b5a2b",
          colorText: "#1d2433",
          colorDanger: "#b54708",
          borderRadius: "16px"
        }
      }
    }),
    [clientSecret]
  );

  if (!import.meta.env.VITE_STRIPE_PUBLIC_KEY) {
    return (
      <section className="payment-panel">
        <p className="payment-error">
          La cle publique Stripe est absente. Renseignez `STRIPE_PUBLIC_KEY` dans `.env`.
        </p>
      </section>
    );
  }

  if (!clientSecret || isPaid) {
    return (
      <section className="payment-panel">
        <div className="payment-panel-header">
          <span className="footer-label">Paiement securise</span>
          <strong>{isPaid ? "PDF genere" : "Preparation du paiement"}</strong>
          <p>
            {isPaid
              ? "Le paiement est confirme et le PDF final est disponible ci-dessous."
              : "La session de paiement est en cours de preparation. Le formulaire carte apparaitra ici des que Stripe retournera un client secret valide."}
          </p>
        </div>

        {!isPaid && statusMessage ? <p className="payment-status">{statusMessage}</p> : null}

        {isPaid && pdfUrl ? (
          <div className="pdf-preview-card">
            <div className="pdf-preview-header">
              <span className="footer-label">Document final</span>
              <strong>Declaration de succession en PDF</strong>
              <p>
                Le document est genere a partir des donnees de la session reglee et
                peut etre consulte directement depuis l&apos;application.
              </p>
            </div>

            <a
              className="primary-action pdf-preview-link"
              href={pdfUrl}
              target="_blank"
              rel="noreferrer"
            >
              Ouvrir le PDF genere
            </a>

            <iframe
              className="pdf-preview-frame"
              src={pdfUrl}
              title="Apercu du PDF de succession"
            />
          </div>
        ) : null}
      </section>
    );
  }

  return (
    <section className="payment-panel">
      <div className="payment-panel-header">
        <span className="footer-label">Paiement securise</span>
        <strong>{isPaid ? "Paiement confirme" : "Finalisez votre reglement Stripe"}</strong>
        <p>
          Le montant est fixe a 97 EUR TTC. L&apos;acces au PDF final sera debloque
          uniquement apres validation du webhook serveur.
        </p>
      </div>

      {statusMessage ? <p className="payment-status">{statusMessage}</p> : null}

      {isStripeDevMode ? (
        <div className="payment-status">
          Mode dev Stripe actif. Vous pouvez tester avec la carte `4242 4242 4242 4242`
          ou utiliser le bouton de validation automatique ci-dessous.
        </div>
      ) : null}

      {isStripeDevMode ? (
        <button
          className="primary-action payment-submit"
          type="button"
          disabled={isBusy || isPaid}
          onClick={onDevPayment}
        >
          Simuler un paiement de test
        </button>
      ) : null}

      <Elements stripe={stripePromise} options={options}>
        <PaymentForm
          disabled={isBusy || isPaid}
          onPaymentPending={onPaymentPending}
          onPaymentConfirmed={onPaymentConfirmed}
        />
      </Elements>
    </section>
  );
}
