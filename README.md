# rs_react

## Installation

docker composer up

Il faut attendre vers **6 à 10 minutes** pour que tout soit pret.

Dans le .env, il faut mettre les clés en **mode test** de stripe.

## Tests Unitaires

Les tests unitaires couvrent la logique critique (validation wizard, webhooks, PDF). Ils peuvent être lancés directement via Docker :

```bash
# Lancer les tests du backend (Webhook & PDF)
docker compose exec backend npm test

# Lancer les tests du frontend (Wizard Validation)
docker compose exec frontend npm test
```

## Choix de gestion d'etat

Pour ce cahier des charges, j'utiliserais **Zustand**.

### Pourquoi Zustand

Le wizard demande un **etat global partage** entre 5 etapes, avec plusieurs contraintes:

- navigation avant/arriere sans perte de donnees
- sauvegarde automatique dans le `localStorage`
- logique conditionnelle basee sur des sous-ensembles de donnees
- listes dynamiques comme les heritiers et les actifs
- recapitulatif final qui relit tout l'etat du formulaire

Zustand est le meilleur compromis ici car il permet de centraliser l'etat du wizard dans un store simple, lisible et leger, sans introduire le boilerplate de Redux. La persistance locale est tres facile a brancher, et l'acces a l'etat depuis plusieurs etapes reste clair. Pour un exercice limite dans le temps, c'est un choix pragmatique: rapide a mettre en place, suffisamment structure pour rester propre, et adapte a un formulaire complexe mais de perimetre encore raisonnable.


### Pourquoi pas Redux

`Redux` fonctionnerait tres bien techniquement, mais serait selon moi **sur-dimensionne** pour cet exercice. Le besoin principal est un store de formulaire transverse avec quelques regles metier, pas une architecture evenementielle complexe ni un ecosysteme de middleware avance. Redux ajoute de la structure utile sur de gros produits, mais ici il ralentirait surtout l'implementation et alourdirait la lecture du code.

### Pourquoi pas seulement Context API

La `Context API` seule peut suffire pour de petits besoins globaux, mais elle devient moins confortable quand l'etat grossit et change souvent, ce qui est exactement le cas d'un wizard conditionnel multi-etapes. Avec des objets imbriques, des collections dynamiques et des mises a jour frequentes, on risque plus vite d'avoir un provider trop charge, une logique de mise a jour dispersee et une maintenance moins agreable qu'avec un store dedie.

### Conclusion

Si l'objectif est de livrer un wizard propre, maintenable et rapide a produire dans le temps imparti, **Zustand est le choix le plus pertinent** pour ce projet.

## Temps passé par module

**Temps total : 3h 15m**

> [!NOTE]
> Environ **1 heure** a été consacrée à la configuration de l'environnement de développement (Docker, base de données, scaffolding initial).

| Module | Durée estimée (Sujet) | Durée réelle | Points |
| :--- | :--- | :--- | :--- |
| **Configuration Env Dev** | - | ~55 min | - |
| **Module 1 — Wizard Formulaire Multi-Étapes** | 60 min | 45 min | 4/12 |
| **Module 2 — Authentification & API Backend** | 30 min | 25 min | 2/12 |
| **Module 3 — Paiement Stripe & Contrôle d'accès** | 35 min | 30 min | 3/12 |
| **Module 4 — Génération PDF & Enrichissement IA** | 45 min | 40 min | 3/12 |

**Total des points : 12/12**

## Asistant de codage

ChatGPT codex GPT5.4 + antigravity Gemini 3 Flash