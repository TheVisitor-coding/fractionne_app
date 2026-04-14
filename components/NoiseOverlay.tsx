/**
 * Overlay de grain & vignette. Visuellement présent sur les 3 écrans pour
 * casser l'aplat d'une couleur pleine et donner un feel "instrument/film".
 * Rendu purement CSS (SVG inline dans globals.css), zéro coût JS.
 */
export function NoiseOverlay({ vignette = true }: { vignette?: boolean }) {
  return (
    <>
      <div className="grain" aria-hidden />
      {vignette && <div className="vignette" aria-hidden />}
    </>
  );
}
