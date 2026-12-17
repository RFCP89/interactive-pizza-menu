export interface CatalogItem {
  readonly id: string;
  /** Name shown to the customer (pt-PT). */
  readonly name: string;
  /** Price in cents, to avoid rounding errors (750 = 7,50 €). */
  readonly priceCents: number;
  /** Colour used by the simple 3D shapes until real models exist. */
  readonly color: string;
  /** Picture shown on the counter, relative to public/ (no leading slash). */
  readonly image: string;
  /** Optional texture for the 3D surface, relative to public/ (no leading slash). */
  readonly texture?: string;
  /** Path to a .glb file in public/models, once there is one. */
  readonly model?: string;
}

export interface Catalog {
  readonly doughs: readonly CatalogItem[];
  readonly sauces: readonly CatalogItem[];
  readonly cheeses: readonly CatalogItem[];
  readonly toppings: readonly CatalogItem[];
}

export const MAX_TOPPINGS = 6;

// The first item in each list is the default choice for a new pizza.
export const catalog: Catalog = {
  doughs: [
    { id: 'traditional', name: 'Tradicional', priceCents: 700, color: '#e8c48a', image: 'images/ingredients/traditional.webp', texture: 'images/ingredients/traditional.webp' },
    { id: 'thin', name: 'Fina e estaladiça', priceCents: 700, color: '#f0d39c', image: 'images/ingredients/thin.webp', texture: 'images/ingredients/thin.webp' },
    { id: 'wholemeal', name: 'Integral', priceCents: 750, color: '#b98a55', image: 'images/ingredients/wholemeal.webp', texture: 'images/ingredients/wholemeal.webp' },
  ],
  sauces: [
    { id: 'tomato', name: 'Tomate', priceCents: 0, color: '#c0392b', image: 'images/ingredients/tomato.webp', texture: 'images/ingredients/tomato.webp' },
    { id: 'cream', name: 'Natas', priceCents: 50, color: '#f5efe0', image: 'images/ingredients/cream.webp', texture: 'images/ingredients/cream.webp' },
    { id: 'bbq', name: 'Barbecue', priceCents: 50, color: '#6e2c1a', image: 'images/ingredients/bbq.webp', texture: 'images/ingredients/bbq.webp' },
  ],
  cheeses: [
    {
      id: 'mozzarella',
      name: 'Mozzarella',
      priceCents: 0,
      color: '#fff4d6',
      image: 'images/ingredients/mozzarella.svg',
      texture: 'images/ingredients/mozzarella.svg',
    },
    { id: 'four-cheese', name: 'Quatro queijos', priceCents: 100, color: '#f7dc8f', image: 'images/ingredients/four-cheese.webp', texture: 'images/ingredients/four-cheese.webp' },
    { id: 'vegan', name: 'Queijo vegan', priceCents: 120, color: '#f3e7b9', image: 'images/ingredients/vegan.webp', texture: 'images/ingredients/vegan.webp' },
  ],
  toppings: [
    {
      id: 'pepperoni',
      name: 'Pepperoni',
      priceCents: 150,
      color: '#a93226',
      image: 'images/ingredients/pepperoni.svg',
      texture: 'images/ingredients/pepperoni.svg',
    },
    { id: 'ham', name: 'Fiambre', priceCents: 150, color: '#f1a7a0', image: 'images/ingredients/ham.webp', texture: 'images/ingredients/ham.webp' },
    { id: 'mushrooms', name: 'Cogumelos', priceCents: 100, color: '#d9c7a7', image: 'images/ingredients/mushrooms.webp', texture: 'images/ingredients/mushrooms.webp' },
    { id: 'olives', name: 'Azeitonas pretas', priceCents: 80, color: '#2b2b2b', image: 'images/ingredients/olives.webp', texture: 'images/ingredients/olives.webp' },
    { id: 'peppers', name: 'Pimentos', priceCents: 90, color: '#27ae60', image: 'images/ingredients/peppers.webp', texture: 'images/ingredients/peppers.webp' },
    { id: 'red-onion', name: 'Cebola roxa', priceCents: 70, color: '#8e44ad', image: 'images/ingredients/red-onion.webp', texture: 'images/ingredients/red-onion.webp' },
    { id: 'pineapple', name: 'Ananás', priceCents: 100, color: '#f4d03f', image: 'images/ingredients/pineapple.webp', texture: 'images/ingredients/pineapple.webp' },
    { id: 'rocket', name: 'Rúcula', priceCents: 100, color: '#3c8d2f', image: 'images/ingredients/rocket.webp', texture: 'images/ingredients/rocket.webp' },
  ],
};

export function findItem(items: readonly CatalogItem[], id: string): CatalogItem | undefined {
  return items.find((item) => item.id === id);
}
