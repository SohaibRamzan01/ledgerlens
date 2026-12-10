export const app = {
  name: "LedgerLens",
  slug: "ledgerlens",
  tagline: "Drop an invoice. Get a checked spreadsheet row.",
  repoUrl: "https://github.com/SohaibRamzan01/ledgerlens",
  liveUrl: "https://ledgerlens-sohaib.vercel.app",
  portfolioUrl: "https://muhammadsohaib.vercel.app",
  upworkUrl: "https://www.upwork.com/freelancers/sohaibramzan",
} as const;

export function hireUrl() {
  return `${app.portfolioUrl}/?project=${app.slug}#contact`;
}
