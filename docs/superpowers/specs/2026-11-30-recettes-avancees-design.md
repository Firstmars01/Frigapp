# Conception : recettes avancées (personnes, thème, ustensiles, historique, annulation)

Date : 2026-11-30

## Pourquoi
Des recettes plus adaptées à la vraie vie (nombre de convives, ustensiles, plats mijotés ou
marinés, épices précises), un stock juste après cuisson (petits restes, cuillères, erreur
corrigeable) et jamais deux fois la même proposition de l'IA.

## Parties et ordre de livraison
A. Son de suppression. B. Cuisson. C. Génération IA. D. Recettes enregistrées. E. Historique.

## A. Son « Suppression »
4e emplacement de son personnel `itemDeleted` : suppression d'un produit, d'une recette
enregistrée, d'une ligne de courses, d'une entrée d'historique.

## B. Cuisson
- Petits restes : si après déduction il reste moins de 25 % de la quantité utilisée, le stock
  passe à 0 (unités g, kg, ml, cl, L ; jamais pour « unité » ni « pincée »). Signalé au bilan.
- Cuillères (unités de recette uniquement, pas d'inventaire) : « c. à c. » et « c. à s. ».
  Conversion : vers g : c. à c. = 2 g, c. à s. = 6 g ; vers ml : 5 ml et 15 ml.
- Annulation de la dernière cuisson : chaque cuisson mémorise ce qui a été retiré
  (produit, quantité dans l'unité du produit). « Annuler » dans le bilan et bandeau en haut
  de l'écran Recettes pendant 24 h. L'annulation RAJOUTE les quantités retirées (ne remet pas
  une ancienne valeur : un ajout fait entre-temps est conservé). Une seule annulation possible.

## C. Génération IA
- Personnes : 1 à 12, 2 par défaut, dernier choix mémorisé (réglage).
- Thème : pastilles Viande, Poisson, Légumes, Végétarien, Féculents (une au choix ou aucune)
  + 1 à 3 produits de l'inventaire à utiliser obligatoirement. Le champ « envie » reste.
- Temps : 15, 30, 45 min, 2 h, « Long (marinade, repos jusqu'à 24 h et plus) », Peu importe.
  Difficulté : Simple / Élaborée (plus d'épices, plus d'étapes).
- Chaque recette : temps actif (prep_time_minutes, 1 à 600) et temps total (total_time_minutes,
  jusqu'à 4320 min = 72 h, marinade comprise).
- Ustensiles : liste dans Réglages (four, micro-ondes, plaques, casserole, poêle, cocotte, wok,
  mixeur, robot, friteuse à air, autocuiseur, barbecue), aucun coché par défaut.
  Aucun coché = pas de contrainte. Sinon l'IA n'utilise que ceux cochés.
- Zones : inventaire envoyé avec sa zone ; priorité Frigo, puis Placard et Épices, Congélateur
  en dernier. Anti-gaspi : la péremption passe avant la zone. Rattachement par nom :
  en stock d'abord, puis zone (congélateur en dernier), puis péremption.
- Noms exacts : l'IA reprend le nom exact de l'inventaire (« Curry rouge ») dans ingrédients
  et étapes. Épices et condiments en c. à c. / c. à s.
- Anti-doublon : l'IA reçoit les titres de l'historique et des recettes enregistrées
  (150 plus récents) à ne pas reproposer ; les doublons qui passeraient (titre identique sans
  accents ni majuscules) sont retirés.

## D. Recettes enregistrées
- Colonne `servings` (2 par défaut pour les anciennes) et `total_time_minutes` (migration 2).
- Formulaire : champ « Pour X personnes ». Liste : sélecteur −/+ qui recalcule les quantités
  affichées ; « Cuisiné » déduit les quantités recalculées.
- Sauvegarde JSON : `servings` et `total_time_minutes` exportés, facultatifs à l'import.

## E. Historique des générations
- Table `recipe_history` (migration 2) : toutes les recettes générées, plus récentes d'abord,
  200 maximum (les plus anciennes supprimées).
- 3e sous-onglet « Historique » : détail, Sauvegarder, Cuisiné (rapide / ajuster), Supprimer.
- Distinct des recettes enregistrées ; non inclus dans la sauvegarde JSON.

## Sécurité
Requêtes préparées ; JSON des colonnes et réglages relus avec zod ; thème et produits imposés
choisis dans des listes (pas de texte libre ajouté au prompt) ; titres d'historique nettoyés
et bornés avant envoi à l'IA ; annulation limitée aux produits existants et bornée à
LIMITS.quantityMax.
