import { z } from "zod";
import { defaultMusic, musicSchema } from "./music";

export const reservedSlugs = ["api", "auth", "dashboard", "login", "daftar", "tema", "demo", "design"];
export const slugSchema = z.string().min(3).max(64).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .refine((slug) => !reservedSlugs.includes(slug));
export const photoPathSchema = z.string().regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/);
const mapUrl = z.url().refine((value) => {
  if (!URL.canParse(value)) return false;
  const { hostname, protocol } = new URL(value);
  return protocol === "https:" && [
    "maps.app.goo.gl", "maps.google.com", "www.google.com", "google.com", "goo.gl",
  ].includes(hostname);
});
const event = z.object({
  name: z.string().trim().max(60),
  date: z.union([z.iso.datetime({ local: true, offset: true }), z.literal("")]),
  venue: z.string().trim().max(120),
  address: z.string().trim().max(280),
  mapUrl: z.union([mapUrl, z.literal("")]),
});
const person = z.object({ name: z.string().trim().max(80), parents: z.string().trim().max(140) });
const bank = z.object({
  bank: z.string().trim().max(50),
  number: z.string().trim().max(40),
  holder: z.string().trim().max(80),
});

export const contentSchema = z.object({
  bride: person,
  groom: person,
  events: z.object({ ceremony: event, reception: event }),
  timezone: z.enum(["Asia/Jakarta", "Asia/Makassar", "Asia/Jayapura"]),
  gallery: z.array(photoPathSchema).max(6),
  accounts: z.array(bank).max(4),
  music: musicSchema.optional(),
});
export type Content = z.infer<typeof contentSchema>;
export type Attendance = "hadir" | "tidak_hadir";
export type InvitationStatus = "draft" | "pending_payment" | "active" | "expired";
export type Theme = { id: string; name: string; slug: string; thumbnail_url: string; price: number };
export type Invitation = { id: string; user_id: string; theme_id: string; slug: string; status: InvitationStatus; content_json: unknown; created_at: string; published_at: string | null };
export const statusLabels: Record<InvitationStatus, string> = {
  draft: "Draf", pending_payment: "Menunggu pembayaran", active: "Aktif", expired: "Kedaluwarsa",
};

export const emptyContent: Content = {
  bride: { name: "", parents: "" },
  groom: { name: "", parents: "" },
  events: {
    ceremony: { name: "Akad Nikah", date: "", venue: "", address: "", mapUrl: "" },
    reception: { name: "Resepsi", date: "", venue: "", address: "", mapUrl: "" },
  },
  timezone: "Asia/Jakarta", gallery: [], accounts: [], music: defaultMusic,
};

export function readContent(raw: unknown): Content {
  const result = contentSchema.safeParse(raw);
  return result.success ? result.data : emptyContent;
}

export function canPublish(content: Content) {
  const events = Object.values(content.events).filter((event) => event.date);
  return Boolean(content.bride.name && content.groom.name && events.length &&
    events.every((event) => event.name && event.venue) &&
    content.accounts.every((account) => account.bank && account.number && account.holder));
}

