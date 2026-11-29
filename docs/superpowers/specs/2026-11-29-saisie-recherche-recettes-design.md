# Conception : saisie, recherche et recettes cuisinées

Date : 2026-11-29

## Pourquoi
Usage quotidien de Frigapp sur téléphone : la saisie d'un produit est pénible (clavier qui
cache le champ, « 1 » à effacer), retrouver un produit oblige à défiler, et déduire les
ingrédients d'un plat n'est possible que depuis une recette générée, sans correction possible.

## Objectifs
1. Le clavier ne cache plus jamais le champ en cours de saisie (toutes les modales).
2. Champ quantité vide à la création (indice « Ex : 250 ») ; vide à l'enregistrement = 1.
   En modification, toucher le champ sélectionne la valeur actuelle.
3. Barre de recherche dans l'inventaire : toutes zones, sans accents ni majuscules.
4. Recettes manuelles : créer, modifier, supprimer.
5. Deux boutons sur chaque recette (générée ou enregistrée) :
   - « Cuisiné (rapide) » : déduit les doses de la recette.
   - « Cuisiné (ajuster) » : fenêtre pour changer doses / retirer / ajouter des ingrédients
     et choisir le produit relié, sans modifier la recette enregistrée.

## Non-objectifs
- Pas de changement de schéma SQLite ni du format de sauvegarde.
- Pas de recherche dans la liste de courses ni dans les recettes.

## Approches (rattachement ingrédient -> produit)
- A. Numéro interne seul : casse quand un produit est supprimé puis racheté.
- **B. Numéro puis nom en secours (choisie)** : itemId si le produit existe encore, sinon
  produit au nom identique (normalisé sans accents/majuscules), le plus proche de la
  péremption en priorité. L'écran « ajuster » montre et permet de changer le rattachement.
- C. Nom seul : trop fragile (« Lait » vs « Lait demi-écrémé »).

## Conception
- `ModalSheet` : `KeyboardAvoidingView` (Android : `behavior="height"`), le contenu reste
  défilable ; le champ actif remonte au-dessus du clavier.
- `utils/TextSearch.ts` : `normalizeForSearch()` (NFD, retrait des diacritiques, minuscules)
  réutilisé par la recherche inventaire et le rattachement par nom.
- `components/common/SearchBar.tsx` + filtre combiné zone + texte dans `InventoryFilters`.
  Pendant une recherche, toutes les zones sont parcourues.
- `services/CookingService.ts` (déplacé depuis RecipeService) :
  `resolveIngredients(ingredients)` -> lignes { ingrédient, produit relié | null } ;
  `cook(lines)` déduit en transaction (conversion d'unités existante, permanents ignorés,
  bilan : mis à jour / épuisés / non reliés / unités incompatibles).
- `RecipeService` : `createRecipe`, `updateRecipe` avec validation (titre requis, au moins
  1 étape ou 1 ingrédient, longueurs bornées, quantités via `parseQuantity`, unités via
  `normalizeUnit`).
- `RecipeRepository` : ajout de `update(id, input)`.
- UI :
  - Onglet « Favoris » renommé « Mes recettes », bouton « Nouvelle recette », actions
    Modifier / Supprimer, et les 2 boutons Cuisiné.
  - `RecipeFormModal` : titre, temps, ingrédients (nom libre ou choisi dans l'inventaire,
    quantité, unité), étapes (ajout / suppression).
  - `CookAdjustModal` : une ligne par ingrédient (produit relié modifiable, quantité,
    retirer), bouton « Ajouter un ingrédient » (choix dans l'inventaire), « Déduire ».
  - `CookActions` : les 2 boutons, partagés par `RecipeCard` et la liste « Mes recettes ».
  - Bilan identique à l'existant (proposition d'ajouter les épuisés aux courses).

## Sécurité
Toutes les saisies passent par `sanitizeText` / `parseQuantity` / `normalizeUnit` ; SQL
toujours en requêtes préparées ; recettes relues avec zod (déjà en place).

## Laissé au développeur
Mise en page exacte des lignes d'ingrédients, libellés secondaires.
