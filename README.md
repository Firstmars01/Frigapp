# Frigapp

Application Android personnelle de gestion d'inventaire alimentaire (frigo, congélateur, placards, épices) avec génération de recettes anti-gaspi par IA.

- Stockage 100 % local (SQLite), aucun serveur, coût de fonctionnement : 0 €.
- IA en mode **BYOK** (« Bring Your Own Key ») : chaque utilisateur saisit sa propre clé Google Gemini gratuite au premier démarrage.
- L'inventaire, le scan de codes-barres, la liste de courses et les rappels fonctionnent sans IA.

## Fonctionnalités

| Onglet | Contenu |
|---|---|
| **Inventaire** | Recherche par nom (toutes zones, sans tenir compte des accents ni des majuscules), filtres (Tous, Urgents J-3, Frigo, Congélateur, Placard, Épices & Condiments), badges de péremption rouge/orange/vert, boutons + / -, édition, suppression, ajout manuel avec calendrier et option « article permanent » (quantité vide = 1, la fenêtre remonte au-dessus du clavier). Les articles épuisés restent grisés (« À racheter ») avec un bouton panier. |
| **Scanner** | Mode code-barres (Open Food Facts, sans IA) avec formulaire de confirmation. Mode photo ticket ou frigo (Gemini Vision) avec liste de validation à cocher avant un ajout groupé. Les dates de péremption sont toujours saisies à la main. |
| **Recettes** | Sous-onglet **Générer** : 3 recettes IA à partir du stock (Anti-Gaspi, temps maximum, envie libre), bouton « Sauvegarder ». Les recettes générées restent affichées tant que l'app est ouverte, même en changeant d'onglet : seule une nouvelle génération les remplace. Sous-onglet **Mes recettes** : recettes sauvegardées et recettes créées à la main (création, modification, suppression). Sur chaque recette : « Cuisiné (rapide) » déduit les doses de la recette, « Cuisiné (ajuster) » permet de corriger les doses, retirer ou ajouter un ingrédient et changer le produit relié, sans modifier la recette. |
| **Courses** | Ajout manuel ou depuis un article épuisé, cases à cocher, et « Ranger » : les produits cochés passent dans l'inventaire. |
| **Réglages** | Clé API (saisie masquée, test, suppression, choix du modèle), rappels à 9h00 deux jours avant la date, export et import JSON avec fusion sans doublon. |

## Technologies

- React Native avec **Expo SDK 58**, TypeScript strict, Expo Router (onglets)
- `expo-sqlite` (base locale), `expo-secure-store` (clé API chiffrée)
- `expo-camera` (codes-barres et photos), `expo-notifications` (rappels locaux)
- `expo-file-system`, `expo-sharing`, `expo-document-picker` (sauvegarde)
- `@react-native-community/datetimepicker` (calendrier natif Android)
- `zod` (validation des réponses IA et des fichiers importés)
- API publique Open Food Facts, API Google Gemini (appels `fetch` directs)
- GitHub Actions pour compiler l'APK

## Arborescence

