import { supabase } from "@/integrations/supabase/client";

/** Recadre au centre en 4:3 et réduit à 1200×900 (JPEG) pour s'adapter aux cartes du menu. */
async function adapterPhoto(fichier: File): Promise<Blob> {
  const bitmap = await createImageBitmap(fichier);
  const ratio = 4 / 3;
  let sw = bitmap.width,
    sh = bitmap.height;
  if (sw / sh > ratio) sw = sh * ratio;
  else sh = sw / ratio;
  const sx = (bitmap.width - sw) / 2,
    sy = (bitmap.height - sh) / 2;
  const W = Math.min(1200, Math.round(sw)),
    H = Math.round(W / ratio);
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  canvas.getContext("2d")!.drawImage(bitmap, sx, sy, sw, sh, 0, 0, W, H);
  return new Promise((ok, ko) =>
    canvas.toBlob((b) => (b ? ok(b) : ko(new Error("Image illisible"))), "image/jpeg", 0.82),
  );
}

/** Envoie la photo dans le dossier du restaurant et renvoie un lien d'affichage durable. */
export async function envoyerPhotoPlat(fichier: File, restaurantId: string): Promise<string> {
  const blob = await adapterPhoto(fichier);
  const chemin = `${restaurantId}/${crypto.randomUUID()}.jpg`;
  const { error } = await supabase.storage
    .from("plats")
    .upload(chemin, blob, { contentType: "image/jpeg" });
  if (error) throw error;
  const { data, error: e2 } = await supabase.storage
    .from("plats")
    .createSignedUrl(chemin, 60 * 60 * 24 * 365 * 10);
  if (e2 || !data) throw e2 ?? new Error("Lien indisponible");
  return data.signedUrl;
}
