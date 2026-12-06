import { cinemaMonth } from "./cinema-calendar";

type Movie = {
  id: number;
  title: string;
  poster_path: string | null;
  release_date: string;
};

export async function getMonthlyReleases(token: string | undefined, now = new Date()) {
  const current = cinemaMonth(now);
  const [year, month] = current.split("-").map(Number);
  const next = new Date(Date.UTC(year, month, 1)).toISOString().slice(0, 7);
  return Promise.all([current, next].map(async (key) => {
    const [year, month] = key.split("-").map(Number);
    const monthEnd = new Date(Date.UTC(year, month, 0)).getUTCDate();
    const label = new Intl.DateTimeFormat("pt-BR", {
      month: "long", timeZone: "UTC",
    }).format(new Date(Date.UTC(year, month - 1, 1)));

    let movies: Movie[] = [];
    if (token) {
      try {
        const query = new URLSearchParams({
          region: "BR",
          language: "pt-BR",
          with_release_type: "3",
          "release_date.gte": key + "-01",
          "release_date.lte": key + "-" + monthEnd,
          sort_by: "popularity.desc",
          include_adult: "false",
        });
        const response = await fetch("https://api.themoviedb.org/3/discover/movie?" + query, {
          headers: { Authorization: "Bearer " + token, Accept: "application/json" },
          signal: AbortSignal.timeout(10000),
        });
        if (!response.ok) throw new Error("HTTP " + response.status);

        const data: { results: Movie[] } = await response.json();
        movies = data.results
          .filter((movie) => movie.release_date?.startsWith(key + "-") && movie.poster_path)
          .slice(0, 6)
          .sort((a, b) => a.release_date.localeCompare(b.release_date));
      } catch (error) {
        console.warn("[TMDB] Calendário " + key + " indisponível:", error instanceof Error ? error.message : "erro desconhecido");
      }
    }
    return { key, label, movies };
  }));
}
