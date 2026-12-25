// Catalogue d'ingrédients du frigo, chacun relié à un code Ciqual (ANSES) pour les valeurs nutritionnelles.

export type IngCat = 'protein' | 'veg' | 'fruit' | 'carb' | 'dairy' | 'nuts' | 'pantry'
export type Flag = 'meat' | 'fish' | 'egg' | 'dairy' | 'gluten' | 'nuts' | 'honey'

export interface Ingredient {
  id: string
  name: string
  emoji: string
  cat: IngCat
  /** Code Ciqual de l'aliment utilisé pour le calcul. */
  ciqual: string
  /** Placard de base : on suppose que tu l'as toujours (huile, sel, épices…). */
  staple?: boolean
  /** Remplaçable par n'importe quel ingrédient du même groupe (ex. poulet ↔ dinde). */
  sub?: string
  flags?: Flag[]
  /** Rôles utiles au générateur d'idées. */
  roles?: ('protein' | 'carb' | 'veg' | 'leaf' | 'fruit' | 'dairy' | 'cheese' | 'nuts' | 'grain' | 'legume' | 'fat')[]
  /** Quantité par portion (g) pour le générateur. */
  pg?: number
  /** Unité comptable (œuf, gousse…). */
  unit?: { one: string; many: string; g: number }
}

const CAT_PG: Record<IngCat, number> = { protein: 130, veg: 150, fruit: 120, carb: 70, dairy: 125, nuts: 20, pantry: 10 }

function ing(
  id: string, name: string, emoji: string, cat: IngCat, ciqual: string,
  extra: Partial<Omit<Ingredient, 'id' | 'name' | 'emoji' | 'cat' | 'ciqual'>> = {},
): Ingredient {
  return { id, name, emoji, cat, ciqual, pg: CAT_PG[cat], ...extra }
}

