const formDefinition = {
  id: "succession-wizard",
  storageKey: "succession-wizard-v1",
  steps: [
    {
      id: "defunt",
      title: "Défunt",
      badge: "Étape 1",
      description:
        "Collecte de l'identité et des informations de décès. Cette étape est déjà exploitable via le moteur JSON.",
      fields: [
        {
          id: "lastName",
          stepId: "defunt",
          type: "text",
          label: "Nom",
          placeholder: "Dupont",
          autoComplete: "family-name",
          helpText: "Nom de famille du défunt.",
          validation: {
            required: true,
            minLength: 2
          }
        },
        {
          id: "firstName",
          stepId: "defunt",
          type: "text",
          label: "Prénom",
          placeholder: "Jeanne",
          autoComplete: "given-name",
          helpText: "Prénom usuel du défunt.",
          validation: {
            required: true,
            minLength: 2
          }
        },
        {
          id: "birthDate",
          stepId: "defunt",
          type: "date",
          label: "Date de naissance",
          helpText: "La date doit être antérieure à la date de décès.",
          validation: {
            required: true,
            date: true,
            beforeField: "deathDate",
            beforeFieldMessage:
              "La date de naissance doit être antérieure à la date de décès."
          }
        },
        {
          id: "deathDate",
          stepId: "defunt",
          type: "date",
          label: "Date de décès",
          helpText: "Utilise le format de date natif du navigateur.",
          validation: {
            required: true,
            date: true,
            afterField: "birthDate",
            afterFieldMessage:
              "La date de décès doit être postérieure à la date de naissance."
          }
        },
        {
          id: "deathCity",
          stepId: "defunt",
          type: "text",
          label: "Commune de décès",
          placeholder: "Lyon",
          autoComplete: "address-level2",
          helpText: "Commune officielle figurant sur l'acte de décès.",
          layout: "full",
          validation: {
            required: true,
            minLength: 2
          }
        }
      ]
    },
    {
      id: "heritiers",
      title: "Héritiers",
      badge: "Étape 2",
      description:
        "Renseignez le nombre d'héritiers puis complétez l'identité de chacun.",
      fields: [
        {
          id: "heirCount",
          stepId: "heritiers",
          type: "number",
          label: "Nombre d'héritiers",
          helpText: "Saisissez un nombre compris entre 1 et 6.",
          min: 1,
          max: 6,
          validation: {
            required: true,
            number: true,
            integer: true,
            min: 1,
            max: 6
          }
        },
        {
          id: "heirs",
          stepId: "heritiers",
          type: "repeater",
          label: "Informations sur les héritiers",
          helpText:
            "Pour chaque héritier, indiquez son identité, son lien de parenté et sa date de naissance.",
          sourceCountField: "heirCount",
          itemLabel: "Héritier",
          layout: "full",
          itemAlerts: [
            {
              id: "minor-heir",
              tone: "alert",
              label: "Héritier mineur",
              message:
                "Héritier mineur: une vigilance particulière sera nécessaire pour la suite du dossier.",
              afficherSi: {
                field: "birthDate",
                operator: "ageLessThan",
                value: 18
              }
            }
          ],
          fields: [
            {
              id: "lastName",
              type: "text",
              label: "Nom",
              placeholder: "Dupont",
              autoComplete: "family-name",
              validation: {
                required: true,
                minLength: 2
              }
            },
            {
              id: "firstName",
              type: "text",
              label: "Prénom",
              placeholder: "Claire",
              autoComplete: "given-name",
              validation: {
                required: true,
                minLength: 2
              }
            },
            {
              id: "relationship",
              type: "select",
              label: "Lien de parenté",
              placeholder: "Choisir un lien",
              options: [
                { label: "Enfant", value: "enfant" },
                { label: "Conjoint", value: "conjoint" },
                { label: "Petit-enfant", value: "petit-enfant" },
                { label: "Parent", value: "parent" },
                { label: "Frère / Sœur", value: "frere-soeur" },
                { label: "Autre", value: "autre" }
              ],
              validation: {
                required: true
              }
            },
            {
              id: "birthDate",
              type: "date",
              label: "Date de naissance",
              helpText: "Permet de repérer automatiquement les héritiers mineurs.",
              validation: {
                required: true,
                date: true
              }
            }
          ]
        }
      ]
    },
    {
      id: "actifs",
      title: "Actifs",
      badge: "Étape 3",
      description:
        "Recensez les biens de la succession, leur nature et leur valeur estimée.",
      fields: [
        {
          id: "assetCount",
          stepId: "actifs",
          type: "number",
          label: "Nombre de biens",
          helpText: "Saisissez entre 1 et 6 biens à déclarer.",
          min: 1,
          max: 6,
          validation: {
            required: true,
            number: true,
            integer: true,
            min: 1,
            max: 6
          }
        },
        {
          id: "assets",
          stepId: "actifs",
          type: "repeater",
          label: "Liste des biens",
          helpText:
            "Pour chaque bien, indiquez son type et sa valeur estimée. Une adresse est demandée pour les biens immobiliers.",
          sourceCountField: "assetCount",
          itemLabel: "Bien",
          layout: "full",
          itemAlerts: [
            {
              id: "notaire-immobilier",
              tone: "alert",
              label: "Notaire obligatoire",
              message:
                "Notaire obligatoire si la valeur estimée dépasse 5 000 € pour un bien immobilier.",
              afficherSi: {
                all: [
                  {
                    field: "type",
                    operator: "equals",
                    value: "immobilier"
                  },
                  {
                    field: "estimatedValue",
                    operator: "greaterThan",
                    value: 5000
                  }
                ]
              }
            }
          ],
          fields: [
            {
              id: "type",
              type: "select",
              label: "Type de bien",
              placeholder: "Choisir un type",
              options: [
                { label: "Livret bancaire", value: "livret-bancaire" },
                { label: "Bien immobilier", value: "immobilier" },
                { label: "Véhicule", value: "vehicule" },
                { label: "Autre", value: "autre" }
              ],
              validation: {
                required: true
              }
            },
            {
              id: "estimatedValue",
              type: "number",
              label: "Valeur estimée (€)",
              placeholder: "12000",
              min: 0,
              validation: {
                required: true,
                number: true,
                min: 0
              }
            },
            {
              id: "address",
              type: "text",
              label: "Adresse du bien",
              placeholder: "12 rue de la République, Lyon",
              layout: "full",
              afficherSi: {
                field: "type",
                operator: "equals",
                value: "immobilier"
              },
              validation: {
                required: true,
                minLength: 8
              }
            }
          ]
        }
      ]
    },
    {
      id: "declarant",
      title: "Déclarant",
      badge: "Étape 4",
      description:
        "Renseignez les coordonnées du déclarant et son rôle dans la succession.",
      fields: [
        {
          id: "lastName",
          stepId: "declarant",
          type: "text",
          label: "Nom",
          placeholder: "Martin",
          autoComplete: "family-name",
          validation: {
            required: true,
            minLength: 2
          }
        },
        {
          id: "firstName",
          stepId: "declarant",
          type: "text",
          label: "Prénom",
          placeholder: "Sophie",
          autoComplete: "given-name",
          validation: {
            required: true,
            minLength: 2
          }
        },
        {
          id: "address",
          stepId: "declarant",
          type: "text",
          label: "Adresse",
          placeholder: "18 avenue Victor Hugo, Paris",
          autoComplete: "street-address",
          layout: "full",
          validation: {
            required: true,
            minLength: 8
          }
        },
        {
          id: "email",
          stepId: "declarant",
          type: "email",
          label: "Email",
          placeholder: "sophie.martin@example.fr",
          autoComplete: "email",
          validation: {
            required: true,
            email: true
          }
        },
        {
          id: "phone",
          stepId: "declarant",
          type: "tel",
          label: "Téléphone",
          placeholder: "0612345678",
          autoComplete: "tel",
          helpText: "Format attendu: 10 chiffres, avec ou sans espaces.",
          validation: {
            required: true,
            pattern: "^(?:\\+33|0)\\s*[1-9](?:[\\s.-]*\\d{2}){4}$",
            patternMessage:
              "Merci de saisir un numéro de téléphone français valide."
          }
        },
        {
          id: "role",
          stepId: "declarant",
          type: "select",
          label: "Vous êtes",
          placeholder: "Choisir un rôle",
          options: [
            {
              label: "Héritier principal",
              value: "heritier-principal"
            },
            {
              label: "Mandataire",
              value: "mandataire"
            },
            {
              label: "Autre",
              value: "autre"
            }
          ],
          validation: {
            required: true
          }
        },
        {
          id: "roleDetails",
          stepId: "declarant",
          type: "text",
          label: "Précisez votre rôle",
          placeholder: "Exemple: exécuteur testamentaire",
          layout: "full",
          afficherSi: {
            field: "role",
            operator: "equals",
            value: "autre"
          },
          validation: {
            required: true,
            minLength: 3
          }
        }
      ]
    },
    {
      id: "recapitulatif",
      title: "Récapitulatif",
      badge: "Étape 5",
      description:
        "Vérifiez l'ensemble des informations saisies avant de poursuivre.",
      submitLabel: "Procéder au paiement",
      fields: [
        {
          id: "summary",
          stepId: "recapitulatif",
          type: "summary",
          label: "Récapitulatif des données",
          layout: "full",
          helpText:
            "Cette synthèse est générée automatiquement à partir de la définition JSON du formulaire."
        },
        {
          id: "certifyAccuracy",
          stepId: "recapitulatif",
          type: "checkbox",
          label: "Je certifie l'exactitude des informations renseignées.",
          layout: "full",
          validation: {
            required: true
          }
        },
        {
          id: "acceptTerms",
          stepId: "recapitulatif",
          type: "checkbox",
          label: "J'accepte les conditions générales d'utilisation.",
          helpText:
            "La poursuite vers le paiement suppose l'acceptation des CGU.",
          layout: "full",
          validation: {
            required: true
          }
        }
      ]
    }
  ]
};

export function getFormDefinition() {
  return formDefinition;
}
