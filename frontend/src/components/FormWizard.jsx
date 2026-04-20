import { useEffect, useMemo, useRef, useState } from "react";
import { useWizardStore } from "../store/useWizardStore";
import {
  getCurrentStep,
  getNextStep,
  getStepIndex,
  getVisibleFields,
  validateStep
} from "../services/formEngine";
import {
  confirmDevPayment,
  createPaymentIntent,
  getPaymentStatus,
  getSuccessionPdfUrl
} from "../services/api";
import { ProgressBar } from "./ProgressBar";
import { PaymentPanel } from "./PaymentPanel";
import { StepPanel } from "./StepPanel";
import { StepSummary } from "./StepSummary";

export function FormWizard({ definition }) {
  const currentStepId = useWizardStore((state) => state.currentStepId);
  const values = useWizardStore((state) => state.values);
  const touchedFields = useWizardStore((state) => state.touchedFields);
  const setCurrentStepId = useWizardStore((state) => state.setCurrentStepId);
  const setFieldValue = useWizardStore((state) => state.setFieldValue);
  const markFieldTouched = useWizardStore((state) => state.markFieldTouched);
  const persistedSuccessionId = values.recapitulatif?.paymentSessionId || "";
  const [paymentClientSecret, setPaymentClientSecret] = useState("");
  const [paymentStatusMessage, setPaymentStatusMessage] = useState("");
  const [paymentPdfUrl, setPaymentPdfUrl] = useState("");
  const [isPaymentLoading, setIsPaymentLoading] = useState(false);
  const [isPollingPayment, setIsPollingPayment] = useState(false);
  const paymentPanelRef = useRef(null);

  const currentStep = getCurrentStep(definition, currentStepId);
  const currentStepIndex = getStepIndex(definition, currentStep.id);
  const visibleFields = useMemo(
    () => getVisibleFields(currentStep, values),
    [currentStep, values]
  );
  const nextStep = getNextStep(definition, currentStep.id);
  const validation = useMemo(
    () => validateStep(currentStep, values),
    [currentStep, values]
  );
  const isRecapStep = currentStep.id === "recapitulatif";
  const isPaid = values.recapitulatif?.paymentPaid === true;

  useEffect(() => {
    if (!persistedSuccessionId || isPaid) {
      return undefined;
    }

    let cancelled = false;

    getPaymentStatus(persistedSuccessionId)
      .then((payment) => {
        if (cancelled || !payment.paid) {
          return;
        }

        setFieldValue("recapitulatif", "paymentPaid", true);
        setPaymentPdfUrl(getSuccessionPdfUrl(payment.successionId));
        setPaymentStatusMessage("");
      })
      .catch(() => {
        if (!cancelled) {
          setPaymentStatusMessage("");
        }
      });

    return () => {
      cancelled = true;
    };
  }, [isPaid, persistedSuccessionId, setFieldValue]);

  useEffect(() => {
    if (!persistedSuccessionId || !isPaid) {
      return;
    }

    setPaymentPdfUrl(getSuccessionPdfUrl(persistedSuccessionId));
  }, [isPaid, persistedSuccessionId]);

  function handleFieldChange(fieldId, nextValue) {
    setFieldValue(currentStep.id, fieldId, nextValue);
  }

  function handleFieldBlur(fieldId) {
    markFieldTouched(currentStep.id, fieldId);
  }

  function handleStepChange(stepId) {
    setCurrentStepId(definition, stepId);
  }

  function scrollToPaymentPanel() {
    window.requestAnimationFrame(() => {
      window.setTimeout(() => {
        paymentPanelRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      }, 80);
    });
  }

  async function pollPaymentUntilPaid(successionId) {
    setIsPollingPayment(true);
    setPaymentStatusMessage(
      "Paiement autorise. Verification du webhook Stripe en cours..."
    );

    try {
      for (let attempt = 0; attempt < 20; attempt += 1) {
        const payment = await getPaymentStatus(successionId);

        if (payment.paid) {
          setFieldValue("recapitulatif", "paymentPaid", true);
          setPaymentPdfUrl(getSuccessionPdfUrl(payment.successionId));
          setPaymentStatusMessage("");
          setIsPollingPayment(false);
          return;
        }

        await new Promise((resolve) => {
          window.setTimeout(resolve, 1500);
        });
      }
    } catch (error) {
      setPaymentStatusMessage(
        error.message ||
          "Impossible de verifier l'etat du paiement pour le moment."
      );
      setIsPollingPayment(false);
      return;
    }

    setPaymentStatusMessage(
      "Le paiement est soumis, mais le webhook n'a pas encore confirme la session. Reessayez dans quelques secondes."
    );
    setIsPollingPayment(false);
  }

  async function handlePaymentIntentCreation() {
    setIsPaymentLoading(true);
    setPaymentStatusMessage("");

    try {
      const payment = await createPaymentIntent({
        successionId: persistedSuccessionId || undefined,
        title: `Succession ${values.defunt?.firstName || ""} ${values.defunt?.lastName || ""}`.trim(),
        formDefinition: definition,
        formData: values,
        currentStep: currentStep.id
      });

      setFieldValue("recapitulatif", "paymentSessionId", payment.successionId);
      setFieldValue("recapitulatif", "paymentPaid", payment.paid);
      setPaymentClientSecret(payment.clientSecret || "");
      setPaymentPdfUrl(payment.paid ? getSuccessionPdfUrl(payment.successionId) : "");
      setPaymentStatusMessage(
        payment.paid
          ? ""
          : "Session enregistree. Saisissez votre carte ci-dessous."
      );
      scrollToPaymentPanel();
    } catch (error) {
      setPaymentStatusMessage(error.message);
    } finally {
      setIsPaymentLoading(false);
    }
  }

  async function handleDevPayment() {
    setIsPaymentLoading(true);
    setPaymentStatusMessage("Creation du paiement Stripe de test...");

    try {
      const payment = await confirmDevPayment({
        successionId: persistedSuccessionId || undefined,
        title: `Succession ${values.defunt?.firstName || ""} ${values.defunt?.lastName || ""}`.trim(),
        formDefinition: definition,
        formData: values,
        currentStep: currentStep.id
      });

      setFieldValue("recapitulatif", "paymentSessionId", payment.successionId);
      setFieldValue("recapitulatif", "paymentPaid", payment.paid);
      setPaymentClientSecret(payment.clientSecret || "");
      setPaymentPdfUrl(payment.paid ? getSuccessionPdfUrl(payment.successionId) : "");
      setPaymentStatusMessage(payment.paid ? "" : "Le paiement de test a ete cree, mais n'est pas encore confirme.");
      scrollToPaymentPanel();
    } catch (error) {
      setPaymentStatusMessage(error.message);
    } finally {
      setIsPaymentLoading(false);
    }
  }

  function handleContinue() {
    if (nextStep) {
      setCurrentStepId(definition, nextStep.id);
      return;
    }

    handlePaymentIntentCreation();
  }

  const footerContent =
    isRecapStep && (paymentClientSecret || isPaymentLoading || paymentStatusMessage || isPaid) ? (
      <div ref={paymentPanelRef}>
        <PaymentPanel
          clientSecret={paymentClientSecret}
          isBusy={isPaymentLoading || isPollingPayment}
          isPaid={isPaid}
          pdfUrl={paymentPdfUrl}
          statusMessage={paymentStatusMessage}
          onDevPayment={handleDevPayment}
          onPaymentPending={() => {
            setPaymentStatusMessage("Confirmation Stripe en cours...");
          }}
          onPaymentConfirmed={(paymentIntent) => {
            const successionId = values.recapitulatif?.paymentSessionId;
            setPaymentStatusMessage(
              paymentIntent?.status === "succeeded"
                ? "Paiement accepte par Stripe. Attente de confirmation serveur..."
                : "Paiement traite, verification serveur en cours..."
            );

            if (successionId) {
              pollPaymentUntilPaid(successionId);
            }
          }}
        />
      </div>
    ) : null;

  return (
    <main className="app-shell">
      <section className="wizard-card">
        <aside className="wizard-sidebar">
          <p className="eyebrow">Succession workflow</p>
          <h1>Première étape du formulaire réglementaire</h1>
          <p className="lead">
            Le moteur lit une définition JSON, persiste l&apos;étape active avec
            Zustand et restaure les réponses depuis le navigateur.
          </p>

          <ProgressBar
            steps={definition.steps}
            currentStepId={currentStep.id}
            currentStepIndex={currentStepIndex}
            onStepChange={handleStepChange}
          />

          <StepSummary
            currentStep={currentStep}
            currentStepIndex={currentStepIndex}
            totalSteps={definition.steps.length}
            validation={validation}
          />
        </aside>

        <StepPanel
          definition={definition}
          step={currentStep}
          nextStep={nextStep}
          fields={visibleFields}
          values={values}
          touchedFields={touchedFields}
          errors={validation.errors}
          isStepValid={validation.isValid}
          hasMinorHeir={validation.hasMinorHeir}
          onFieldChange={handleFieldChange}
          onFieldBlur={handleFieldBlur}
          onContinue={handleContinue}
          footerContent={footerContent}
          isContinueDisabled={isPaymentLoading || isPollingPayment}
        />
      </section>
    </main>
  );
}