```
Frigapp/
├── app/                              Écrans (Expo Router)
│   ├── _layout.tsx                   Initialisation (base, notifications), thème
│   ├── onboarding.tsx                Saisie de la clé API au démarrage
│   └── (tabs)/
│       ├── _layout.tsx               Barre d'onglets, redirection vers l'accueil
│       ├── index.tsx                 Inventaire
│       ├── scanner.tsx               Scanner (code-barres / photo IA)
│       ├── recipes.tsx               Recettes (Générer / Mes recettes)
│       ├── shopping.tsx              Liste de courses
│       └── settings.tsx              Réglages
├── src/
│   ├── components/                   Interface réutilisable
│   │   ├── common/                   Boutons, pastilles, champs, modale, sections...
│   │   ├── inventory/                Ligne d'article, badge, +/-, formulaire, filtres
│   │   ├── scanner/                  Caméra code-barres, capture photo, validation IA
│   │   ├── recipes/                  Générateur, fiche, Mes recettes, formulaire, fenêtre « ajuster »
│   │   ├── shopping/                 Ligne de courses, formulaire
│   │   └── settings/                 Clé API, notifications, sauvegarde
│   ├── database/                     Accès aux données (requêtes préparées)
│   │   ├── Database.ts               Connexion unique + migrations versionnées
│   │   ├── PantryRepository.ts
│   │   ├── RecipeRepository.ts
│   │   ├── ShoppingRepository.ts
│   │   └── SettingsRepository.ts
│   ├── services/                     Logique métier
│   │   ├── gemini/                   Client HTTP, consignes, validation, service IA
│   │   ├── backup/                   Format, fusion et export/import JSON
│   │   ├── ApiKeyStore.ts            Clé API dans SecureStore
│   │   ├── InventoryService.ts       Ajout, modification, quantité, suppression
│   │   ├── RecipeService.ts          Génération, sauvegarde, création / modification
│   │   ├── RecipeValidation.ts       Validation du formulaire de recette
│   │   ├── CookingService.ts         Déduction du stock après cuisson (rapide / ajustée)
│   │   ├── ShoppingService.ts        Liste de courses
│   │   ├── NotificationService.ts    Rappels de péremption
│   │   ├── OpenFoodFactsService.ts   Recherche par code-barres
│   │   ├── PantryValidation.ts       Validation des formulaires
│   │   └── OnboardingState.ts        Choix « Plus tard » (session)
│   ├── hooks/                        useTheme, useFocusData, useApiKey, useCooking, usePantryItems...
│   ├── types/                        Pantry, Recipe, Shopping
│   ├── utils/                        Dates, nettoyage, conversions, recherche, calcul de déduction...
│   └── constants/                    Catégories, unités, couleurs, configuration
├── assets/                           Icônes de l'app (principale, adaptative, monochrome, notification)
├── tests/                            Tests automatiques (node --test) de la logique pure
├── docs/superpowers/                 Conception et plan des évolutions
├── scripts/GenerateIcons.py          Régénère les icônes aux couleurs du thème
├── .github/workflows/android-apk.yml Compilation de l'APK sur GitHub (livré à la racine, à déplacer)
├── app.json  ·  package.json  ·  tsconfig.json  ·  .gitignore
└── README.md
```

**Principe :** les écrans (`app/`) appellent des composants et des services. Les services valident les données, puis appellent les repositories, seuls autorisés à écrire en SQL.

## Modèle de données (`pantry.db`)

- `pantry_items` : inventaire. Les zones, unités et booléens sont protégés par des contraintes `CHECK`.
- `saved_recipes` : recettes favorites (ingrédients et étapes en JSON).
- `shopping_items` : liste de courses (lien facultatif vers l'article d'origine).
- `app_settings` : réglages non sensibles (rappels activés, modèle IA choisi).

## Installation (sur ton PC)

Prérequis : Node.js 22 LTS et Git. Pour tester directement sur ton téléphone, installe aussi Android Studio ou utilise l'APK généré par GitHub.

```bash
cd Frigapp
npm install                 # installe Expo SDK 58
npm run setup:deps          # installe les autres dépendances aux versions compatibles avec le SDK
npm run typecheck           # vérifie le typage TypeScript
npm run doctor              # vérifie la cohérence du projet Expo
```

`npm run setup:deps` utilise `expo install`, qui choisit automatiquement les versions compatibles et les enregistre dans `package.json`. Ces deux fichiers doivent ensuite être versionnés : `package.json` **et** `package-lock.json`.

## Tests automatiques

Les règles de calcul (recherche, rattachement des ingrédients, déduction du stock, validation) sont testées sans téléphone ni dépendance supplémentaire (Node 22.6 ou plus) :

```bash
npm test
```

## Lancement (développement)

```bash
npx expo run:android        # compile et lance sur un téléphone branché en USB (débogage USB activé) ou un émulateur
```

Expo Go n'est pas recommandé : certaines fonctions (notifications) y sont limitées.

## Obtenir la clé API Gemini (gratuite)

1. Va sur **https://aistudio.google.com/apikey**. Le bouton « Obtenir une clé gratuite » de l'app ouvre aussi cette page.
2. Connecte-toi avec ton compte Google, puis accepte les conditions d'utilisation la première fois.
3. Clique sur **« Create API key »**. Si Google te demande un projet, laisse-le en créer un par défaut.
4. **Copie la clé** : elle commence par `AQ.` (nouveau format Google) ou `AIza` (ancien format). Les deux sont acceptés.
5. Dans Frigapp, colle-la sur l'écran d'accueil ou dans **Réglages > Clé API**, puis appuie sur **« Tester et enregistrer »**.

