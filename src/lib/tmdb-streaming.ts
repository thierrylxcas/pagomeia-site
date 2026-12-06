const platforms = [
  { name: "Netflix", id: 8 },
  { name: "Prime Video", id: 119 },
  { name: "Disney+", id: 337 },
  { name: "HBO Max", id: 1899 },
];

const formats = [
  { key: "movie", name: "Filmes" },
  { key: "tv", name: "Séries" },
] as const;

interface TmdbTitle {
  id: number;
  name?: string;
  title?: string;
  poster_path: string | null;
}

export async function getStreamingCharts(token: string | undefined) {
  if (!token) return [];
  const charts = await Promise.all(platforms.flatMap((platform) => formats.map(async (format) => {
    const query = new URLSearchParams({
      language: "pt-BR",
      watch_region: "BR",
      with_watch_providers: String(platform.id),
      with_watch_monetization_types: "flatrate|ads",
      sort_by: "popularity.desc",
      include_adult: "false",
    });
    try {
      const response = await fetch(`https://api.themoviedb.org/3/discover/${format.key}?${query}`, {
        headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const { results }: { results: TmdbTitle[] } = await response.json();
      const titles = results.filter((item) => item.poster_path && (item.title || item.name)).slice(0, 6);
      return { platform, format, titles };
    } catch (error) {
      console.warn(`[TMDB] Streaming ${platform.name} (${format.key}):`, error instanceof Error ? error.message : "erro desconhecido");
      return { platform, format, titles: [] };
    }
  })));
  return charts.filter(({ titles }) => titles.length > 0);
}
