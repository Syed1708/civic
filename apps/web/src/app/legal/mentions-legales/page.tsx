import Link from "next/link";
import { LegalValue } from "@/components/legal-value";
import { LEGAL_UPDATED_AT } from "@/lib/premium-shared";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = {
  title: "Mentions légales — Civic",
  description: "Mentions légales de la plateforme Civic.",
};

export default async function MentionsLegalesPage() {
  const site = await getSiteSettings();

  return (
    <article className="card p-6 sm:p-8">
      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
        Informations légales
      </p>
      <h1 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
        Mentions légales
      </h1>
      <p className="mt-2 text-xs font-semibold text-muted">
        Dernière mise à jour : {LEGAL_UPDATED_AT} — version {LEGAL_UPDATED_AT}
      </p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink-soft">
        <section>
          <h2 className="text-base font-bold text-ink">1. Éditeur du site</h2>
          <p className="mt-2">Le site Civic est édité par :</p>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Nom ou raison sociale :</strong> <LegalValue value={site.legalPublisherName} />
            </li>
            <li>
              <strong>Adresse :</strong> <LegalValue value={site.legalPublisherAddress} />
            </li>
            <li>
              <strong>SIRET / RCS (le cas échéant) :</strong>{" "}
              <LegalValue value={site.legalPublisherSiret} />
            </li>
            <li>
              <strong>Directeur de la publication :</strong>{" "}
              <LegalValue value={site.legalPublicationDirector} />
            </li>
            <li>
              <strong>Contact :</strong> <LegalValue value={site.legalContactEmail} />
            </li>
          </ul>
          <p className="mt-2">
            Le numéro de TVA intracommunautaire applicable, le cas échéant, figure sur les factures
            émises lors de l&apos;achat de l&apos;Accès Premium.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">2. Hébergeur</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Nom :</strong> <LegalValue value={site.legalHostName} />
            </li>
            <li>
              <strong>Adresse :</strong> <LegalValue value={site.legalHostAddress} />
            </li>
            <li>
              <strong>Téléphone :</strong> <LegalValue value={site.legalHostPhone} />
            </li>
          </ul>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">3. Nature du service et non-affiliation</h2>
          <p className="mt-2">
            Civic est une plateforme indépendante de préparation et d&apos;entraînement à
            l&apos;examen civique français (QCM, fiches de théorie et examens blancs). Le site
            n&apos;est affilié ni au ministère de l&apos;Intérieur, ni à France Éducation
            International, ni aux chambres de commerce et d&apos;industrie, ni à aucun autre
            organisme officiel. Les contenus proposés sont des outils pédagogiques sans valeur
            officielle et ne remplacent pas le Livret du citoyen ni les informations publiées par
            les autorités.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">4. Propriété intellectuelle</h2>
          <p className="mt-2">
            L&apos;architecture du site, les textes, les fiches de théorie, les questions, les
            explications, les éléments graphiques et le code sont protégés par le droit de la
            propriété intellectuelle. Toute reproduction ou diffusion sans autorisation est
            interdite, sauf usage strictement personnel. Les questions s&apos;inspirent des listes
            officielles publiques et du Livret du citoyen, sans constituer une reproduction
            officielle.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">5. Données personnelles et cookies</h2>
          <p className="mt-2">
            Les données à caractère personnel et les cookies utilisés par le site sont décrits dans
            la{" "}
            <Link href="/legal/confidentialite" className="font-semibold text-brand-700 underline">
              politique de confidentialité
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">6. Liens externes</h2>
          <p className="mt-2">
            L&apos;éditeur ne contrôle pas les sites tiers accessibles depuis des liens présents sur
            le site et décline toute responsabilité quant à leur contenu.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">7. Droit applicable</h2>
          <p className="mt-2">
            Le présent site est soumis au droit français. Les conditions applicables à l&apos;achat
            de l&apos;Accès Premium figurent dans les{" "}
            <Link href="/legal/cgv" className="font-semibold text-brand-700 underline">
              conditions générales de vente
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