export const themeCatalog: Theme[] = [
  { id: "9e160000-0000-4000-8000-000000000022", name: "Bingkai Takdir", slug: "takdir", thumbnail_url: "/themes/takdir.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000021", name: "Mawar Safa", slug: "safa", thumbnail_url: "/themes/safa.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000020", name: "Taman Melati", slug: "melati", thumbnail_url: "/themes/melati.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000019", name: "Serambi Sakinah", slug: "serambi", thumbnail_url: "/themes/serambi.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000005", name: "Jawa · Solo Putri", slug: "solo-putri", thumbnail_url: "/themes/solo-putri.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000006", name: "Sunda · Siger", slug: "sunda-siger", thumbnail_url: "/themes/sunda-siger.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000007", name: "Minang · Pesisir Padang", slug: "minang-pesisir", thumbnail_url: "/themes/minang-pesisir.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000008", name: "Bugis · Lipa’ Sabbe", slug: "bugis-sabbe", thumbnail_url: "/themes/bugis-sabbe.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000004", name: "Prambanan Sinematik", slug: "prambanan", thumbnail_url: "/themes/prambanan.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000009", name: "Senja di Sumba", slug: "sumba", thumbnail_url: "/themes/sumba.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000010", name: "Kabut Kintamani", slug: "kintamani", thumbnail_url: "/themes/kintamani.webp", price: 89000 },
  { id: "9e160000-0000-4000-8000-000000000001", name: "Minimalist Clean", slug: "minimalist-clean", thumbnail_url: "/themes/minimalist.webp", price: 49000 },
  { id: "9e160000-0000-4000-8000-000000000002", name: "Javanese Tradisional", slug: "javanese-tradisional", thumbnail_url: "/themes/javanese.webp", price: 69000 },
  { id: "9e160000-0000-4000-8000-000000000003", name: "Floral Modern", slug: "floral-modern", thumbnail_url: "/themes/floral.webp", price: 59000 },
  { id: "9e160000-0000-4000-8000-000000000011", name: "Senja Linen", slug: "senja-linen", thumbnail_url: "/themes/minimalist.webp", price: 59000 },
  { id: "9e160000-0000-4000-8000-000000000012", name: "Teratai Pastel", slug: "teratai-pastel", thumbnail_url: "/themes/hortensia.webp", price: 69000 },
  { id: "9e160000-0000-4000-8000-000000000013", name: "Sakina Emerald", slug: "sakina-emerald", thumbnail_url: "/themes/hero.webp", price: 69000 },
  { id: "9e160000-0000-4000-8000-000000000014", name: "Love Folio", slug: "vintage-folio", thumbnail_url: "/themes/sejoli.webp", price: 69000 },
  { id: "9e160000-0000-4000-8000-000000000015", name: "Midnight Bloom", slug: "midnight-bloom", thumbnail_url: "/themes/kintamani.webp", price: 79000 },
  { id: "9e160000-0000-4000-8000-000000000016", name: "Pixel Love Quest", slug: "pixel-quest", thumbnail_url: "/themes/sumba.webp", price: 79000 },
  { id: "9e160000-0000-4000-8000-000000000017", name: "Cinnabar Royal", slug: "cinnabar-royal", thumbnail_url: "/themes/minang-pesisir.webp", price: 99000 },
  { id: "9e160000-0000-4000-8000-000000000018", name: "Velvet Overture", slug: "velvet-noir", thumbnail_url: "/themes/javanese.webp", price: 99000 },
];

export const sampleContent: Content = {
  ...emptyContent,
  accounts: [
    { bank: "BCA", number: "DEMO-0123456789", holder: "Adeline" },
    { bank: "Bank Mandiri", number: "DEMO-0123456789012", holder: "Rahadian" },
  ],
  bride: { name: "Adeline", parents: "Putri dari Bapak Hendrawan & Ibu Dewi" },
  groom: { name: "Rahadian", parents: "Putra dari Bapak Aditya & Ibu Laras" },
  events: {
    ...emptyContent.events,
    ceremony: {
      name: "Akad Nikah", date: "2027-09-18T09:00", venue: "Taman Bunga Nusantara",
      address: "Jl. Mariwati KM 7, Cianjur, Jawa Barat",
      mapUrl: "https://www.google.com/maps/search/?api=1&query=Taman+Bunga+Nusantara",
    },
    reception: {
      name: "Resepsi", date: "2027-09-18T11:00", venue: "Taman Bunga Nusantara",
      address: "Jl. Mariwati KM 7, Cianjur, Jawa Barat", mapUrl: "",
    },
  },
};

const timezones = { "Asia/Jakarta": "+07:00", "Asia/Makassar": "+08:00", "Asia/Jayapura": "+09:00" };
export function eventTime(value: string, timezone: Content["timezone"]) {
  if (!value) return null;
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(value) ? value : value + timezones[timezone]);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(date: Date, timezone: Content["timezone"], includeTime = false) {
  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "full", ...(includeTime ? { timeStyle: "short" } : {}), timeZone: timezone,
  }).format(date);
}

export function invitationUrl(base: string, slug: string, guest?: string) {
  return base + "/" + slug + (guest ? "?to=" + encodeURIComponent(guest) : "");
}
export const normalizeGuest = (name: string) => name.trim().replace(/\s+/g, " ").toLocaleLowerCase("id-ID");

