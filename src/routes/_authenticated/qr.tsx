import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Printer } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useEspace } from "@/lib/use-espace";

export const Route = createFileRoute("/_authenticated/qr")({
  head: () => ({
    meta: [
      { title: "QR codes des tables — Speedy Menu Pro" },
      { name: "description", content: "QR codes imprimables pour chaque table du restaurant." },
      { property: "og:title", content: "QR codes des tables — Speedy Menu Pro" },
      { property: "og:description", content: "Imprimez un QR code par table." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: QrTables,
});

function QrTables() {
  const espace = useEspace();
  const resto = espace?.restaurant;
  const [nb, setNb] = useState(12);
  const [origine, setOrigine] = useState("");
  useEffect(() => setOrigine(window.location.origin), []);

  if (espace && !resto) {
    return (
      <p className="p-6 text-sm text-muted-foreground">Aucun restaurant associé à ce compte.</p>
    );
  }
  if (!resto) return null;

  const lien = (t: number) => `${origine}/r/${resto.slug}?table=${t}`;

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-4 md:p-6">
      <div className="flex flex-wrap items-end justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-3xl font-extrabold">QR codes des tables</h1>
          <p className="text-sm text-muted-foreground">
            Lien de votre menu :{" "}
            <span className="font-mono">
              {origine}/r/{resto.slug}
            </span>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm">Tables</label>
          <Input
            type="number"
            min={1}
            max={100}
            value={nb}
            onChange={(e) => setNb(Math.min(100, Math.max(1, Number(e.target.value) || 1)))}
            className="w-20"
          />
          <Button onClick={() => window.print()}>
            <Printer className="size-4" /> Imprimer
          </Button>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-4 break-inside-avoid">
        {origine ? (
          <img
            src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(`${origine}/restaurant/${resto.slug}`)}`}
            alt="QR code de la boutique en ligne"
            className="aspect-square w-36"
          />
        ) : null}
        <div>
          <p className="font-display text-xl font-extrabold">Boutique en ligne — {resto.nom}</p>
          <p className="text-sm text-muted-foreground">
            Retrait ou livraison. À afficher en vitrine, sur vos flyers ou réseaux sociaux.
          </p>
          <p className="font-mono text-xs">
            {origine}/restaurant/{resto.slug}
          </p>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 print:grid-cols-3">
        {Array.from({ length: nb }, (_, i) => i + 1).map((t) => (
          <div key={t} className="break-inside-avoid rounded-2xl border bg-card p-4 text-center">
            <p className="font-display text-sm font-bold">{resto.nom}</p>
            {origine ? (
              <img
                src={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&margin=8&data=${encodeURIComponent(lien(t))}`}
                alt={`QR code table ${t}`}
                className="mx-auto my-2 aspect-square w-full max-w-40"
                loading="lazy"
              />
            ) : null}
            <p className="font-display text-2xl font-extrabold">Table {t}</p>
            <p className="text-[10px] text-muted-foreground">Scannez pour commander</p>
          </div>
        ))}
      </div>
    </div>
  );
}
