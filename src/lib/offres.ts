/** Date ISO (AAAA-MM-JJ) → « 15 nov. 2026 ». */
export function dateCourte(iso: string) {
  return new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/** Date du jour locale au format AAAA-MM-JJ. */
export function jourLocal(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Offre visible si active et aujourd'hui compris entre début et fin (inclus). */
export function offreValide(
  o: { actif: boolean; date_debut: string; date_fin: string },
  jour = jourLocal(),
) {
  return o.actif && o.date_debut <= jour && jour <= o.date_fin;
}
