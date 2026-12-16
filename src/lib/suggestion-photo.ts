/** Cherche une photo libre correspondant au nom d'un plat (Wikipédia puis TheMealDB). */
export async function suggererPhoto(nom: string): Promise<string | null> {
  const q = nom.trim();
  if (q.length < 2) return null;
  for (const lang of ["fr", "en"]) {
    try {
      const u = `https://${lang}.wikipedia.org/w/api.php?action=query&format=json&origin=*&generator=search&gsrsearch=${encodeURIComponent(q)}&gsrlimit=5&prop=pageimages&piprop=thumbnail&pithumbsize=1000`;
      const j = await (await fetch(u)).json();
      const pages = Object.values(j?.query?.pages ?? {}) as {
        index: number;
        thumbnail?: { source: string };
      }[];
      const p = pages
        .sort((a, b) => a.index - b.index)
        .find((x) => x.thumbnail?.source && !/\.svg/i.test(x.thumbnail.source));
      if (p?.thumbnail) return p.thumbnail.source;
    } catch {
      /* suivant */
    }
  }
  try {
    const j = await (
      await fetch(`https://www.themealdb.com/api/json/v1/1/search.php?s=${encodeURIComponent(q)}`)
    ).json();
    if (j?.meals?.[0]?.strMealThumb) return j.meals[0].strMealThumb as string;
  } catch {
    /* rien */
  }
  return null;
}
