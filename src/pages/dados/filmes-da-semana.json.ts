import type { APIRoute } from "astro";

const feedUrl = "https://pagomeia.com/dados/filmes-da-semana.json";
const tmdbUrl = "https://api.themoviedb.org/3/trending/movie/week?language=pt-BR";
const posterPattern = /^\/[A-Za-z0-9_-]+\.jpg$/;
const localDate = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" });

type Movie = { id: number; title: string; posterPath: string; score: number | null };
type Ranking = { week: string; collectedAt: string; movies: Movie[] };

function latestSaturday(now: Date) {
  const day = new Date(localDate.format(now) + "T00:00:00Z");
  day.setUTCDate(day.getUTCDate() - (day.getUTCDay() + 1) % 7);
  return day.toISOString().slice(0,10);
}

async function previousRanking(): Promise<Ranking | null> {
  try {
    const response = await fetch(feedUrl, { signal: AbortSignal.timeout(4000) });
    if (!response.ok) return null;
    const data = await response.json();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data?.week) || !Number.isFinite(Date.parse(data.collectedAt)) ||
        !Array.isArray(data.movies) || data.movies.length !== 5) return null;
    return data;
  } catch {
    return null;
  }
}

async function collectRanking(now: Date, week: string): Promise<Ranking | null> {
  const token = process.env.TMDB_READ_ACCESS_TOKEN;
  if (!token) return null;
  try {
    const response = await fetch(tmdbUrl, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const { results } = await response.json();
    if (!Array.isArray(results)) return null;
    const movies = new Map<number, Movie>();
    for (const item of results) {
      const title = typeof item.title === "string" ? item.title.trim() : "";
      if (!Number.isSafeInteger(item.id) || !title || item.adult ||
          !posterPattern.test(item.poster_path) || movies.has(item.id)) continue;
      const score = Number.isFinite(item.vote_average) && item.vote_average > 0 && item.vote_average <= 10
        ? item.vote_average : null;
      movies.set(item.id,{id:item.id,title:title.slice(0,140),posterPath:item.poster_path,score});
      if (movies.size === 5) break;
    }
    return movies.size === 5 ? {week,collectedAt:now.toISOString(),movies:[...movies.values()]} : null;
  } catch (error) {
    console.warn("[TMDB] Filmes da semana:", error instanceof Error ? error.message : "falha de consulta");
    return null;
  }
}

export const GET: APIRoute = async () => {
  const now = new Date();
  const week = latestSaturday(now);
  const previous = await previousRanking();
  const ranking = previous?.week === week ? previous : await collectRanking(now,week) ?? previous;
  return Response.json(ranking);
};
