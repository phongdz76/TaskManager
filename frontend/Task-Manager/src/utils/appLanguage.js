export function getAppLanguage() {
  if (typeof document === "undefined") return "en";

  const usesVietnamese = document.cookie
    .split(";")
    .some((cookie) => cookie.trim() === "googtrans=/en/vi");

  return usesVietnamese ? "vi" : "en";
}
