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
| **Recettes** | Sous-onglet **Générer** : 3 recettes IA à partir du stock, avec Anti-Gaspi, nombre de personnes (1 à 12, dernier choix mémorisé), thème (Viande, Poisson, Légumes, Végétarien, Féculents), jusqu'à 5 **produits imposés avec leur quantité** (prioritaires sur tous les autres filtres sauf les ustensiles ; quantité pré-remplie avec tout le stock, jamais plus que le stock, vide = libre ; une recette qui en oublie un est écartée), temps actif maximum, **marinade longue** (4 h à 48 h) et **cuisson longue** (2 h à 8 h) combinables, difficulté (Simple ou Élaborée) et envie libre. L'IA privilégie le Frigo (Congélateur en dernier), reprend les noms exacts de ton inventaire (« Curry rouge »), donne les épices en cuillères et n'utilise que les ustensiles cochés. Elle ne repropose jamais une recette déjà cuisinée ou enregistrée (une recette générée mais jamais cuisinée peut revenir). Chaque recette affiche ses temps : actif, marinade, cuisson, total. Sous-onglet **Mes recettes** : recettes sauvegardées et créées à la main, adaptables au nombre de personnes. Sous-onglet **Historique** : les 200 dernières recettes **cuisinées**, avec les doses réellement utilisées (recuisiner une recette met juste sa date à jour). Sur chaque recette : « Cuisiné (rapide) » ou « Cuisiné (ajuster) », et la dernière cuisson peut être annulée pendant 24 h. |
| **Courses** | Bouton « Ajouter » : nouveau produit, ou **depuis l'inventaire** (plusieurs produits cochés, épuisés en premier, recherche sans accents, quantité et unité modifiables pour chacun, produits déjà à acheter cachés). Aussi depuis l'icône panier d'un article épuisé, cases à cocher, et « Ranger » : les produits cochés passent dans l'inventaire. |
| **Réglages** | Clé API (saisie masquée, test, suppression ; l'app choisit automatiquement le meilleur modèle Gemini gratuit, un « flash » plutôt qu'un « flash-lite », et le met à jour à chaque lancement, sauf si tu choisis un modèle à la main), rappels à 9h00 deux jours avant la date, ustensiles de cuisine à cocher, sons personnels choisis sur le téléphone pour 4 moments (recette lancée, recette cuisinée, produit ajouté, suppression ; silence par défaut), export et import JSON avec fusion sans doublon. |

## Widget et tablette

