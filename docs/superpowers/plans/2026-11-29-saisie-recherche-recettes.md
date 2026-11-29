# Saisie, recherche et recettes cuisinées - Plan de mise en œuvre

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal :** clavier qui ne cache plus la saisie, quantité vide par défaut, recherche inventaire,
recettes manuelles et déduction rapide / ajustée du stock.

**Architecture :** logique pure testable dans `src/utils` (recherche, rattachement), services
dans `src/services` (CookingService, RecipeService), UI dans `src/components`.

**Tech Stack :** Expo 58, React Native 0.88, expo-sqlite, zod, TypeScript strict.

**Spec :** `docs/superpowers/specs/2026-11-29-saisie-recherche-recettes-design.md`

## Global Constraints
- Code et commentaires en français ; en-tête de fichier + JSDoc sur chaque fonction.
- Pas d'emoji, icônes Ionicons uniquement.
- Aucun changement de schéma SQLite ni du format de sauvegarde (`ingredients_json` inchangé).
- Toute saisie passe par `sanitizeText` / `parseQuantity` / `normalizeUnit`.
- Pas de nouvelle dépendance (pas d'accès réseau pour npm).
- Tests : `node --test` natif + `--experimental-strip-types`, alias `@/` résolu par un hook.
  Seuls les modules sans import natif React Native sont testés ; l'UI est vérifiée sur appareil.
- Pas de commit automatique (l'utilisateur committe lui-même).

## Review Focus
1. Recherche avec espaces autour / majuscules / « oeuf » vs « Œuf » -> doit trouver (test Task 1).
2. Produit supprimé puis racheté : itemId obsolète -> rattachement par nom (test Task 3).
3. Plusieurs produits du même nom -> le plus proche de la péremption, épuisés en dernier (test Task 3).
4. Quantité vide dans l'ajustement -> ligne ignorée (pas 1) ; « 0,5 » avec virgule accepté (test Task 4).
5. Ingrédient non relié (eau, sel absent) -> signalé dans le bilan, pas d'erreur (test Task 4).

---

### Task 1 : Infrastructure de test + recherche sans accents

**Files :**
- Create : `tests/support/AliasHooks.mjs`, `tests/support/RegisterAliases.mjs`
- Create : `src/utils/TextSearch.ts`, `tests/TextSearch.test.ts`, `tests/InventoryFilters.test.ts`
- Modify : `src/utils/InventoryFilters.ts`, `package.json` (script `test`), `tsconfig.json` (exclure `tests`)

**Interfaces :**
- Produces : `normalizeForSearch(text: string): string` ; `matchesSearch(name: string, query: string): boolean`
  (query vide = vrai) ; `filterItems(items, filter, query = ''): PantryItem[]` (query non vide => ignore la zone).

- [ ] Hook : `resolve` mappe `@/x` -> `src/x.ts` (ou `.tsx`), ajoute `.ts` aux imports relatifs sans extension.
- [ ] Tests : `normalizeForSearch('  Crème Fraîche ') === 'creme fraiche'` ; `'Œuf'` -> `'oeuf'` ;
  `matchesSearch('Crème fraîche', 'CREME')` vrai ; `matchesSearch('Lait', 'beurre')` faux ;
  `filterItems([frigo:Lait, placard:Lait de coco], 'Frigo', 'lait').length === 2`.
- [ ] Lancer `npm test` -> échec (module absent).
- [ ] Implémenter (NFD + retrait `\p{Diacritic}`, `œ`->`oe`, `æ`->`ae`, minuscules, espaces compactés).
- [ ] `npm test` -> PASS.

### Task 2 : Clavier, quantité vide, sélection à la modification, barre de recherche

**Files :**
- Modify : `src/components/common/ModalSheet.tsx` (KeyboardAvoidingView, `behavior` = `padding` iOS / `height` Android)
- Modify : `src/utils/PantryDraft.ts` (`quantityText: ''`)
- Modify : `src/services/PantryValidation.ts` (texte vide => 1)
- Modify : `src/components/inventory/ItemFormModal.tsx` (placeholder « Ex : 250 », `selectTextOnFocus`)
- Create : `src/components/common/SearchBar.tsx` (icône `search`, bouton `close-circle` pour vider, maxLength 80)
- Modify : `app/(tabs)/index.tsx` (état `query`, SearchBar au-dessus des zones, message vide « Aucun résultat »)
- Test : `tests/PantryValidation.test.ts`

- [ ] Test : `validatePantryDraft(emptyDraft({ name: 'Lait' })).quantity === 1` ; `quantityText: '0,5'` -> 0.5 ; `'abc'` -> throw.
- [ ] `npm test` -> échec, implémenter, `npm test` -> PASS.

### Task 3 : Rattachement ingrédient -> produit

**Files :** Create `src/utils/IngredientMatching.ts`, `tests/IngredientMatching.test.ts`

**Interfaces :**
- Produces : `findPantryMatch(ingredient: RecipeIngredient, items: PantryItem[]): PantryItem | null`

- [ ] Tests : itemId existant -> ce produit ; itemId absent + nom « creme fraiche » vs « Crème fraîche » -> trouvé ;
  deux « Lait » (péremption 05/12 et 01/12) -> celui du 01/12 ; « Lait » épuisé + « Lait » en stock -> en stock ;
  aucun -> null.
- [ ] Implémenter (priorité : itemId, puis nom normalisé égal ; tri en stock d'abord, puis date la plus proche, sans date en dernier).
- [ ] `npm test` -> PASS.

### Task 4 : CookingService (déduction)

**Files :**
- Create : `src/utils/CookPlan.ts` (pur, testable), `src/services/CookingService.ts`, `tests/CookPlan.test.ts`
- Modify : `src/services/RecipeService.ts` (retirer `cookRecipe` / `CookResult`), `src/components/recipes/RecipeGenerator.tsx`

**Interfaces :**
- Produces (`CookPlan.ts`) :
  `interface CookLine { name: string; quantityText: string; unit: string; itemId: number | null }`
  `buildCookLines(ingredients: RecipeIngredient[], items: PantryItem[]): CookLine[]` (itemId = match ou null)
  `computeDeductions(lines: CookLine[], items: PantryItem[]): { updates: { item: PantryItem; remaining: number }[]; unlinked: string[]; incompatible: string[] }`
  (ligne quantité vide ou 0 => ignorée ; permanents ignorés ; deux lignes sur le même produit s'additionnent)
- Produces (`CookingService.ts`) : `interface CookResult { updatedCount; depleted: PantryItem[]; unlinked: string[]; incompatible: string[] }`
  `cookIngredients(ingredients: RecipeIngredient[]): Promise<CookResult>` (rapide) ;
  `cookLines(lines: CookLine[]): Promise<CookResult>` (ajusté) ; `loadCookLines(ingredients): Promise<CookLine[]>`.
- [ ] Tests : 200 g sur 500 g -> 300 ; 0,3 kg sur 500 g -> 200 ; 2 unités sur « 1 unité » -> 0 ;
  « g » sur produit en « unité » -> incompatible ; itemId null -> unlinked ; deux lignes 100 g même produit -> 300 restant.
- [ ] `npm test` -> échec, implémenter, `npm test` -> PASS.
- [ ] Déplacer `showCookSummary` dans `src/components/recipes/CookSummary.ts` (bilan + « Ajouter aux courses »).

### Task 5 : Recettes manuelles (service + dépôt)

**Files :**
- Modify : `src/database/RecipeRepository.ts` (`update(id, input)` en requête préparée, `existsByTitle(title, excludeId?)`)
- Create : `src/services/RecipeValidation.ts`, `tests/RecipeValidation.test.ts`
- Modify : `src/services/RecipeService.ts` (`createRecipe(draft)`, `updateRecipe(id, draft)`)
- Modify : `src/types/Recipe.ts` (`RecipeDraft { title; prepTimeText; ingredients: IngredientDraft[]; steps: string[] }`,
  `IngredientDraft { name; quantityText; unit; itemId: number | null }`)

**Interfaces :** `validateRecipeDraft(draft: RecipeDraft): SavedRecipeInput` (throw ValidationError).
- [ ] Tests : titre vide -> throw ; sans étape ni ingrédient -> throw ; étapes vides retirées ; ingrédient sans nom retiré ;
  quantité vide -> 0 (affichée sans dose) ; unité « grammes » -> « g » ; unité inconnue -> « unité » ;
  titre de 300 caractères tronqué à 80 ; temps « abc » -> null.
- [ ] `npm test` -> échec, implémenter, `npm test` -> PASS.
- [ ] Titre déjà pris par une autre recette -> ValidationError « Une recette porte déjà ce nom. ».

### Task 6 : UI recettes

**Files :**
- Create : `src/components/recipes/CookActions.tsx` (boutons « Cuisiné (rapide) » icône `flash-outline`, « Cuisiné (ajuster) » icône `options-outline`)
- Create : `src/components/recipes/CookAdjustModal.tsx` (ModalSheet ; ligne : nom, produit relié via `InventoryPicker`, quantité, unité, retirer ; « Ajouter un ingrédient » ; « Déduire »)
- Create : `src/components/recipes/InventoryPicker.tsx` (liste filtrable par `SearchBar` + `matchesSearch`)
- Create : `src/components/recipes/RecipeFormModal.tsx` + `IngredientEditorRow.tsx` + `StepEditorRow.tsx`
- Modify : `RecipeCard.tsx`, `RecipeGenerator.tsx`, `FavoriteRecipesList.tsx` (renommé `MyRecipesList.tsx`), `app/(tabs)/recipes.tsx` (onglet « Mes recettes »)
- [ ] Rapide : confirmation puis `cookIngredients` puis bilan. Ajuster : `loadCookLines` -> modale -> `cookLines`.
- [ ] Recette générée : état « Stock mis à jour » conservé après cuisson.
- [ ] Vérification manuelle sur appareil (liste en fin de plan).

### Task 7 : README + vérification finale
- [ ] README : nouvelles fonctions, arborescence, `npm test`, section Sécurité (validation recettes).
- [ ] `npm test` complet -> PASS ; relecture typage à la main (pas de `tsc` sans node_modules).

## Vérification manuelle sur appareil
1. Ajout manuel : le champ Nom puis Quantité restent visibles clavier ouvert.
2. Quantité vide -> enregistré à 1 ; modification : toucher la quantité la sélectionne.
3. Recherche « creme » trouve « Crème fraîche » quel que soit le filtre de zone.
4. Créer une recette, la modifier, Cuisiné (rapide), puis Cuisiné (ajuster) en changeant une dose.
