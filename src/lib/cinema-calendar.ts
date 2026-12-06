export const cinemaTimeZone = "America/Sao_Paulo";

export function cinemaMonth(date = new Date()) {
  const parts = new Intl.DateTimeFormat("pt-BR", {
    timeZone: cinemaTimeZone,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  return parts.find((part) => part.type === "year")!.value + "-" +
    parts.find((part) => part.type === "month")!.value;
}
