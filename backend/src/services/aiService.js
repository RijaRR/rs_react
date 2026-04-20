// Note: Using global fetch (available in Node 18+) to call Anthropic API
// The requirement mentions Claude, so we'll target the Anthropic API.

async function callClaude(prompt, model = "claude-3-haiku-20240307") {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) return null;

  try {
    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-key": apiKey,
        "anthropic-version": "2023-06-01"
      },
      body: JSON.stringify({
        model: model,
        max_tokens: 1000,
        messages: [{ role: "user", content: prompt }]
      })
    });

    if (!response.ok) {
      const error = await response.json();
      console.error("Anthropic API Error:", error);
      return null;
    }

    const data = await response.json();
    return data.content[0].text;
  } catch (error) {
    console.error("AI Service Error:", error);
    return null;
  }
}


export async function generateAccompanyingLetter(formData) {
  const prompt = `
En tant qu'expert juridique, rédige une lettre d'accompagnement officielle adressée au Service des Impôts pour une déclaration de succession.
Utilise les données suivantes :
Défunt : ${formData?.defunt?.firstName} ${formData?.defunt?.lastName}, décédé le ${formData?.defunt?.deathDate} à ${formData?.defunt?.deathCity}.
Déclarant : ${formData?.declarant?.firstName} ${formData?.declarant?.lastName}, adresse : ${formData?.declarant?.address}.
La lettre doit être formelle, juridiquement correcte, et faire environ 300 mots.
Réponds uniquement par le contenu de la lettre.
  `;

  const aiContent = await callClaude(prompt, "claude-3-haiku-20240307");
  return aiContent || generateMockLetter(formData);
}

export async function generateCustomChecklist(formData) {
  const prompt = `
En tant qu'expert en successions, génère une liste personnalisée des pièces justificatives à fournir pour le dossier de succession suivant :
Défunt : ${formData?.defunt?.firstName} ${formData?.defunt?.lastName}.
Héritiers : ${JSON.stringify(formData?.heritiers?.heirs)}.
Actifs : ${JSON.stringify(formData?.actifs?.assets)}.
Formatte la réponse comme une liste numérotée avec des cases à cocher [ ].
Inclus les délais légaux applicables en France.
Réponds uniquement par la liste.
  `;

  const aiContent = await callClaude(prompt, "claude-3-5-sonnet-20240620");
  return aiContent || generateMockChecklist(formData);
}

function generateMockLetter(formData) {
  const defunt = formData?.defunt || {};
  const declarant = formData?.declarant || {};
  const today = new Date().toLocaleDateString('fr-FR');
  
  return `
À l'attention du Service des Impôts des Entreprises (SIE)
Pôle Enregistrement
Fait le ${today}

Objet : Déclaration de succession de M/Mme ${defunt.firstName || ''} ${defunt.lastName || ''}

Madame, Monsieur le Receveur,

En ma qualité de déclarant, j'ai l'honneur de vous transmettre par la présente la déclaration de succession de M/Mme ${defunt.firstName || ''} ${defunt.lastName || ''}, décédé(e) le ${defunt.deathDate || '(date non renseignée)'} à ${defunt.deathCity || '(ville non renseignée)'}.

Le défunt, né(e) le ${defunt.birthDate || '(date non renseignée)'}, résidait à l'adresse indiquée dans le récapitulatif joint. La présente déclaration détaille l'ensemble des actifs identifiés à ce jour, comprenant notamment des avoirs bancaires et, le cas échéant, des biens immobiliers et véhicules, pour une valeur totale estimée à ${new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(calculateTotalAssets(formData))}.

Conformément aux dispositions du Code Général des Impôts, vous trouverez ci-annexé l'inventaire complet des héritiers ainsi que les pièces justificatives requises pour le traitement de ce dossier. Nous restons à votre entière disposition pour tout complément d'information qui vous semblerait nécessaire.

Je vous prie d'agréer, Madame, Monsieur le Receveur, l'expression de mes salutations distinguées.

Signature du déclarant :
${declarant.firstName || ''} ${declarant.lastName || ''}
  `.trim();
}

function generateMockChecklist(formData) {
  const heirs = formData?.heritiers?.heirs || [];
  const assets = formData?.actifs?.assets || [];
  
  let checklist = [
    "1. Copie intégrale de l'acte de décès (à demander à la mairie du lieu du décès).",
    "2. Copie du livret de famille mis à jour.",
    "3. Certificat d'hérédité ou acte de notoriété (établi par un notaire).",
    "4. RIB du compte bancaire ou des héritiers pour d'éventuels remboursements."
  ];

  if (assets.some(a => a.type === 'immobilier')) {
    checklist.push("5. Titres de propriété pour l'ensemble des biens immobiliers déclarés.");
    checklist.push("6. Attestation de valeur immobilière récente (avis d'expert ou agence).");
  }

  if (assets.some(a => a.type === 'vehicule')) {
    checklist.push("7. Copies des cartes grises des véhicules concernés.");
  }

  checklist.push("8. Relevés de comptes bancaires à la date du décès (soldes au jour J).");
  
  const hasMinorHeir = heirs.some(h => {
    if (!h.birthDate) return false;
    const age = new Date().getFullYear() - new Date(h.birthDate).getFullYear();
    return age < 18;
  });

  if (hasMinorHeir) {
    checklist.push("9. Copie de la décision du juge des tutelles ou procès-verbal du conseil de famille.");
  }

  checklist.push("10. Dernier avis d'imposition sur le revenu du défunt.");

  checklist.push("\nDélais légaux applicables :");
  checklist.push("- Dépôt de la déclaration : dans les 6 mois suivant le décès (si le décès a eu lieu en France métropolitaine).");
  checklist.push("- Délai porté à 12 mois dans les autres cas (décès à l'étranger ou dans les DOM-TOM).");
  checklist.push("- Paiement des droits : exigible au moment du dépôt de la déclaration.");

  return checklist.join('\n');
}

function calculateTotalAssets(formData) {
  const assets = formData?.actifs?.assets || [];
  return assets.reduce((sum, asset) => sum + Number(asset?.estimatedValue || 0), 0);
}
