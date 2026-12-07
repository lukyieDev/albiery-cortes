/** Os 10 espaços do cartão fidelidade. */
export function Carimbos({ marcados, total }: { marcados: number; total: number }) {
  return (
    <ol className="carimbos" aria-label={`${marcados} de ${total} cortes marcados`}>
      {Array.from({ length: total }, (_, i) => (
        <li key={i} className={i < marcados ? "marcado" : ""}>
          {i < marcados ? "✓" : i + 1}
        </li>
      ))}
    </ol>
  );
}
