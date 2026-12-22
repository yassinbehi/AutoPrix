// Le logo reprend la plaque d'immatriculation tunisienne : fond noir, « تونس » au centre.
export function Logo() {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border-2 border-white/80 px-2 py-0.5 font-titre text-lg sm:gap-2 sm:px-2.5 sm:text-xl font-bold tracking-wide text-white">
      <span className="sr-only">AutoPrix</span>
      <span aria-hidden="true">AUTO</span>
      <span aria-hidden="true" lang="ar" className="text-[1.15em] leading-none font-normal">تونس</span>
      <span aria-hidden="true">PRIX</span>
    </span>
  );
}
