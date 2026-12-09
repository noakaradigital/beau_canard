export const siteConfig = {
  name: "Beau Canard",
  slogan: "For a brighter everyday",
  tagline: "Relax and recharged is yours",
  nav: [
    { label: "Katalog", href: "/katalog" },
    { label: "About", href: "/about" },
    { label: "Journal", href: "/journal" },
    { label: "FAQ", href: "/faq" },
  ],
} as const;

export function getStoreDisplayName(storeName?: string | null) {
  const name = storeName?.trim();
  return name && name.toLowerCase() !== "store anda" ? name : siteConfig.name;
}