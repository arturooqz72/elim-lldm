export function ErrorSolo({ texto }: { texto: string | null }) {
  if (!texto) return null;
  return (
    <p role="alert" className="text-sm text-center" style={{ color: "var(--color-destructive)" }}>
      {texto}
    </p>
  );
}
