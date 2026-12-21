/**
 * Fixed, non-interactive desk/laptop background layer with cohesive Teal hue
 * used strictly on internal dashboard & workspace pages (/student, /teacher, /projects/[id]).
 */
export function InternalBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden"
    >
      <div className="absolute inset-0 bg-slate-50 dark:bg-slate-950" />
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat opacity-[0.12] dark:opacity-[0.10]"
        style={{ backgroundImage: "url('/banner.png')" }}
      />
      <div className="absolute inset-0 bg-gradient-to-br from-teal-50/85 via-teal-100/75 to-white/90 dark:from-slate-950/90 dark:via-teal-950/80 dark:to-slate-950/92" />
    </div>
  );
}
