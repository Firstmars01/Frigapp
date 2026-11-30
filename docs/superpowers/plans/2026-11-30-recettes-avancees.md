# Recettes avancées - Plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** son de suppression, cuisson plus juste et annulable, génération IA paramétrable sans doublon avec historique, recettes enregistrées adaptables au nombre de personnes.
**Architecture :** logique pure dans `src/utils` (testée avec node --test), accès SQL dans `src/database`, orchestration dans `src/services`, écrans dans `src/components`.
**Tech Stack :** Expo 58, expo-sqlite, zod, TypeScript strict.
**Spec :** `docs/superpowers/specs/2026-11-30-recettes-avancees-design.md`

## Global Constraints
- Français, en-tête + JSDoc partout, icônes Ionicons, pas d'emoji, requêtes préparées, zod sur tout JSON relu.
- Migration 2 ajoutée (jamais modifier la migration 1).
- Seuil petits restes 25 % ; c. à c. = 2 g / 5 ml ; c. à s. = 6 g / 15 ml ; personnes 1-12 (2 par défaut) ; historique 200 ; titres à éviter 150 ; temps total max 4320 min.

## Review Focus
1. Ancienne base (version 1) : la migration ajoute les colonnes avec 2 personnes par défaut, sans perte (test SQL de la migration).
2. Annulation après suppression du produit : produit ignoré, pas d'erreur (test UndoPlan).
3. Mise à l'échelle 1 → 3 personnes d'une quantité 0 (sel « à volonté ») : reste 0 (test RecipeScaling).
4. Réglage ustensiles / dernière cuisson corrompu : valeur par défaut, pas de plantage (tests de lecture).
5. L'IA renvoie un titre déjà connu avec accents différents : retiré (test RecipeDedup).

---

### Task 1 : Son « Suppression »
- Ajouter `itemDeleted` à `SOUND_SLOTS` / `SOUND_SLOT_LABELS` (`src/constants/Sounds.ts`), état initial dans `SoundSection`.
- `playSound('itemDeleted')` après suppression réussie : produit (`app/(tabs)/index.tsx`), recette (`MyRecipesList`), ligne de courses (`shopping.tsx`), historique (Task 7).

### Task 2 : Unités cuillères + petits restes (pur)
- `src/utils/UnitConversion.ts` : `RECIPE_UNITS = [...UNITS, 'c. à c.', 'c. à s.']`, `RecipeUnit`, `normalizeRecipeUnit(raw): RecipeUnit | null` (alias « cuillère à café », « cac », « c.à.c », « cuillère à soupe », « cas », « c.à.s »...), `convertQuantity` gère les cuillères (g : 2/6, ml : 5/15).
- `src/utils/CookPlan.ts` : `DeductionPlan.emptied: string[]` ; reste < 25 % de l'utilisé et unité ∉ {unité, pincée} ⇒ 0.
- Tests : `UnitConversion.test.ts` (2 c. à s. → 12 g, 1 c. à c. → 0,5 cl, c. à s. → unité = null) ; `CookPlan.test.ts` (500 g − 80 g = 420 ; 100 g − 80 g = 0 + emptied ; 2 œufs sur 3 → 1).

### Task 3 : Annulation de la dernière cuisson
- `src/utils/UndoPlan.ts` (pur) : `LastCook { title; cookedAt; restores: { itemId; amount }[] }`, `parseLastCook(json, now): LastCook | null` (zod, > 24 h ⇒ null), `computeRestores(lastCook, items): { item; quantity }[]` (produits disparus ignorés, plafond LIMITS.quantityMax).
- `CookingService.cookLines(lines, title)` enregistre la dernière cuisson (réglage `last_cook`) ; `getLastCook()`, `undoLastCook()` ; abonnement `subscribeLastCook(listener)` pour le bandeau.
- UI : bouton « Annuler » dans le bilan ; `UndoCookBanner` en haut de `recipes.tsx`.
- Tests : `UndoPlan.test.ts`.

### Task 4 : Migration 2 + types
- `Database.ts` migration 2 : `ALTER TABLE saved_recipes ADD COLUMN servings INTEGER NOT NULL DEFAULT 2`, `ADD COLUMN total_time_minutes INTEGER`, `CREATE TABLE recipe_history (...)`.
- Types : `GeneratedRecipe` + `servings`, `totalTimeMinutes` ; `SavedRecipe` idem ; `RecipeDraft.servingsText`, `totalTimeText`.
- Sauvegarde JSON : champs facultatifs.

### Task 5 : Mise à l'échelle des personnes (pur) + recettes enregistrées
- `src/utils/RecipeScaling.ts` : `scaleIngredients(ingredients, from, to)` (quantité × to/from, cuillères et unités arrondies au 0,5, autres à 3 décimales, 0 reste 0), `clampServings(n)` 1-12.
- `ServingsStepper` (commun) ; `MyRecipesList` affiche et cuisine les quantités recalculées ; formulaire avec « Pour X personnes » et temps total.
- Tests : `RecipeScaling.test.ts`, `RecipeValidation.test.ts` (servings, total).

### Task 6 : Génération IA paramétrable
- `RecipeRequest` : `servings`, `theme: RecipeTheme | null`, `mustUseIds: number[]` (≤ 3), `difficulty: 'simple' | 'elaborate'`, `maxPrepMinutes` (0, 15, 30, 45, 120, -1 = long).
- Réglages : `utensils` (JSON zod, liste fixe `UTENSILS`), `recipe_servings`.
- `buildRecipesPrompt(items, request, context: { utensils; avoidTitles })` : zone par produit, règles noms exacts, cuillères, priorité zones, ustensiles, titres à éviter.
- Schéma IA : `total_time_minutes` ; mapper borne 1..4320 et unités via `normalizeRecipeUnit`.
- `src/utils/RecipeDedup.ts` : `removeKnownTitles(recipes, knownTitles)`.
- UI : filtres (personnes, thème, produits imposés, temps, difficulté), `UtensilSection` dans Réglages.
- Tests : `RecipePrompt.test.ts` (contient zone, ustensiles, titres, personnes ; sans ustensiles ⇒ pas de contrainte), `RecipeDedup.test.ts`, `Settings` parse ustensiles.

### Task 7 : Historique
- `src/database/RecipeHistoryRepository.ts` : `insertMany`, `findAll`, `findRecentTitles(limit)`, `remove`, élagage à 200.
- `RecipeService.generateFromStock` : titres à éviter = historique + enregistrées, déduplication, enregistrement dans l'historique.
- Sous-onglet « Historique » : `HistoryRecipesList`.

### Task 8 : README + vérification
- README (fonctionnalités, sécurité), `npm test`, contrôle de types, relecture finale indépendante.
