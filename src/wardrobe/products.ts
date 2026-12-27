import type { Product } from "../closet-api";

export function lookProducts(items: Product[], ids: string[]) {
  const byId = new Map(items.map((item) => [item.id, item]));
  return ids.flatMap((id) => byId.get(id) ?? []);
}

const accessories =
  /\b(?:accessor(?:y|ies)|footwear|shoes?|boots?|sneakers?|sandals?|heels?|pumps?|loafers?|flats?|slippers?|trainers?|mules?|clogs?|bags?|handbags?|backpacks?|purses?|totes?|clutch(?:es)?|wallets?|crossbod(?:y|ies)|satchels?|jewel(?:le)?ry|earrings?|necklaces?|bracelets?|bangles?|anklets?|brooch(?:es)?|rings?|pendants?|watches|watch|eyewear|(?:sun|eye)?glasses|belts?|scar(?:f|ves)|(?:neck)?ties?|hats?|caps?|beanies?|headwear|headbands?|bandanas?|gloves?|socks?)\b/i;

export function isAccessory(item: Product) {
  const category = item.category.replaceAll("_", " ");
  if (accessories.test(category)) return true;
  // Prefer an explicit garment category for names like "tie-front blouse".
  if (
    /\b(outerwear|tops?|bottoms?|dresses|dress|pants|skirts?|shirts?|jackets?|coats?|blouses?|knitwear)\b/i.test(
      category,
    )
  )
    return false;
  return accessories.test(
    item.name
      .replaceAll("_", " ")
      .replace(/\btie[- ](?:front|back|dye|waist)\b/gi, ""),
  );
}
export function photo(item: Product, view: "front" | "side") {
  return (item.views.find((v) => v.view === view) ?? item.views[0])?.url;
}
export function productName(item: Product) {
  const name = item.name.trim();
  const label = name.toLowerCase().includes(item.color.toLowerCase())
    ? name
    : item.color.trim() + " " + name;
  return label.charAt(0).toUpperCase() + label.slice(1);
}
export function filterProducts(
  items: Product[],
  accessory: boolean,
  query: string,
  alpha: boolean,
) {
  const needle = query.trim().toLowerCase();
  const matches = items.filter(
    (p) =>
      isAccessory(p) === accessory &&
      [p.name, p.color, p.category, productName(p)]
        .join(" ")
        .toLowerCase()
        .includes(needle),
  );
  return alpha ? matches.sort((a, b) => a.name.localeCompare(b.name)) : matches;
}
