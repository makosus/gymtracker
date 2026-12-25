// Livre de recettes. Les nutriments ne sont jamais écrits ici : ils sont calculés depuis les ingrédients.

export type RecipeKind = 'breakfast' | 'main' | 'salad' | 'soup' | 'snack'

export interface RecipeIngredient {
  id: string
  /** Grammes pour toute la recette (nombre de portions = servings). */
  g: number
  optional?: boolean
}

export interface Recipe {
  id: string
  name: string
  emoji: string
  kind: RecipeKind
  minutes: number
  servings: number
  ingredients: RecipeIngredient[]
  steps: string[]
  generated?: boolean
}

export const KIND_LABELS: Record<RecipeKind, string> = {
  breakfast: 'Petit-déj',
  main: 'Plats',
  salad: 'Salades',
  soup: 'Soupes',
  snack: 'Collations',
}

/** "poulet:350 persil:5?" → liste d'ingrédients ("?" = facultatif). */
function parse(list: string): RecipeIngredient[] {
  return list.trim().split(/\s+/).map(tok => {
    const optional = tok.endsWith('?')
    const [id, g] = tok.replace('?', '').split(':')
    return { id, g: Number(g), ...(optional ? { optional } : {}) }
  })
}

function r(
  id: string, name: string, emoji: string, kind: RecipeKind, minutes: number, servings: number,
  list: string, steps: string[],
): Recipe {
  return { id, name, emoji, kind, minutes, servings, ingredients: parse(list), steps }
}

