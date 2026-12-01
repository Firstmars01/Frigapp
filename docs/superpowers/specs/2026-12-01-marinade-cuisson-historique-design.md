# Conception : marinade et cuisson longue séparées, historique des recettes cuisinées

Date : 2026-12-01

## Temps
- Le choix de temps (15, 30, 45 min, 2 h, Peu importe) limite seulement le temps ACTIF.
- Deux interrupteurs combinables : « Marinade longue » (4 h à 48 h) et « Cuisson longue »
  (2 h à 8 h : mijoté, four basse température, cocotte, autocuiseur si coché). L'ancienne
  option « Long (marinade) » disparaît.
- Chaque recette porte : temps actif, marinade, cuisson, total. Affichage :
  « Actif 30 min, marinade 12 h, cuisson 4 h, total 16 h 30 » (parties nulles omises).
- Migration 3 : colonnes marinade_minutes et cooking_minutes (recettes enregistrées et
  historique). Formulaire manuel : champs Marinade et Cuisson. Bornes : marinade 2880 min,
  cuisson 1440 min.

## Historique = recettes cuisinées
- Une recette entre dans l'historique quand elle est cuisinée (Générer, Mes recettes ou
  historique), avec les quantités et le nombre de personnes réellement cuisinés.
- Déjà présente (même titre sans accents ni majuscules) : seule la date est mise à jour.
- Annuler la cuisson : la recette sort de l'historique si elle vient d'y entrer, sinon sa date
  précédente est remise.
- Les recettes générées ne sont plus enregistrées. L'IA évite seulement les titres de
  « Mes recettes » et de l'historique (une recette générée jamais cuisinée peut revenir).
- Migration 3 vide l'ancien historique (il contenait toutes les recettes générées, pas
  seulement les cuisinées).
