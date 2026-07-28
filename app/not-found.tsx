import Link from "next/link";

export default function NotFound() {
  return (
    <section className="not-found">
      <p className="eyebrow">No encontrado</p>
      <h1>Este movimiento no está disponible.</h1>
      <p>Puede haber sido anulado, pertenecer a otro período o no existir.</p>
      <Link href="/movimientos" className="primary-button">Volver al historial</Link>
    </section>
  );
}