export const RECIPES: Recipe[] = [
  // ── Petit-déjeuner ───────────────────────────────────────────────────────
  r('porridge-pomme', 'Porridge pomme, noix et cannelle', '🥣', 'breakfast', 10, 1,
    'flocons-avoine:50 lait:200 pomme:150 noix:15 cannelle:1 miel:5?',
    ['Coupe la pomme en petits dés.', 'Fais chauffer le lait, les flocons, la moitié de la pomme et la cannelle 5 min à feu doux en remuant.', 'Verse dans un bol, ajoute le reste de pomme, les noix et le miel.']),
  r('overnight-oats', 'Overnight oats myrtilles et chia', '🫐', 'breakfast', 5, 1,
    'flocons-avoine:50 yaourt:125 lait:100 chia:10 myrtilles:80 amandes:10?',
    ['Mélange les flocons, le yaourt, le lait et les graines de chia dans un bocal.', 'Laisse une nuit au frigo.', 'Le matin, ajoute les myrtilles et les amandes concassées.']),
  r('omelette-champi', 'Omelette champignons et épinards', '🍳', 'breakfast', 12, 1,
    'oeuf:165 champignons:100 epinards:50 emmental:15 huile-olive:5 ciboulette:3? poivre:1',
    ['Fais dorer les champignons émincés 5 min dans l’huile.', 'Ajoute les épinards et laisse-les tomber 1 min.', 'Verse les œufs battus, parsème d’emmental et cuis 3 min à feu moyen.', 'Plie en deux et sers avec la ciboulette.']),
  r('toast-avocat', 'Toasts avocat et œufs mollets', '🥑', 'breakfast', 12, 1,
    'pain:70 avocat:70 oeuf:110 citron:10 paprika:1 roquette:20?',
    ['Cuis les œufs 6 min dans l’eau bouillante, puis passe-les sous l’eau froide.', 'Écrase l’avocat avec le citron et du poivre.', 'Fais griller le pain, étale l’avocat, pose les œufs coupés en deux et le paprika.']),
  r('bowl-framboise', 'Bol protéiné fromage blanc et framboises', '🍓', 'breakfast', 5, 1,
    'fromage-blanc:250 framboises:100 flocons-avoine:30 amandes:15 miel:5?',
    ['Verse le fromage blanc dans un bol.', 'Ajoute les flocons, les framboises et les amandes concassées.', 'Termine avec un filet de miel.']),
  r('smoothie-vert', 'Smoothie banane, épinards, cacahuète', '🥤', 'breakfast', 5, 1,
    'banane:120 epinards:40 lait:250 beurre-cacahuete:15 flocons-avoine:20',
    ['Mets tout dans le blender.', 'Mixe 1 min, jusqu’à ce que ce soit bien lisse.', 'Bois-le tout de suite, il est meilleur frais.']),
  r('pancakes-banane', 'Pancakes banane et avoine', '🥞', 'breakfast', 15, 2,
    'banane:240 oeuf:110 flocons-avoine:80 lait:50 cannelle:1 huile-colza:5 framboises:100?',
    ['Mixe les bananes, les œufs, les flocons, le lait et la cannelle.', 'Laisse reposer 5 min.', 'Cuis des petites louches de pâte 2 min par face dans une poêle à peine huilée.', 'Sers avec les framboises.']),

  // ── Plats ────────────────────────────────────────────────────────────────
  r('poulet-patate-douce', 'Poulet au four, patate douce et brocoli', '🍗', 'main', 40, 2,
    'poulet:320 patate-douce:400 brocoli:300 ail:8 huile-olive:15 paprika:3 poivre:1',
    ['Préchauffe le four à 200 °C.', 'Coupe la patate douce en cubes, mélange avec la moitié de l’huile et le paprika. Enfourne 15 min.', 'Ajoute le poulet et le brocoli avec le reste d’huile et l’ail.', 'Remets 20 min, jusqu’à ce que le poulet soit bien cuit à cœur.']),
  r('bowl-poulet-riz', 'Bol poulet, riz et avocat', '🍚', 'main', 25, 1,
    'poulet:150 riz:70 avocat:70 concombre:80 mais:50 sauce-soja:10 huile-olive:5 sesame:4?',
    ['Cuis le riz.', 'Fais dorer le poulet en lamelles 8 min dans l’huile, puis ajoute la sauce soja.', 'Dresse le riz, le poulet, l’avocat, le concombre et le maïs. Parsème de sésame.']),
  r('saumon-quinoa', 'Saumon, quinoa et asperges', '🐟', 'main', 25, 1,
    'saumon:140 quinoa:60 asperges:150 citron:15 huile-olive:5 ail:4',
    ['Rince et cuis le quinoa 12 min.', 'Poêle les asperges 6 min avec l’huile et l’ail.', 'Cuis le saumon 4 min côté peau, puis 2 min de l’autre côté.', 'Arrose de citron et sers.']),
  r('cabillaud-papillote', 'Cabillaud en papillote et boulgour', '🐠', 'main', 30, 2,
    'cabillaud:300 courgette:300 tomate:240 oignon:80 boulgour:120 huile-olive:15 citron:20 basilic:5?',
    ['Préchauffe le four à 190 °C et cuis le boulgour.', 'Répartis les légumes en fines tranches sur deux feuilles de papier cuisson.', 'Pose le poisson dessus, ajoute l’huile et le citron, puis ferme les papillotes.', 'Enfourne 18 min et sers avec le basilic.']),
  r('chili-veggie', 'Chili aux haricots rouges', '🌶️', 'main', 35, 3,
    'haricots-rouges:400 mais:120 poivron:160 oignon:110 coulis:400 riz:180 ail:8 cumin:4 paprika:4 huile-olive:10',
    ['Fais revenir l’oignon, le poivron et l’ail 5 min dans l’huile.', 'Ajoute les épices, puis les tomates, les haricots et le maïs.', 'Laisse mijoter 20 min à feu doux.', 'Sers avec le riz.']),
  r('curry-pois-chiches', 'Curry de pois chiches et épinards', '🍛', 'main', 30, 2,
    'pois-chiches:300 epinards:200 lait-coco:100 coulis:200 oignon:110 riz:120 ail:8 gingembre:10? curry:6 huile-olive:5',
    ['Fais revenir l’oignon, l’ail et le gingembre avec le curry.', 'Ajoute les tomates, le lait de coco et les pois chiches. Laisse mijoter 15 min.', 'Ajoute les épinards 2 min avant la fin.', 'Sers avec le riz.']),
  r('dahl-corail', 'Dahl de lentilles corail', '🥘', 'main', 30, 2,
    'lentilles-corail:150 carotte:160 oignon:110 coulis:150 lait-coco:80 ail:8 gingembre:10? curcuma:2 cumin:3 huile-olive:8 coriandre:5?',
    ['Fais revenir l’oignon, l’ail, le gingembre et les épices.', 'Ajoute les carottes en dés, les lentilles rincées, les tomates et 500 ml d’eau.', 'Cuis 20 min en remuant de temps en temps.', 'Termine avec le lait de coco et la coriandre.']),
  r('wok-dinde', 'Wok de dinde aux légumes croquants', '🥢', 'main', 20, 2,
    'dinde:300 poivron:160 brocoli:200 carotte:160 vermicelle:120 sauce-soja:25 ail:8 gingembre:10? huile-colza:10',
    ['Réhydrate les vermicelles selon le paquet.', 'Saisis la dinde en lamelles 5 min à feu vif, puis réserve-la.', 'Fais sauter les légumes 6 min avec l’ail et le gingembre.', 'Remets la dinde, ajoute les vermicelles et la sauce soja. Mélange 1 min.']),
  r('pates-courgette-ricotta', 'Pâtes courgette, ricotta et citron', '🍝', 'main', 20, 2,
    'pates:160 courgette:400 ricotta:120 parmesan:20 citron:20 ail:4 huile-olive:10 basilic:5?',
    ['Cuis les pâtes et garde un peu d’eau de cuisson.', 'Poêle les courgettes râpées avec l’ail 6 min.', 'Mélange avec la ricotta, le citron et un peu d’eau de cuisson.', 'Ajoute les pâtes, le parmesan et le basilic.']),
  r('pates-thon', 'Pâtes au thon et à la tomate', '🍝', 'main', 15, 2,
    'pates:160 thon:200 coulis:300 oignon:80 ail:4 huile-olive:10 capres:10? basilic:5?',
    ['Cuis les pâtes.', 'Fais revenir l’oignon et l’ail, puis ajoute les tomates. Laisse réduire 8 min.', 'Ajoute le thon émietté et les câpres.', 'Mélange avec les pâtes.']),
  r('boeuf-poivron-quinoa', 'Bœuf haché, poivrons et quinoa', '🥩', 'main', 25, 2,
    'boeuf-hache:300 poivron:320 oignon:110 coulis:200 quinoa:120 paprika:3 cumin:3 huile-olive:5',
    ['Cuis le quinoa.', 'Fais revenir l’oignon et les poivrons 6 min dans l’huile.', 'Ajoute la viande et les épices, et cuis-la complètement.', 'Verse les tomates, laisse mijoter 8 min et sers sur le quinoa.']),
  r('shakshuka', 'Shakshuka', '🍳', 'main', 25, 2,
    'oeuf:220 coulis:400 poivron:160 oignon:110 ail:8 cumin:3 paprika:3 huile-olive:10 pain:140 feta:40? persil:5?',
    ['Fais revenir l’oignon et le poivron 8 min, puis ajoute l’ail et les épices.', 'Verse les tomates et laisse mijoter 8 min.', 'Creuse 4 puits, casse les œufs dedans et couvre 6 min.', 'Parsème de feta et de persil. Sers avec le pain.']),
  r('gratin-chou-fleur', 'Gratin léger de chou-fleur au jambon', '🥦', 'main', 40, 2,
    'chou-fleur:700 jambon:160 fromage-blanc:200 oeuf:55 emmental:50 moutarde:10 poivre:1',
    ['Préchauffe le four à 200 °C.', 'Cuis le chou-fleur 10 min à la vapeur.', 'Mélange le fromage blanc, l’œuf et la moutarde.', 'Dispose le chou-fleur et le jambon, nappe de sauce, couvre d’emmental et enfourne 20 min.']),
  r('ratatouille-oeufs', 'Ratatouille aux œufs', '🍆', 'main', 45, 3,
    'aubergine:250 courgette:300 poivron:160 tomate:480 oignon:110 ail:8 huile-olive:25 oeuf:330 basilic:5?',
    ['Coupe tous les légumes en dés.', 'Fais revenir l’oignon et le poivron, puis l’aubergine et la courgette 10 min.', 'Ajoute les tomates et l’ail. Couvre 20 min.', 'Casse les œufs sur les légumes et couvre 5 min.']),
  r('boulettes-boeuf', 'Boulettes de bœuf à la tomate et courgettes', '🧆', 'main', 30, 2,
    'boeuf-hache:300 flocons-avoine:30 oeuf:55 oignon:80 coulis:350 courgette:400 ail:8 huile-olive:10 persil:5?',
    ['Mélange la viande, les flocons, l’œuf, la moitié de l’oignon et le persil. Forme 12 boulettes.', 'Fais-les dorer 6 min dans l’huile, puis réserve-les.', 'Fais revenir le reste d’oignon, l’ail et les courgettes, puis ajoute les tomates.', 'Remets les boulettes et laisse mijoter 12 min.']),
  r('brochettes-poulet', 'Poulet mariné au yaourt et boulgour', '🍢', 'main', 30, 2,
    'poulet:320 yaourt:125 citron:20 ail:8 paprika:3 cumin:3 boulgour:120 tomate:240 concombre:200 huile-olive:10 menthe:5?',
    ['Mélange le yaourt, le citron, l’ail et les épices. Laisse mariner le poulet au moins 15 min.', 'Cuis le boulgour, puis mélange-le avec la tomate, le concombre, l’huile et la menthe.', 'Grille le poulet 10 à 12 min, jusqu’à ce qu’il soit cuit à cœur.']),
  r('tofu-cacahuete', 'Tofu sauté, sauce cacahuète', '🥜', 'main', 25, 2,
    'tofu:300 brocoli:250 carotte:160 riz:120 beurre-cacahuete:30 sauce-soja:20 ail:8 gingembre:10? huile-colza:5',
    ['Cuis le riz.', 'Fais dorer le tofu en cubes 8 min, puis réserve-le.', 'Fais sauter les légumes 6 min avec l’ail et le gingembre.', 'Délaye le beurre de cacahuète avec la sauce soja et 4 c. à soupe d’eau, puis mélange le tout.']),
  r('buddha-bowl', 'Buddha bowl patate douce et pois chiches', '🥗', 'main', 35, 1,
    'patate-douce:200 pois-chiches:130 roquette:40 avocat:60 tahin:15 citron:15 paprika:2 huile-olive:5',
    ['Préchauffe le four à 200 °C.', 'Rôtis la patate douce et les pois chiches 25 min avec l’huile et le paprika.', 'Mélange le tahin, le citron et un peu d’eau.', 'Dresse sur la roquette avec l’avocat et la sauce.']),
  r('crevettes-ail', 'Crevettes à l’ail, courgettes et riz', '🦐', 'main', 20, 2,
    'crevettes:300 courgette:400 tomate:240 riz:140 ail:12 citron:20 huile-olive:15 persil:5?',
    ['Cuis le riz.', 'Fais revenir les courgettes 6 min dans l’huile.', 'Ajoute l’ail, les tomates et les crevettes. Cuis 4 min, jusqu’à ce qu’elles soient roses.', 'Termine avec le citron et le persil.']),
  r('sardines-toast', 'Tartines de sardines et tomates', '🥫', 'main', 10, 1,
    'sardines:100 tomate:200 pain:70 oignon:20 citron:10 moutarde:5 persil:3?',
    ['Fais griller le pain.', 'Écrase les sardines avec le citron et la moutarde.', 'Tartine et garnis de tomates, d’oignon et de persil.']),
  r('wrap-poulet', 'Wraps poulet et crudités', '🌯', 'main', 15, 1,
    'tortilla:120 poulet:120 salade:40 tomate:80 concombre:60 yaourt-grec:40 moutarde:5 huile-olive:3',
    ['Cuis le poulet en lamelles 8 min.', 'Mélange le yaourt et la moutarde, puis étale sur les galettes.', 'Garnis de crudités et de poulet, puis roule bien serré.']),
  r('truite-fenouil', 'Truite au four, fenouil et pommes de terre', '🐟', 'main', 45, 2,
    'truite:280 pomme-de-terre:450 fenouil:300 citron:20 ail:8 huile-olive:15',
    ['Préchauffe le four à 200 °C.', 'Rôtis les pommes de terre et le fenouil en tranches 25 min avec l’huile et l’ail.', 'Pose la truite et le citron dessus, puis enfourne 12 min.']),
  r('riz-saute', 'Riz sauté aux œufs et petits pois', '🍳', 'main', 15, 2,
    'riz:140 oeuf:220 petits-pois:200 carotte:160 oignon:80 sauce-soja:20 huile-colza:10',
    ['Cuis le riz et laisse-le refroidir (celui de la veille est parfait).', 'Fais sauter l’oignon, les carottes en petits dés et les petits pois 6 min.', 'Pousse les légumes sur le côté et brouille les œufs.', 'Ajoute le riz et la sauce soja, puis fais sauter 3 min.']),
  r('porc-lentilles', 'Filet mignon, lentilles et carottes', '🐖', 'main', 35, 2,
    'porc:280 lentilles:300 carotte:240 oignon:110 moutarde:15 huile-olive:10 ail:4',
    ['Coupe le porc en médaillons et fais-les dorer 3 min par face. Réserve-les.', 'Fais revenir l’oignon et les carottes 8 min avec un fond d’eau.', 'Ajoute les lentilles, l’ail et la moutarde.', 'Remets le porc et couvre 8 min.']),

  // ── Salades ──────────────────────────────────────────────────────────────
  r('salade-lentilles', 'Salade de lentilles, betterave et feta', '🥗', 'salad', 10, 2,
    'lentilles:300 betterave:200 feta:60 oignon:40 noix:20? huile-olive:12 vinaigre:10 moutarde:5',
    ['Prépare la vinaigrette avec l’huile, le vinaigre et la moutarde.', 'Mélange les lentilles, la betterave en dés et l’oignon émincé.', 'Ajoute la feta et les noix.']),
  r('salade-pois-chiches', 'Salade de pois chiches à la grecque', '🥗', 'salad', 10, 2,
    'pois-chiches:300 concombre:250 tomate:240 oignon:40 feta:60 olives:30? huile-olive:12 citron:20 menthe:5?',
    ['Rince les pois chiches.', 'Coupe les légumes en dés.', 'Mélange le tout avec l’huile, le citron et la menthe.']),
  r('cesar-legere', 'César légère au poulet', '🥗', 'salad', 20, 1,
    'poulet:140 salade:120 pain:35 parmesan:15 yaourt-grec:50 citron:10 moutarde:5 ail:2',
    ['Fais griller le poulet, puis tranche-le.', 'Fais dorer le pain en croûtons à la poêle, sans matière grasse.', 'Mélange le yaourt, le citron, la moutarde et l’ail.', 'Assemble avec la salade et le parmesan.']),
  r('salade-quinoa-crevettes', 'Salade de quinoa, crevettes et mangue', '🥭', 'salad', 20, 2,
    'quinoa:120 crevettes:220 mangue:200 avocat:70 concombre:150 citron:25 huile-olive:8 coriandre:5?',
    ['Cuis le quinoa et laisse-le refroidir.', 'Poêle les crevettes 3 min.', 'Mélange avec la mangue, l’avocat et le concombre en dés.', 'Assaisonne avec le citron, l’huile et la coriandre.']),
  r('coleslaw', 'Coleslaw léger chou rouge et pomme', '🥬', 'salad', 15, 2,
    'chou-rouge:250 carotte:160 pomme:150 yaourt-grec:80 noix:20 moutarde:8 citron:15',
    ['Émince le chou, râpe les carottes et la pomme.', 'Mélange le yaourt, la moutarde et le citron.', 'Assemble et ajoute les noix concassées.']),
  r('salade-pates-thon', 'Salade de pâtes, thon et haricots verts', '🥗', 'salad', 20, 2,
    'pates:140 thon:200 haricots-verts:250 tomate:240 olives:30? huile-olive:12 vinaigre:8 basilic:5?',
    ['Cuis les pâtes, et les haricots verts 8 min dans la même eau.', 'Rafraîchis-les sous l’eau froide.', 'Mélange avec le thon, les tomates, les olives et la vinaigrette.']),

  // ── Soupes ───────────────────────────────────────────────────────────────
  r('soupe-potiron', 'Velouté de potiron et carottes', '🎃', 'soup', 30, 3,
    'potiron:700 carotte:240 oignon:110 ail:4 gingembre:8? huile-olive:10 creme:45?',
    ['Fais revenir l’oignon et l’ail dans l’huile.', 'Ajoute les légumes en dés et couvre d’eau.', 'Cuis 20 min, puis mixe.', 'Ajoute la crème au moment de servir.']),
  r('veloute-brocoli', 'Velouté de brocoli et épinards', '🥦', 'soup', 25, 2,
    'brocoli:400 epinards:100 pomme-de-terre:200 oignon:80 ail:4 huile-olive:8 parmesan:15?',
    ['Fais revenir l’oignon et l’ail.', 'Ajoute la pomme de terre et le brocoli, couvre d’eau et cuis 15 min.', 'Ajoute les épinards 1 min, puis mixe.', 'Sers avec le parmesan.']),
  r('soupe-corail', 'Soupe de lentilles corail à la tomate', '🍲', 'soup', 30, 3,
    'lentilles-corail:200 carotte:160 oignon:110 coulis:400 ail:8 cumin:4 citron:15 huile-olive:10',
    ['Fais revenir l’oignon, l’ail et le cumin.', 'Ajoute les carottes, les lentilles rincées, les tomates et 800 ml d’eau.', 'Cuis 20 min, puis mixe grossièrement.', 'Termine avec le citron.']),
  r('soupe-poireau', 'Soupe poireaux et pommes de terre', '🍲', 'soup', 35, 3,
    'poireau:500 pomme-de-terre:450 oignon:80 huile-olive:10 creme:45? ciboulette:5?',
    ['Fais suer les poireaux et l’oignon 8 min dans l’huile.', 'Ajoute les pommes de terre et couvre d’eau.', 'Cuis 20 min, puis mixe.', 'Ajoute la crème et la ciboulette.']),

  // ── Collations ───────────────────────────────────────────────────────────
  r('houmous-crudites', 'Houmous maison et crudités', '🥕', 'snack', 10, 3,
    'pois-chiches:240 tahin:30 citron:25 ail:4 huile-olive:10 cumin:2 carotte:240 concombre:200',
    ['Mixe les pois chiches, le tahin, le citron, l’ail, l’huile et le cumin.', 'Ajoute un peu d’eau froide pour l’assouplir.', 'Sers avec les légumes en bâtonnets.']),
  r('yaourt-noix', 'Yaourt grec, noix et myrtilles', '🫐', 'snack', 3, 1,
    'yaourt-grec:150 myrtilles:80 noix:15 miel:5?',
    ['Verse le yaourt dans un bol.', 'Ajoute les myrtilles, les noix et le miel.']),
  r('pomme-cacahuete', 'Pomme et beurre de cacahuète', '🍎', 'snack', 2, 1,
    'pomme:150 beurre-cacahuete:20 cannelle:1?',
    ['Coupe la pomme en quartiers.', 'Trempe-les dans le beurre de cacahuète et ajoute la cannelle.']),
  r('energy-balls', 'Boules d’énergie avoine et cacahuète', '🍫', 'snack', 15, 5,
    'flocons-avoine:100 beurre-cacahuete:70 miel:35 chocolat-noir:25 chia:10',
    ['Mélange tous les ingrédients, avec le chocolat haché.', 'Laisse 15 min au frigo.', 'Forme 10 boules (2 par portion). Elles se gardent 5 jours au frais.']),
  r('pudding-chia', 'Pudding de chia à la mangue', '🥭', 'snack', 5, 2,
    'chia:40 lait-soja:300 mangue:200 miel:8?',
    ['Mélange le chia, la boisson au soja et le miel.', 'Remue encore après 10 min, puis laisse 3 h au frigo.', 'Ajoute la mangue en dés.']),
]