- **Widget « Frigapp - Péremptions »** : appui long sur l'écran d'accueil Android, puis *Widgets*, puis *Frigapp*. Il affiche le nombre de produits à utiliser vite (périmés ou dans 3 jours) et les 3 plus urgents. Un appui ouvre l'app. Il se met à jour après chaque changement du stock dans l'app, et toutes les 30 minutes au minimum. Attention : les noms de produits sont visibles sur ton écran d'accueil.
- **Tablette** : l'écran peut tourner (le téléphone reste en portrait). En largeur suffisante (840 dp), deux colonnes : Inventaire (liste, et formulaire à droite), Générer (filtres, et recettes à droite), Mes recettes et Historique (liste, et détail à droite). Courses, Réglages et Scanner restent sur une colonne centrée. Les fenêtres deviennent des boîtes centrées.
- **Partager une recette** : bouton de partage sur chaque recette (générée, enregistrée ou de l'historique). Le texte complet part par SMS, WhatsApp, e-mail...

## Technologies

- React Native avec **Expo SDK 58**, TypeScript strict, Expo Router (onglets)
- `expo-sqlite` (base locale), `expo-secure-store` (clé API chiffrée)
- `expo-camera` (codes-barres et photos), `expo-notifications` (rappels locaux)
- `expo-file-system`, `expo-sharing`, `expo-document-picker` (sauvegarde)
- `@react-native-community/datetimepicker` (calendrier natif Android)
- `expo-audio` (lecture des sons personnels)
- `expo-screen-orientation` (portrait sur téléphone, rotation libre sur tablette)
- `react-native-android-widget` (widget d'écran d'accueil)
- `zod` (validation des réponses IA et des fichiers importés)
- API publique Open Food Facts, API Google Gemini (appels `fetch` directs)
- Compilation de l'APK sur le PC (script PowerShell + caches Gradle), publication automatique en Release GitHub

## Arborescence

```
Frigapp/
├── index.ts                          Point d'entrée : Expo Router et gestionnaire du widget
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
│   │   ├── Database.ts               Connexion unique, application des migrations
│   │   ├── Migrations.ts             Schéma versionné (v2 : personnes, historique ; v3 : marinade, cuisson)
│   │   ├── RecipeHistoryRepository.ts Historique des recettes cuisinées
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
│   ├── widget/                       Widget d'écran d'accueil (apparence, rafraîchissement, tâche Android)
│   ├── hooks/                        useTheme, useFocusData, useApiKey, useCooking, usePantryItems...
│   ├── types/                        Pantry, Recipe, Shopping
│   ├── utils/                        Dates, nettoyage, conversions, recherche, calcul de déduction...
│   └── constants/                    Catégories, unités, couleurs, configuration
├── assets/                           Icônes de l'app (principale, adaptative, monochrome, notification)
├── tests/                            Tests automatiques (node --test) de la logique pure
├── docs/superpowers/                 Conception et plan des évolutions
├── scripts/
│   ├── BuildApk.ps1                  Compile l'APK (npm run apk)
│   ├── CreateSigningKey.ps1          Crée la clé de signature, une seule fois (npm run signing:create)
│   ├── AndroidTools.ps1              Fonctions partagées (Java, SDK Android)
│   ├── VersionBump.mjs               Augmente la version dans app.json
│   └── GenerateIcons.py              Régénère les icônes aux couleurs du thème
├── .github/workflows/release-apk.yml Publie la Release GitHub quand un APK est pushé dans release/
├── plugins/                          Plugin Expo : signature avec ta clé personnelle
├── release/                          Dernier APK compilé (Frigapp-X.Y.Z.apk), versionné
├── app.json  ·  package.json  ·  tsconfig.json  ·  .gitignore
└── README.md
```

**Principe :** les écrans (`app/`) appellent des composants et des services. Les services valident les données, puis appellent les repositories, seuls autorisés à écrire en SQL.

## Modèle de données (`pantry.db`)

- `pantry_items` : inventaire. Les zones, unités et booléens sont protégés par des contraintes `CHECK`.
- `saved_recipes` : recettes enregistrées (nombre de personnes 1 à 12, temps actif et total, ingrédients et étapes en JSON).
- `recipe_history` : recettes cuisinées (200 dernières), pour ne pas les reproposer.
- `shopping_items` : liste de courses (lien facultatif vers l'article d'origine).
- `app_settings` : réglages non sensibles (rappels, modèle IA, sons, ustensiles, personnes par défaut, dernière cuisson annulable).

Le schéma évolue par migrations numérotées (`src/database/Migrations.ts`), appliquées automatiquement au démarrage sans perte de données.

## Installation (sur ton PC)

Prérequis : Node.js 22 LTS et Git. Pour compiler l'APK, installe aussi Android Studio (voir plus bas).

```bash
cd Frigapp
npm install                 # installe Expo SDK 58
npm run setup:deps          # installe les autres dépendances aux versions compatibles avec le SDK
npm run typecheck           # vérifie le typage TypeScript
npm run doctor              # vérifie la cohérence du projet Expo
```

`npm run setup:deps` utilise `expo install`, qui choisit automatiquement les versions compatibles et les enregistre dans `package.json`. Ces deux fichiers doivent ensuite être versionnés : `package.json` **et** `package-lock.json`.

## Sons personnels

**Installation (une fois)** : les sons utilisent `expo-audio`, une librairie native.
```powershell
npx expo install expo-audio
npm run apk -- -Clean
```

**Utilisation** : dans l'app, Réglages > Sons. Pour chaque moment, choisis un fichier sur ton téléphone, puis Écouter ou Retirer :

| Moment | Quand le son se joue |
|---|---|
| Recette lancée | Appui sur « Générer », création d'une recette, sauvegarde d'une recette IA |
| Recette cuisinée | Après « Cuisiné (rapide) » ou « Cuisiné (ajuster) » |
| Produit ajouté | Ajout manuel, scan de code-barres, ajout groupé après photo (un seul son), « Ranger » des courses |
| Suppression | Suppression d'un produit, d'une recette, d'une ligne de courses ou d'une recette de l'historique |

Formats : mp3, wav, ogg ou m4a, 2 Mo maximum, coupé après 5 secondes. Sans son choisi, le moment est silencieux. Les sons restent sur le téléphone : ils ne sont ni dans le dépôt ni dans la sauvegarde JSON.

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

## Compiler et publier l'APK (sur ton PC Windows)

Tout se fait sur le PC : le premier build prend 10 à 20 minutes, les suivants **1 à 3 minutes** grâce aux caches. GitHub ne compile plus rien : il publie seulement la Release en quelques secondes.

**Prérequis (une seule fois) :**
1. **Android Studio** installé, avec dans *SDK Manager* un *Android SDK Platform* et les *Build-Tools*. Le script trouve tout seul Java et le SDK : aucune variable d'environnement à régler.
2. **Chemins longs** : la compilation C++ de React Native crée des chemins de plus de 260 caractères.
   - Dans PowerShell **en administrateur**, puis redémarre le PC :
     ```powershell
     New-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1 -PropertyType DWORD -Force
     ```
   - Dans Android Studio > Settings > Android SDK > onglet *SDK Tools*, coche *Show Package Details* et installe une version récente de **CMake (3.31 ou plus)**. Son outil `ninja` (1.12 ou plus) gère les chemins longs, et le script la choisit tout seul.
3. **Créer ta clé de signature** :
   ```powershell
   npm run signing:create
   ```
   La clé et son mot de passe sont rangés dans `%USERPROFILE%\.frigapp\`, hors du dépôt et réservés à ton compte Windows. **Sauvegarde ce dossier et le mot de passe** (clé USB, gestionnaire de mots de passe) : sans eux, l'app installée ne pourra plus être mise à jour.
4. **Passage de l'ancien APK au nouveau (une seule fois)** : l'ancienne version était signée avec la clé de debug, Android refusera donc la mise à jour. Dans l'app : Réglages, **Exporter** la sauvegarde. Désinstalle l'app, installe le nouvel APK, puis Réglages, **Importer**.

**À chaque nouvelle version :**
```powershell
npm run apk
git add -A
git commit -m "Version 1.0.x"
git push
```
`npm run apk` augmente la version (`1.0.4` vers `1.0.5`, et le `versionCode` Android), compile, puis dépose `release\Frigapp-1.0.5.apk` à la place de l'ancien. Le push déclenche `.github/workflows/release-apk.yml`, qui crée la Release **v1.0.5** avec l'APK et son empreinte SHA-256. Sur le téléphone, ouvre la page *Releases* du dépôt, télécharge l'APK et installe-le par-dessus l'ancien.

- Si le build échoue, la version n'est pas augmentée.
- Après l'ajout d'une librairie native ou d'un plugin dans `app.json` : `npm run apk -- -Clean` (régénère tout le dossier `android\`, donc build plus long).
- Place le projet dans un dossier court hors de `Documents` et de OneDrive, par exemple `C:\dev\Frigapp`. Sinon, la protection anti-ransomware de Windows peut bloquer npm, et les chemins trop longs peuvent faire échouer la compilation C++. Le script prévient si l'emplacement est risqué.
- Si une préparation du projet Android échoue, le build suivant le régénère entièrement, sans avoir besoin de `-Clean`.
- L'APK cible les téléphones récents (arm64).
- Chaque APK pushé (30 à 60 Mo) reste dans l'historique Git. Le dépôt grossit donc à chaque version.

## Exemples d'utilisation

- **Ajouter un yaourt** : Scanner, mode code-barres, puis vise le code. La fiche est pré-remplie : choisis la zone, la quantité et la date, puis Enregistrer.
- **Après les courses** : Scanner, mode photo, puis photographie le ticket. Décoche les erreurs, corrige les noms et valide. Renseigne ensuite les dates dans l'inventaire.
- **Ce soir, quoi cuisiner ?** : Recettes IA, Anti-Gaspi activé, 30 min, « Végétarien », puis Générer. Une fois le plat préparé, appuie sur « Cuisiné (rapide) » : le stock est mis à jour, et les produits épuisés peuvent être ajoutés aux courses.
- **Ma recette perso** : Recettes, Mes recettes, Nouvelle recette. Ajoute les ingrédients « Depuis l'inventaire » (ils sont reliés à tes produits) ou en « Ingrédient libre ». Après l'avoir cuisinée avec 300 g de pâtes au lieu de 250 g : « Cuisiné (ajuster) », change la dose, puis « Déduire du stock ».
- **Plat mijoté pour 6** : Générer, 6 personnes, thème Viande, produit imposé « Joue de bœuf » avec 1,2 kg, marinade longue et cuisson longue, Élaborée. Après la cuisson, si tu t'es trompé de recette : « Annuler » dans le bandeau en haut de l'écran Recettes.
- **Préparer les courses** : Courses, Ajouter, Depuis l'inventaire. Coche le beurre et le lait (les épuisés sont en haut), ajuste les quantités, puis Ajouter. Après les courses, coche-les et « Ranger » : ce sont les mêmes produits de l'inventaire qui sont réapprovisionnés.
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
| Sons personnels | Format vérifié sur le contenu réel du fichier (un fichier renommé en .mp3 est refusé), taille limitée à 2 Mo avant toute lecture, nom de fichier fixé par l'app (le nom choisi n'est jamais réutilisé), copie dans le stockage privé de l'app, lecture coupée après 5 secondes. |
| Images distantes | Seules les URL HTTPS d'Open Food Facts sont acceptées. |
| Messages d'erreur | Seuls des messages rédigés pour l'utilisateur sont affichés. Les détails techniques ne sont journalisés qu'en mode développement. |
| Requêtes bloquées | Délai maximum sur chaque appel réseau (15 s, 90 s pour l'IA). |
| Déduction du stock | Calcul en transaction (tout ou rien), stock relu au moment de valider, jamais sous zéro, articles permanents jamais déduits, unités incompatibles signalées au lieu d'être devinées. Un reste de 25 % ou moins de la dose est retiré (jamais pour les produits à l'unité). Cuillères converties : c. à c. = 2 g ou 5 ml, c. à s. = 6 g ou 15 ml. Annulation : quantités retirées rajoutées au stock actuel et historique rétabli (entrée retirée ou date précédente remise), une seule fois, 24 h maximum, produits supprimés ignorés. |
| Génération IA | Thème, ustensiles et difficulté choisis dans des listes fixes (aucun texte libre ajouté au message, hors « envie » bornée à 200 caractères). Titres déjà vus nettoyés, limités à 150 et envoyés en JSON. Réponse validée et unités normalisées ; les poids sont demandés en g et les volumes en ml, et une erreur d'unité évidente (« 500 kg » pour 1 kg en stock) est corrigée en 500 g, tout dépassement du stock étant ramené au stock disponible ; une recette au titre déjà connu est retirée. |
| Sécurité alimentaire | Les produits déjà périmés ne sont jamais proposés à l'IA pour une recette. |
| Sauvegarde Android | `allowBackup: false` : la base n'est pas copiée par la sauvegarde système. L'export JSON est volontaire. |
| Permissions | Uniquement la caméra et les notifications. Le micro est explicitement bloqué. `expo-audio` est configuré sans micro (`recordAudioAndroid: false`) ni lecture en arrière-plan (pas de service ni de permission supplémentaire). |
| Secrets dans Git | `.gitignore` exclut `.env`, keystores (`*.jks`, `*.keystore`), certificats et APK. |
| Signature de l'APK | Clé personnelle RSA 4096 créée sur le PC (`npm run signing:create`), stockée dans `%USERPROFILE%\.frigapp\` avec des droits réservés à ton compte, jamais dans le dépôt. Le mot de passe est saisi masqué et transmis à `keytool` par une variable d'environnement temporaire. Sans clé, le build release échoue au lieu de signer avec la clé de debug publique : personne ne peut publier une fausse mise à jour acceptée par ton téléphone. |
| Publication | Le workflow ne se déclenche que sur un push dans `main` (jamais sur une pull request d'un inconnu). Droits en lecture seule par défaut, écriture uniquement pour la Release. Le nom de l'APK est vérifié (`Frigapp-X.Y.Z.apk`) avant de servir de tag, une version déjà publiée est refusée, et l'empreinte SHA-256 est affichée dans la Release pour contrôler le fichier téléchargé. |

À savoir : l'offre gratuite de Gemini a des quotas, et selon Google, les données envoyées à l'offre gratuite peuvent servir à améliorer ses produits. N'envoie pas de photos contenant des informations personnelles (carte de fidélité nominative, adresse...).