Aucune carte bancaire n'est demandée. Tant que la facturation n'est pas activée sur le projet Google, tu restes sur l'offre gratuite, avec des quotas journaliers.

**Bonnes pratiques :**
- Ne partage jamais la clé et ne la mets dans aucun fichier du projet (ni code, ni `.env`, ni Git). L'app la stocke chiffrée sur le téléphone.
- Si tu penses qu'elle a fuité, supprime-la sur la même page et crée-en une nouvelle.

**En cas de message « offre gratuite non disponible dans ta région » ou « quota atteint »** : va dans **Réglages > Tester la clé API** et choisis un autre modèle dans la liste.

## Générer l'APK avec GitHub

0. Une seule fois : déplace `android-apk.yml` (à la racine) vers `.github/workflows/android-apk.yml`. Sous Windows (PowerShell, dans le dossier du projet) :
   ```powershell
   New-Item -ItemType Directory -Force .github\workflows | Out-Null
   Move-Item android-apk.yml .github\workflows\android-apk.yml
   ```
1. Crée un dépôt **privé** sur GitHub, puis pousse le projet :
   ```bash
   git init
   git add .
   git commit -m "Frigapp : version initiale"
   git branch -M main
   git remote add origin https://github.com/<ton-compte>/frigapp.git
   git push -u origin main
   ```
2. Sur GitHub : onglet **Actions**, puis **Build APK Android**, puis **Run workflow**.
3. Après environ 15 à 25 minutes, télécharge l'artefact **frigapp-apk** (un zip qui contient l'APK).
4. Pour une version publiée : `git tag v1.0.0 && git push origin v1.0.0`. L'APK est alors joint à une Release.
5. Sur le téléphone : ouvre l'APK et autorise l'installation depuis cette source.

L'APK est compilé pour les téléphones récents (arm64). Pour un très vieux téléphone 32 bits, retire `-PreactNativeArchitectures=arm64-v8a` du workflow.

## Compiler l'APK sur ton PC (Windows)

Plus rapide que GitHub à partir du deuxième build : le premier prend 10 à 20 minutes, les suivants 1 à 3 minutes, car Gradle garde un cache.

**Prérequis (une seule fois) :**
1. **Android Studio** : installe-le, puis va dans *SDK Manager* et coche *Android SDK Platform* et *Android SDK Build-Tools*. Le JDK 17 est fourni avec.
2. **Variables d'environnement Windows** :
   - `ANDROID_HOME` = `C:\Users\<toi>\AppData\Local\Android\Sdk`
   - `JAVA_HOME` = `C:\Program Files\Android\Android Studio\jbr`
   - ajoute `%ANDROID_HOME%\platform-tools` au `Path`.
3. Rouvre l'invite de commandes pour que ces variables soient prises en compte.

**Compiler l'APK :**
```bash
npx expo prebuild --platform android --clean
cd android
gradlew.bat assembleRelease -PreactNativeArchitectures=arm64-v8a
```
L'APK est créé dans `android\app\build\outputs\apk\release\app-release.apk`.

**Plus simple pour tester :** avec le téléphone branché en USB et le débogage USB activé, une seule commande compile et installe directement :
```bash
npx expo run:android --variant release
```

**Piège fréquent sous Windows :** si le build échoue avec une erreur CMake ou « path too long », c'est la longueur du chemin du projet. Copie alors le projet dans un dossier court, par exemple `C:\dev\frigapp`.

