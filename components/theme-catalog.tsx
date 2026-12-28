"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { isTradition } from "@/components/themes/nusantara/styles";
import type { Theme } from "@/lib/invitations";
import { rupiah } from "@/lib/utils";
import { isCinematic } from "@/lib/cinematic";

const filters = [
  "Semua",
  "Adat",
  "Minimalis",
  "Floral",
  "Luxury",
  "Islami",
  "Vintage",
  "Dark & Moody",
  "Unik / Game",
  "Sinematik",
  "Karakter 3D",
] as const;

type FilterName = (typeof filters)[number];

const featured = [
  "takdir",
  "safa",
  "melati",
  "serambi",
  "javanese-tradisional",
  "minimalist-clean",
  "prambanan",
  "floral-modern",
  "velvet-noir",
  "sakina-emerald",
  "cinnabar-royal",
  "pixel-quest",
];

function categoriesOf(slug: string): FilterName[] {
  if (slug === "takdir") return ["Sinematik", "Karakter 3D", "Islami", "Luxury"];
  if (["serambi", "melati", "safa"].includes(slug)) return ["Sinematik", "Karakter 3D", "Islami", "Floral"];
  if (isTradition(slug)) return ["Karakter 3D", "Adat"];
  if (isCinematic(slug)) return ["Sinematik"];
  switch (slug) {
    case "javanese-tradisional":
      return ["Adat"];
    case "cinnabar-royal":
      return ["Adat", "Luxury"];
    case "minimalist-clean":
    case "senja-linen":
      return ["Minimalis"];
    case "floral-modern":
    case "teratai-pastel":
      return ["Floral"];
    case "velvet-noir":
      return ["Luxury", "Dark & Moody"];
    case "sakina-emerald":
      return ["Islami"];
    case "vintage-folio":
      return ["Vintage"];
    case "midnight-bloom":
      return ["Dark & Moody"];
    case "pixel-quest":
      return ["Unik / Game"];
    default:
      return ["Minimalis"];
  }
}

function tierOf(price: number): string {
  if (price >= 95000) return "Luxury";
  if (price >= 79000) return "Exclusive";
  if (price >= 65000) return "Premium";
  return "Basic";
}

function rank(theme: Theme) {
  const index = featured.indexOf(theme.slug);
  return index < 0 ? featured.length : index;
}

export function ThemeCatalog({
  themes,
  showSearch = false,
  heading = "Koleksi tema",
}: {
  themes: Theme[];
  showSearch?: boolean;
  heading?: string;
}) {
  const [filter, setFilter] = useState<FilterName>("Semua");
  const [query, setQuery] = useState("");

  const selection = themes
    .filter(({ slug, name }) => {
      const matchesCat =
        filter === "Semua" || categoriesOf(slug).includes(filter);
      const matchesQuery =
        !query.trim() ||
        name.toLowerCase().includes(query.trim().toLowerCase()) ||
        categoriesOf(slug).some((c) =>
          c.toLowerCase().includes(query.trim().toLowerCase())
        );
      return matchesCat && matchesQuery;
    })
    .sort((a, b) => rank(a) - rank(b));

  return (
    <section className="catalog shell" id="tema">
      <div className="catalog-toolbar">
        <h2>{heading}</h2>
        {showSearch ? (
          <input
            type="search"
            className="catalog-search"
            placeholder="Cari nama tema atau gaya..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Cari tema"
          />
        ) : (
          <Link className="text-link" href="/design">
            Lihat semua {themes.length} tema
          </Link>
        )}
      </div>

      <div
        className="catalog-filters catalog-filters-wrap"
        role="group"
        aria-label="Filter tema"
        style={{ marginBottom: 28 }}
      >
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            aria-pressed={filter === item}
            onClick={() => setFilter(item)}
          >
            {item}
          </button>
        ))}
      </div>

      <p className="sr-only" role="status">
        {selection.length} tema ditampilkan
      </p>
      {!selection.length && (
        <p className="muted">Belum ada tema untuk pilihan ini.</p>
      )}
      <div className="themes-grid">
        {selection.map((theme) => {
          const photo = /^\/themes\/[a-z-]+\.webp$/.test(theme.thumbnail_url)
            ? theme.thumbnail_url
            : "/themes/hero.webp";
          const primaryCategory = categoriesOf(theme.slug)[0];
          const tier = tierOf(theme.price);
          return (
            <article key={theme.id} className="theme-entry">
              <Link href={"/demo/" + theme.slug}>
                <div className="theme-image">
                  <div className="theme-badge-row">
                    <span className="theme-pill">{primaryCategory}</span>
                    <span className="theme-pill theme-pill-tier">{tier}</span>
                  </div>
                  <Image
                    src={photo}
                    alt=""
                    fill
                    sizes="(max-width: 900px) 46vw, 23vw"
                  />
                </div>
                <h3>{theme.name}</h3>
                <div className="theme-price">
                  <span>{rupiah(theme.price)}</span>
                  <span className="theme-action">
                    Coba tema <ArrowUpRight size={15} />
                  </span>
                </div>
              </Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
