import { Nusantara } from "./nusantara";
import { isTradition } from "./nusantara/styles";
import { Cinematic } from "./cinematic";
import { Serambi } from "./serambi";
import { Melati } from "./melati";
import { Safa } from "./safa";
import { Takdir } from "./takdir";
import { isCinematic } from "@/lib/cinematic";
import { MinimalistClean } from "./minimalist-clean";
import { JavaneseTradisional } from "./javanese-tradisional";
import { FloralModern } from "./floral-modern";
import { EditorialVariant, isEditorialVariant } from "./editorial-variants";
import type { ThemeProps } from "./invitation";

export function ThemeRenderer({ theme, ...props }: ThemeProps & { theme: string }) {
  if (isTradition(theme)) return <Nusantara key={theme} styleId={theme} {...props} />;
  if (theme === "serambi") return <Serambi {...props} />;
  if (theme === "melati") return <Melati {...props} />;
  if (theme === "safa") return <Safa {...props} />;
  if (theme === "takdir") return <Takdir {...props} />;
  if (isCinematic(theme)) return <Cinematic key={theme} sceneId={theme} {...props} />;
  if (isEditorialVariant(theme)) return <EditorialVariant key={theme} slug={theme} {...props} />;
  if (theme === "javanese-tradisional") return <JavaneseTradisional {...props} />;
  if (theme === "floral-modern") return <FloralModern {...props} />;
  return <MinimalistClean {...props} />;
}