Le dossier `android\` généré est exclu de Git (`.gitignore`) : il est recréé à chaque `prebuild`.

## Exemples d'utilisation

- **Ajouter un yaourt** : Scanner, mode code-barres, puis vise le code. La fiche est pré-remplie : choisis la zone, la quantité et la date, puis Enregistrer.
- **Après les courses** : Scanner, mode photo, puis photographie le ticket. Décoche les erreurs, corrige les noms et valide. Renseigne ensuite les dates dans l'inventaire.
- **Ce soir, quoi cuisiner ?** : Recettes IA, Anti-Gaspi activé, 30 min, « Végétarien », puis Générer. Une fois le plat préparé, appuie sur « Cuisiné (rapide) » : le stock est mis à jour, et les produits épuisés peuvent être ajoutés aux courses.
- **Ma recette perso** : Recettes, Mes recettes, Nouvelle recette. Ajoute les ingrédients « Depuis l'inventaire » (ils sont reliés à tes produits) ou en « Ingrédient libre ». Après l'avoir cuisinée avec 300 g de pâtes au lieu de 250 g : « Cuisiné (ajuster) », change la dose, puis « Déduire du stock ».
- **Retrouver un produit** : Inventaire, tape « creme » dans la recherche : « Crème fraîche » apparaît, quelle que soit sa zone.
- **Changer de téléphone** : Réglages, Exporter (envoie le fichier sur Drive par exemple). Sur le nouveau téléphone : Réglages, Importer.
- **Quota IA atteint** : Réglages, Tester la clé API, puis choisis un autre modèle dans la liste.

## Sécurité

| Risque | Protection mise en place |
|---|---|
| Fuite de la clé API | Aucune clé dans le code ni dans un `.env`. La clé est saisie par l'utilisateur et stockée chiffrée avec `expo-secure-store` (Android Keystore). Elle est envoyée dans l'en-tête `x-goog-api-key`, jamais dans l'URL, ce qui évite les fuites dans les journaux. Elle n'est jamais affichée, journalisée ni exportée. |
| Clé invalide enregistrée | La clé est testée (liste des modèles) **avant** d'être enregistrée. Son format est vérifié. |
| Injection SQL | Toutes les requêtes sont préparées (paramètres `?`). Le seul SQL construit dynamiquement utilise des constantes du code. Des contraintes `CHECK` protègent zones, unités et quantités. |
| Entrées utilisateur | Nettoyage (caractères de contrôle, espaces), longueurs maximales, quantités bornées, dates ISO vérifiées, codes-barres limités à 8-14 chiffres. Recettes manuelles : titre obligatoire et unique (sans tenir compte des accents ni des majuscules), 60 ingrédients et 40 étapes maximum, unités ramenées à la liste connue, numéro de produit relié vérifié. |
| Réponses de l'IA non fiables | Mode JSON imposé avec schéma, puis validation `zod`. Les catégories et unités sont normalisées. Les recettes qui utilisent un ingrédient absent du stock sont rejetées, et un `item_id` inconnu n'est jamais déstocké. |
| Injection de consignes (prompt injection) | Les consignes demandent d'ignorer toute instruction écrite sur la photo ou dans le champ « envie ». Ce champ est limité à 200 caractères, et la réponse est validée quoi qu'il arrive. |
| Fichier d'import piégé | Limite de 5 Mo et de 10 000 lignes, JSON vérifié, schéma strict, revalidation de chaque champ, import en transaction (tout ou rien). Les identifiants d'un autre téléphone ne sont pas réutilisés. |
| Images distantes | Seules les URL HTTPS d'Open Food Facts sont acceptées. |
| Messages d'erreur | Seuls des messages rédigés pour l'utilisateur sont affichés. Les détails techniques ne sont journalisés qu'en mode développement. |
| Requêtes bloquées | Délai maximum sur chaque appel réseau (15 s, 90 s pour l'IA). |
| Déduction du stock | Calcul en transaction (tout ou rien), stock relu au moment de valider, jamais sous zéro, articles permanents jamais déduits, unités incompatibles signalées au lieu d'être devinées. |
| Sécurité alimentaire | Les produits déjà périmés ne sont jamais proposés à l'IA pour une recette. |
| Sauvegarde Android | `allowBackup: false` : la base n'est pas copiée par la sauvegarde système. L'export JSON est volontaire. |
| Permissions | Uniquement la caméra et les notifications. Le micro est explicitement bloqué. |
| Secrets dans Git | `.gitignore` exclut `.env`, keystores (`*.jks`, `*.keystore`), certificats et APK. |
| Signature de l'APK | Le workflow signe l'APK avec la clé de debug standard d'Android. Cela suffit pour un usage personnel, mais **ne distribue pas cet APK publiquement** et garde le dépôt privé. Pour une diffusion, crée ta propre clé de signature et stocke-la dans les *Secrets* GitHub. |
| CI/CD | Le workflow a des droits en lecture seule par défaut (écriture uniquement pour la Release), et `npm ci` installe exactement les versions figées. |

À savoir : l'offre gratuite de Gemini a des quotas, et selon Google, les données envoyées à l'offre gratuite peuvent servir à améliorer ses produits. N'envoie pas de photos contenant des informations personnelles (carte de fidélité nominative, adresse...).
