import Link from "next/link";
import { href, MESSAGES } from "@/lib/site";
import type { Locale, PublicProduct } from "@/lib/types";
import { Photo } from "./parts";

export function MachineList({ locale, products }: { locale: Locale; products: PublicProduct[] }) {
  if (!products.length) return <p>{MESSAGES[locale].soon}</p>;
  return (
    <div className="grid g3">
      {products.map((p, i) => (
        <Link className="card" key={p.slug} href={href(locale, "products", p.slug)}>
          <span className="step">{String(i + 1).padStart(2, "0")}</span>
          <Photo image={p.images[0]} label={MESSAGES[locale].photo} />
          <div>
            <span className="code">{p.code}</span>
            <h3>{p.name}</h3>
            {p.summary && <span className="muted">{p.summary}</span>}
            <span className="go">{MESSAGES[locale].view} →</span>
          </div>
        </Link>
      ))}
    </div>
  );
}
