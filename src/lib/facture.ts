import {
  formatFdj,
  LIBELLE_PAIEMENT,
  libelleTable,
  MODES_PAIEMENT_ORDRE,
  type Commande,
  type LigneCommande,
  type ModePaiement,
} from "@/lib/menu";

export type InfosResto = { nom: string; adresse?: string | null; telephone?: string | null };

const esc = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!,
  );
const dateHeure = (d: string) =>
  new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });

/** Totaux de clôture : chiffre d'affaires et répartition par mode de paiement (commandes payées uniquement). */
export function resumeCloture(commandes: Commande[]) {
  const payees = commandes.filter((c) => c.statut_paiement === "paye" && c.statut !== "annulee");
  const parMode: Record<ModePaiement, number> = {
    dmoney: 0,
    waafi: 0,
    cacpay: 0,
    sabapay: 0,
    eab: 0,
    bcipay: 0,
    especes: 0,
  };
  for (const c of payees) parMode[c.mode_paiement] += c.total_fdj;
  const total = payees.reduce((s, c) => s + c.total_fdj, 0);
  return {
    nombre: payees.length,
    total,
    parMode,
    moyenne: payees.length ? Math.round(total / payees.length) : 0,
  };
}

function imprimerHtml(titre: string, corps: string) {
  const w = window.open("", "_blank", "width=420,height=700");
  if (!w) return false;
  w.document.write(
    `<!doctype html><html><head><meta charset="utf-8"><title>${esc(titre)}</title><style>
  body{font-family:'Courier New',monospace;font-size:12px;width:72mm;margin:0 auto;padding:8px;color:#000}
  h1{font-size:16px;text-align:center;margin:4px 0}.c{text-align:center}.r{text-align:right}
  table{width:100%;border-collapse:collapse}td{padding:2px 0;vertical-align:top}
  hr{border:0;border-top:1px dashed #000;margin:6px 0}.t{font-size:15px;font-weight:bold}
  .sig{margin-top:28px;display:flex;justify-content:space-between}
  @page{margin:4mm}</style></head><body>${corps}
  <script>window.onload=function(){window.print();setTimeout(function(){window.close()},500)}</` +
      `script></body></html>`,
  );
  w.document.close();
  return true;
}

function entete(r: InfosResto) {
  return `<h1>${esc(r.nom)}</h1>${r.adresse ? `<div class="c">${esc(r.adresse)}</div>` : ""}${r.telephone ? `<div class="c">Tél : ${esc(r.telephone)}</div>` : ""}<hr>`;
}

export function imprimerFacture(r: InfosResto, c: Commande, lignes: LigneCommande[]) {
  const rows = lignes
    .map(
      (l) =>
        `<tr><td>${l.quantite} × ${esc(l.nom_plat)}</td><td class="r">${formatFdj(l.quantite * l.prix_unitaire_fdj)}</td></tr>`,
    )
    .join("");
  const frais = c.frais_livraison_fdj
    ? `<tr><td>Frais de livraison</td><td class="r">${formatFdj(c.frais_livraison_fdj)}</td></tr>`
    : "";
  const corps = `${entete(r)}
  <div><b>FACTURE N° ${c.numero}</b></div>
  <div>Commande : ${dateHeure(c.created_at)}</div>
  ${c.paiement_verifie_at ? `<div>Payée : ${dateHeure(c.paiement_verifie_at)}</div>` : ""}
  <div>${esc(libelleTable(c))}</div>
  ${c.nom_client ? `<div>Client : ${esc(c.nom_client)}</div>` : ""}
  ${c.telephone_client ? `<div>Tél : ${esc(c.telephone_client)}</div>` : ""}
  ${c.adresse_livraison ? `<div>Adresse : ${esc(c.adresse_livraison)}</div>` : ""}
  <hr><table>${rows}${frais}</table><hr>
  <table><tr><td class="t">TOTAL</td><td class="r t">${formatFdj(c.total_fdj)}</td></tr></table>
  <div>Paiement : ${LIBELLE_PAIEMENT[c.mode_paiement]} — ${c.statut_paiement === "paye" ? "PAYÉ" : "EN ATTENTE"}</div>
  ${c.reference_paiement ? `<div>Réf. : ${esc(c.reference_paiement)}</div>` : ""}
  <hr><div class="c">Merci de votre visite !</div>`;
  return imprimerHtml(`Facture ${c.numero}`, corps);
}

export function imprimerCloture(r: InfosResto, jour: string, commandes: Commande[]) {
  const s = resumeCloture(commandes);
  const rows = commandes
    .filter((c) => c.statut_paiement === "paye")
    .map(
      (c) =>
        `<tr><td>N° ${c.numero}</td><td>${LIBELLE_PAIEMENT[c.mode_paiement]}</td><td class="r">${formatFdj(c.total_fdj)}</td></tr>`,
    )
    .join("");
  const lignesModes = MODES_PAIEMENT_ORDRE.filter(
    (m) => s.parMode[m] > 0 || m === "especes" || m === "dmoney" || m === "waafi",
  )
    .map(
      (m) =>
        `<tr><td>${esc(LIBELLE_PAIEMENT[m])}</td><td class="r">${formatFdj(s.parMode[m])}</td></tr>`,
    )
    .join("");
  const corps = `${entete(r)}
  <div class="c"><b>CLÔTURE DE CAISSE</b></div><div class="c">${new Date(jour + "T12:00").toLocaleDateString("fr-FR", { dateStyle: "full" })}</div>
  <div class="c">Imprimé le ${dateHeure(new Date().toISOString())}</div><hr>
  <table><tr><td>Factures</td><td class="r">${s.nombre}</td></tr>
  ${lignesModes}
  <tr><td>Panier moyen</td><td class="r">${formatFdj(s.moyenne)}</td></tr></table><hr>
  <table><tr><td class="t">TOTAL</td><td class="r t">${formatFdj(s.total)}</td></tr></table><hr>
  <table>${rows}</table>
  <div class="sig"><span>Caissier</span><span>Gérant</span></div>`;
  return imprimerHtml(`Clôture ${jour}`, corps);
}
