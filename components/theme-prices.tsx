"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { useFormStatus } from "react-dom";
import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { Theme } from "@/lib/invitations";
import { rupiah } from "@/lib/utils";

function SaveButton({ changed, name }: { changed: boolean; name: string }) {
  const { pending } = useFormStatus();
  return <Button type="submit" size="sm" disabled={pending || !changed} aria-label={"Simpan harga " + name}>
    {pending ? "Menyimpan…" : "Simpan"}
  </Button>;
}

function PriceRow({ theme, save }: { theme: Theme & { is_active: boolean }; save: (form: FormData) => Promise<void> }) {
  const [price, setPrice] = useState(String(theme.price));
  return <form action={save} className="desk-row price-row">
    <input type="hidden" name="id" value={theme.id} />
    <input type="hidden" name="previous" value={theme.price} />
    <Image src={theme.thumbnail_url} alt="" width={46} height={54}/>
    <div className="desk-info"><Link href={"/demo/" + theme.slug}>{theme.name} <ArrowUpRight size={14}/></Link>
      <p>{rupiah(theme.price)}{!theme.is_active && " · Nonaktif"}</p></div>
    <div className="price-controls">
      <label>Rp<input type="number" min={1} max={2147483647} required inputMode="numeric"
        name="price" aria-label={"Harga " + theme.name} value={price} onChange={event => setPrice(event.target.value)} /></label>
      <SaveButton changed={Number(price) !== theme.price} name={theme.name}/>
    </div>
  </form>;
}

export function ThemePrices({ themes, save }: { themes: (Theme & { is_active: boolean })[]; save: (form: FormData) => Promise<void> }) {
  const [search, setSearch] = useState("");
  const matches = themes.filter(theme => theme.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <>
    <label className="desk-search"><Search size={17}/><input type="search" aria-label="Cari tema"
      placeholder="Cari nama tema" value={search} onChange={event => setSearch(event.target.value)}/></label>
    <div className="desk-list">{matches.map(theme => <PriceRow key={theme.id + "-" + theme.price} theme={theme} save={save}/>)}</div>
    {!matches.length && <p className="desk-empty" role="status">Tema tidak ditemukan.</p>}
  </>;
}