export const INGREDIENTS: Ingredient[] = [
  // ── Viandes, poissons, œufs, protéines végétales ─────────────────────────
  ing('poulet', 'Blanc de poulet', '🍗', 'protein', '36017', { sub: 'volaille', flags: ['meat'], roles: ['protein'] }),
  ing('dinde', 'Escalope de dinde', '🦃', 'protein', '36304', { sub: 'volaille', flags: ['meat'], roles: ['protein'] }),
  ing('boeuf-hache', 'Steak haché 5 % MG', '🥩', 'protein', '6250', { flags: ['meat'], roles: ['protein'] }),
  ing('porc', 'Filet mignon de porc', '🐖', 'protein', '28204', { flags: ['meat'], roles: ['protein'] }),
  ing('jambon', 'Jambon blanc', '🍖', 'protein', '28910', { flags: ['meat'], roles: ['protein'], pg: 80 }),
  ing('lardons', 'Lardons', '🥓', 'protein', '28501', { flags: ['meat'], roles: ['protein'], pg: 50 }),
  ing('saumon', 'Pavé de saumon', '🐟', 'protein', '26036', { sub: 'poisson-gras', flags: ['fish'], roles: ['protein'] }),
  ing('truite', 'Truite', '🐟', 'protein', '27008', { sub: 'poisson-gras', flags: ['fish'], roles: ['protein'] }),
  ing('cabillaud', 'Cabillaud', '🐠', 'protein', '26043', { sub: 'poisson-blanc', flags: ['fish'], roles: ['protein'] }),
  ing('merlu', 'Merlu', '🐠', 'protein', '26044', { sub: 'poisson-blanc', flags: ['fish'], roles: ['protein'] }),
  ing('thon', 'Thon au naturel (boîte)', '🥫', 'protein', '26039', { sub: 'poisson-conserve', flags: ['fish'], roles: ['protein'], pg: 100 }),
  ing('sardines', 'Sardines (boîte)', '🥫', 'protein', '26040', { sub: 'poisson-conserve', flags: ['fish'], roles: ['protein'], pg: 100 }),
  ing('crevettes', 'Crevettes', '🦐', 'protein', '10059', { flags: ['fish'], roles: ['protein'] }),
  ing('oeuf', 'Œufs', '🥚', 'protein', '22000', { flags: ['egg'], roles: ['protein'], pg: 110, unit: { one: 'œuf', many: 'œufs', g: 55 } }),
  ing('tofu', 'Tofu nature', '🧈', 'protein', '20904', { sub: 'proteine-veg', roles: ['protein'], pg: 120 }),
  ing('tempeh', 'Tempeh', '🌱', 'protein', '20917', { sub: 'proteine-veg', roles: ['protein'], pg: 100 }),
  ing('seitan', 'Seitan', '🌾', 'protein', '25598', { sub: 'proteine-veg', flags: ['gluten'], roles: ['protein'], pg: 100 }),

  // ── Légumes ──────────────────────────────────────────────────────────────
  ing('tomate', 'Tomates', '🍅', 'veg', '20047', { roles: ['veg'], unit: { one: 'tomate', many: 'tomates', g: 120 } }),
  ing('carotte', 'Carottes', '🥕', 'veg', '20009', { roles: ['veg'], unit: { one: 'carotte', many: 'carottes', g: 80 } }),
  ing('courgette', 'Courgettes', '🥒', 'veg', '20020', { roles: ['veg'], unit: { one: 'courgette', many: 'courgettes', g: 200 } }),
  ing('aubergine', 'Aubergine', '🍆', 'veg', '20053', { roles: ['veg'], unit: { one: 'aubergine', many: 'aubergines', g: 250 } }),
  ing('poivron', 'Poivron rouge', '🫑', 'veg', '20087', { roles: ['veg'], unit: { one: 'poivron', many: 'poivrons', g: 160 } }),
  ing('oignon', 'Oignons', '🧅', 'veg', '20034', { roles: ['veg'], pg: 80, unit: { one: 'oignon', many: 'oignons', g: 110 } }),
  ing('ail', 'Ail', '🧄', 'veg', '11000', { roles: [], pg: 4, unit: { one: 'gousse d’ail', many: 'gousses d’ail', g: 4 } }),
  ing('echalote', 'Échalote', '🧅', 'veg', '20097', { pg: 25, unit: { one: 'échalote', many: 'échalotes', g: 25 } }),
  ing('brocoli', 'Brocoli', '🥦', 'veg', '20057', { roles: ['veg'] }),
  ing('epinards', 'Épinards', '🥬', 'veg', '20059', { roles: ['veg', 'leaf'], pg: 100 }),
  ing('champignons', 'Champignons de Paris', '🍄', 'veg', '20056', { roles: ['veg'] }),
  ing('concombre', 'Concombre', '🥒', 'veg', '20019', { roles: ['veg'] }),
  ing('salade', 'Salade verte', '🥬', 'veg', '25604', { roles: ['veg', 'leaf'], pg: 80 }),
  ing('roquette', 'Roquette', '🌿', 'veg', '20217', { roles: ['veg', 'leaf'], pg: 50 }),
  ing('mache', 'Mâche', '🌿', 'veg', '20099', { roles: ['veg', 'leaf'], pg: 50 }),
  ing('chou-fleur', 'Chou-fleur', '🥦', 'veg', '20016', { roles: ['veg'] }),
  ing('haricots-verts', 'Haricots verts', '🫛', 'veg', '20061', { roles: ['veg'] }),
  ing('petits-pois', 'Petits pois', '🫛', 'veg', '20037', { roles: ['veg'], pg: 100 }),
  ing('mais', 'Maïs doux', '🌽', 'veg', '20066', { roles: ['veg'], pg: 60 }),
  ing('avocat', 'Avocat', '🥑', 'veg', '13004', { roles: ['fat'], pg: 70, unit: { one: 'avocat', many: 'avocats', g: 140 } }),
  ing('poireau', 'Poireaux', '🌱', 'veg', '20039', { roles: ['veg'] }),
  ing('potiron', 'Potiron / courge', '🎃', 'veg', '20044', { roles: ['veg'], pg: 200 }),
  ing('betterave', 'Betterave cuite', '🟣', 'veg', '20003', { roles: ['veg'] }),
  ing('radis', 'Radis', '🌸', 'veg', '20045', { roles: ['veg'], pg: 60 }),
  ing('celeri', 'Céleri branche', '🌿', 'veg', '20023', { roles: ['veg'], pg: 80 }),
  ing('chou-rouge', 'Chou rouge', '🟣', 'veg', '20014', { roles: ['veg'] }),
  ing('pak-choi', 'Pak-choï', '🥬', 'veg', '20167', { roles: ['veg', 'leaf'] }),
  ing('asperges', 'Asperges vertes', '🌿', 'veg', '20279', { roles: ['veg'] }),
  ing('fenouil', 'Fenouil', '🌿', 'veg', '20028', { roles: ['veg'] }),
  ing('gingembre', 'Gingembre frais', '🫚', 'veg', '11074', { pg: 8 }),

  // ── Fruits ───────────────────────────────────────────────────────────────
  ing('pomme', 'Pommes', '🍎', 'fruit', '13039', { roles: ['fruit'], unit: { one: 'pomme', many: 'pommes', g: 150 } }),
  ing('banane', 'Bananes', '🍌', 'fruit', '13005', { roles: ['fruit'], unit: { one: 'banane', many: 'bananes', g: 120 } }),
  ing('orange', 'Oranges', '🍊', 'fruit', '13034', { roles: ['fruit'], unit: { one: 'orange', many: 'oranges', g: 150 } }),
  ing('citron', 'Citron', '🍋', 'fruit', '13009', { pg: 20 }),
  ing('kiwi', 'Kiwis', '🥝', 'fruit', '13021', { roles: ['fruit'], unit: { one: 'kiwi', many: 'kiwis', g: 75 } }),
  ing('fraises', 'Fraises', '🍓', 'fruit', '13014', { roles: ['fruit'] }),
  ing('framboises', 'Framboises', '🍓', 'fruit', '13015', { roles: ['fruit'], pg: 100 }),
  ing('myrtilles', 'Myrtilles', '🫐', 'fruit', '13028', { roles: ['fruit'], pg: 80 }),
  ing('mangue', 'Mangue', '🥭', 'fruit', '13025', { roles: ['fruit'] }),
  ing('poire', 'Poires', '🍐', 'fruit', '13107', { roles: ['fruit'], unit: { one: 'poire', many: 'poires', g: 160 } }),

  // ── Féculents & légumineuses ─────────────────────────────────────────────
  ing('riz', 'Riz blanc (cru)', '🍚', 'carb', '9100', { roles: ['carb', 'grain'] }),
  ing('pates', 'Pâtes (crues)', '🍝', 'carb', '9810', { flags: ['gluten'], roles: ['carb', 'grain'], pg: 80 }),
  ing('quinoa', 'Quinoa (cru)', '🌾', 'carb', '9340', { roles: ['carb', 'grain'] }),
  ing('boulgour', 'Boulgour (cru)', '🌾', 'carb', '9690', { flags: ['gluten'], roles: ['carb', 'grain'] }),
  ing('semoule', 'Semoule (crue)', '🌾', 'carb', '9610', { flags: ['gluten'], roles: ['carb', 'grain'] }),
  ing('vermicelle', 'Vermicelles de riz (secs)', '🍜', 'carb', '9900', { roles: ['carb', 'grain'], pg: 60 }),
  ing('flocons-avoine', 'Flocons d’avoine', '🥣', 'carb', '9311', { flags: ['gluten'], pg: 50 }),
  ing('pomme-de-terre', 'Pommes de terre', '🥔', 'carb', '4008', { roles: ['carb'], pg: 250, unit: { one: 'pomme de terre', many: 'pommes de terre', g: 150 } }),
  ing('patate-douce', 'Patate douce', '🍠', 'carb', '4101', { roles: ['carb'], pg: 200, unit: { one: 'patate douce', many: 'patates douces', g: 200 } }),
  ing('pain', 'Pain complet', '🍞', 'carb', '7110', { flags: ['gluten'], pg: 70, unit: { one: 'tranche', many: 'tranches', g: 35 } }),
  ing('tortilla', 'Galettes de blé (wraps)', '🌯', 'carb', '7815', { flags: ['gluten'], pg: 120, unit: { one: 'galette', many: 'galettes', g: 60 } }),
  ing('lentilles', 'Lentilles vertes (cuites)', '🫘', 'carb', '20587', { sub: 'legumineuse-cuite', roles: ['legume', 'protein', 'carb'], pg: 150 }),
  ing('pois-chiches', 'Pois chiches (boîte)', '🫘', 'carb', '20532', { sub: 'legumineuse-cuite', roles: ['legume', 'protein', 'carb'], pg: 150 }),
  ing('haricots-rouges', 'Haricots rouges (boîte)', '🫘', 'carb', '20524', { sub: 'legumineuse-cuite', roles: ['legume', 'protein', 'carb'], pg: 150 }),
  ing('haricots-blancs', 'Haricots blancs (boîte)', '🫘', 'carb', '20511', { sub: 'legumineuse-cuite', roles: ['legume', 'protein', 'carb'], pg: 150 }),
  ing('lentilles-corail', 'Lentilles corail (sèches)', '🫘', 'carb', '20535', { roles: ['legume', 'protein', 'carb'], pg: 70 }),

  // ── Produits laitiers ────────────────────────────────────────────────────
  ing('lait', 'Lait demi-écrémé', '🥛', 'dairy', '19041', { flags: ['dairy'], roles: ['dairy'], pg: 200 }),
  ing('yaourt', 'Yaourt nature', '🥛', 'dairy', '19593', { sub: 'yaourt', flags: ['dairy'], roles: ['dairy'] }),
  ing('yaourt-grec', 'Yaourt grec', '🥛', 'dairy', '19860', { sub: 'yaourt', flags: ['dairy'], roles: ['dairy'] }),
  ing('fromage-blanc', 'Fromage blanc 0 %', '🥛', 'dairy', '19644', { sub: 'yaourt', flags: ['dairy'], roles: ['dairy'], pg: 150 }),
  ing('feta', 'Feta', '🧀', 'dairy', '12066', { flags: ['dairy'], roles: ['cheese'], pg: 40 }),
  ing('mozzarella', 'Mozzarella', '🧀', 'dairy', '19590', { flags: ['dairy'], roles: ['cheese'], pg: 60 }),
  ing('parmesan', 'Parmesan', '🧀', 'dairy', '12120', { flags: ['dairy'], roles: ['cheese'], pg: 15 }),
  ing('emmental', 'Emmental râpé', '🧀', 'dairy', '12118', { flags: ['dairy'], roles: ['cheese'], pg: 25 }),
  ing('chevre', 'Fromage de chèvre', '🧀', 'dairy', '12812', { flags: ['dairy'], roles: ['cheese'], pg: 40 }),
  ing('ricotta', 'Ricotta', '🧀', 'dairy', '19585', { flags: ['dairy'], roles: ['cheese'], pg: 50 }),
  ing('creme', 'Crème légère', '🥄', 'dairy', '19431', { flags: ['dairy'], pg: 30 }),
  ing('beurre', 'Beurre', '🧈', 'dairy', '16400', { flags: ['dairy'], pg: 10 }),
  ing('lait-coco', 'Lait de coco', '🥥', 'dairy', '18041', { pg: 100 }),
  ing('lait-soja', 'Boisson au soja', '🥛', 'dairy', '18900', { roles: ['dairy'], pg: 200 }),

  // ── Noix, graines, tartinades ────────────────────────────────────────────
  ing('amandes', 'Amandes', '🌰', 'nuts', '15000', { flags: ['nuts'], roles: ['nuts'] }),
  ing('noix', 'Noix', '🌰', 'nuts', '15005', { flags: ['nuts'], roles: ['nuts'] }),
  ing('cajou', 'Noix de cajou', '🌰', 'nuts', '15054', { flags: ['nuts'], roles: ['nuts'] }),
  ing('beurre-cacahuete', 'Beurre de cacahuète', '🥜', 'nuts', '15202', { pg: 15 }),
  ing('chia', 'Graines de chia', '⚫', 'nuts', '15047', { pg: 10 }),
  ing('lin', 'Graines de lin', '🌾', 'nuts', '15034', { pg: 10 }),
  ing('sesame', 'Graines de sésame', '⚪', 'nuts', '15010', { pg: 8 }),
  ing('tournesol', 'Graines de tournesol', '🌻', 'nuts', '15011', { roles: ['nuts'], pg: 15 }),
  ing('tahin', 'Purée de sésame (tahin)', '🥄', 'nuts', '15203', { pg: 15 }),
  ing('chocolat-noir', 'Chocolat noir', '🍫', 'nuts', '31005', { pg: 15 }),

  // ── Épicerie & placard de base ───────────────────────────────────────────
  ing('huile-olive', 'Huile d’olive', '🫒', 'pantry', '17270', { staple: true, roles: ['fat'] }),
  ing('huile-colza', 'Huile de colza', '🌼', 'pantry', '17130', { staple: true, roles: ['fat'] }),
  ing('vinaigre', 'Vinaigre balsamique', '🍶', 'pantry', '11091', { staple: true }),
  ing('moutarde', 'Moutarde', '🟡', 'pantry', '11013', { staple: true }),
  ing('sauce-soja', 'Sauce soja', '🍶', 'pantry', '11104', { staple: true, flags: ['gluten'] }),
  ing('miel', 'Miel', '🍯', 'pantry', '31008', { staple: true, flags: ['honey'] }),
  ing('coulis', 'Tomates concassées / coulis', '🥫', 'pantry', '20260', { pg: 150, roles: [] }),
  ing('concentre', 'Concentré de tomate', '🥫', 'pantry', '20068', { staple: true }),
  ing('olives', 'Olives noires', '🫒', 'pantry', '13032', { pg: 20 }),
  ing('capres', 'Câpres', '🫙', 'pantry', '11040', { staple: true }),
  ing('houmous', 'Houmous', '🫙', 'pantry', '25621', { pg: 40 }),
  ing('persil', 'Persil', '🌿', 'pantry', '11014', { pg: 5 }),
  ing('basilic', 'Basilic', '🌿', 'pantry', '11033', { pg: 5 }),
  ing('coriandre', 'Coriandre fraîche', '🌿', 'pantry', '11094', { pg: 5 }),
  ing('menthe', 'Menthe', '🌿', 'pantry', '11027', { pg: 5 }),
  ing('ciboulette', 'Ciboulette', '🌿', 'pantry', '11003', { pg: 5 }),
  ing('curry', 'Curry en poudre', '🧂', 'pantry', '11005', { staple: true }),
  ing('paprika', 'Paprika', '🧂', 'pantry', '11049', { staple: true }),
  ing('cumin', 'Cumin', '🧂', 'pantry', '11042', { staple: true }),
  ing('cannelle', 'Cannelle', '🧂', 'pantry', '11025', { staple: true }),
  ing('curcuma', 'Curcuma', '🧂', 'pantry', '11089', { staple: true }),
  ing('sel', 'Sel', '🧂', 'pantry', '11058', { staple: true }),
  ing('poivre', 'Poivre', '🧂', 'pantry', '11015', { staple: true }),
]

export const INGREDIENT_MAP = new Map(INGREDIENTS.map(i => [i.id, i]))

export const CAT_LABELS: Record<IngCat, { label: string; emoji: string }> = {
  protein: { label: 'Viandes, poissons, œufs', emoji: '🍗' },
  veg: { label: 'Légumes', emoji: '🥦' },
  fruit: { label: 'Fruits', emoji: '🍎' },
  carb: { label: 'Féculents & légumineuses', emoji: '🍚' },
  dairy: { label: 'Produits laitiers', emoji: '🥛' },
  nuts: { label: 'Noix & graines', emoji: '🥜' },
  pantry: { label: 'Épicerie & épices', emoji: '🫙' },
}

/** Nom court sans précision entre parenthèses. */
export const shortName = (i: Ingredient) => i.name.replace(/\s*\(.*\)/, '')
