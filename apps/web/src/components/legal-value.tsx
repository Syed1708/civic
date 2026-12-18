export function LegalValue({ value }: { value: string | null | undefined }) {
  if (value && value.trim()) return <>{value.trim()}</>;
  return (
    <span className="rounded bg-amber-50 px-1 py-0.5 text-[0.95em] font-semibold text-amber-800">
      [À compléter dans Administration → Paramètres → Informations légales]
    </span>
  );
}
