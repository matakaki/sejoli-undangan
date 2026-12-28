export const cinematicThemes = ["prambanan", "sumba", "kintamani", "serambi", "melati", "safa", "takdir"] as const;
export type CinematicTheme = typeof cinematicThemes[number];

export function isCinematic(slug: string): slug is CinematicTheme {
  return cinematicThemes.some((theme) => theme === slug);
}
