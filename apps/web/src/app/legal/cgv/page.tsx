import Link from "next/link";
import { LegalValue } from "@/components/legal-value";
import {
  LEGAL_UPDATED_AT,
  LEGAL_VERSION,
  PREMIUM_ACCESS_MONTHS,
  formatPremiumPrice,
} from "@/lib/premium-shared";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = {
  title: "Conditions générales de vente — Civic",
  description: "Conditions générales de vente et d'utilisation de Civic.",
};

export default async function CgvPage() {
  const site = await getSiteSettings();
  const price = formatPremiumPrice("fr");

  return (
    <article className="card p-6 sm:p-8">
      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
        Documents contractuels
      </p>
      <h1 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
        Conditions générales de vente et d&apos;utilisation
      </h1>
      <p className="mt-2 text-xs font-semibold text-muted">
        Dernière mise à jour : {LEGAL_UPDATED_AT} — version {LEGAL_VERSION}
      </p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink-soft">
        <section>
          <h2 className="text-base font-bold text-ink">Préambule</h2>
          <p className="mt-2">
            Les présentes conditions générales de vente et d&apos;utilisation (« CGV/CGU ») régissent
            l&apos;utilisation du site Civic et la souscription à l&apos;Accès Premium. Elles
            s&apos;appliquent à toute personne utilisant le service, et particulièrement aux
            consommateurs au sens du Code de la consommation. Toute commande implique
            l&apos;acceptation pleine et entière des présentes conditions, dont l&apos;utilisateur
            reconnaît avoir pris connaissance avant paiement.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">1. Éditeur et service</h2>
          <p className="mt-2">
            Le service est édité par <LegalValue value={site.legalPublisherName} />,{" "}
            <LegalValue value={site.legalPublisherAddress} />, contact :{" "}
            <LegalValue value={site.legalContactEmail} />. Civic est une plateforme indépendante
            d&apos;entraînement à l&apos;examen civique français (QCM, fiches de théorie et examens
            blancs). Elle n&apos;est pas affiliée au ministère de l&apos;Intérieur ni à un organisme
            officiel. Le contenu est pédagogique et ne garantit pas la réussite à l&apos;examen.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">2. Contenu gratuit et Accès Premium</h2>
          <p className="mt-2">
            L&apos;accès gratuit comprend le module « Principes et valeurs de la République »
            (théorie, entraînement et révisions). L&apos;Accès Premium débloque les autres modules
            (Système institutionnel et politique, Droits et devoirs, Histoire, géographie et
            culture, Vivre dans la société française), les examens blancs et les révisions
            correspondantes, selon les réglages de la plateforme. L&apos;éditeur peut faire évoluer
            les contenus et fonctionnalités sans réduire l&apos;accès déjà payé.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">3. Prix et durée de l&apos;Accès Premium</h2>
          <p className="mt-2">
            L&apos;Accès Premium est proposé au prix de <strong>{price} TTC</strong> pour une durée de{" "}
            {PREMIUM_ACCESS_MONTHS} mois. Il s&apos;agit d&apos;un <strong>paiement unique</strong>,
            <strong> sans reconduction automatique</strong> : l&apos;accès prend fin à la date
            d&apos;échéance indiquée dans l&apos;espace personnel. Le renouvellement est manuel. En
            cas de renouvellement avant l&apos;échéance, la nouvelle période de {PREMIUM_ACCESS_MONTHS}{" "}
            mois s&apos;ajoute à la date de fin en cours. Le prix est indiqué TTC ; la TVA
            applicable, le cas échéant, est celle en vigueur au jour de la commande. L&apos;éditeur
            peut modifier ses tarifs pour l&apos;avenir, sans effet sur un accès déjà payé.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">4. Commande et paiement</h2>
          <p className="mt-2">
            La commande est passée en ligne via le paiement sécurisé <strong>Stripe</strong>. Les
            moyens de paiement acceptés sont ceux proposés par Stripe Checkout (notamment carte
            bancaire, SEPA ou Link). L&apos;utilisateur doit être majeur et accepter les présentes
            CGV ainsi que la politique de confidentialité avant de payer. Les données bancaires
            sont traitées directement par Stripe et ne sont jamais stockées sur nos serveurs.
            L&apos;accès est activé après confirmation du paiement par Stripe. Une facture
            électronique est générée via Stripe et peut être obtenue par l&apos;utilisateur.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">5. Droit de rétractation</h2>
          <p className="mt-2">
            Conformément à l&apos;article L. 221-18 du Code de la consommation, le consommateur
            dispose en principe d&apos;un délai de 14 jours pour exercer son droit de rétractation
            sans avoir à motiver sa décision. Toutefois, l&apos;Accès Premium est un service
            numérique à exécution immédiate : pour que l&apos;accès soit activé sans délai,
            l&apos;utilisateur demande expressément l&apos;exécution immédiate du service et
            reconnaît renoncer à son droit de rétractation, conformément à l&apos;article L. 221-28
            13° du Code de la consommation. Cette demande résulte de la case à cocher obligatoire
            avant paiement et est horodatée avec la version des CGV lors de la commande. Sans cette
            case, la commande n&apos;est pas possible. Pour toute demande de rétractation valable
            ou de remboursement, l&apos;utilisateur contacte l&apos;éditeur à l&apos;adresse{" "}
            <LegalValue value={site.legalContactEmail} /> ; le remboursement intervient dans les 14
            jours suivant la demande, via le moyen de paiement initial, sous réserve des
            exceptions légales.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">6. Conformité et garanties légales</h2>
          <p className="mt-2">
            L&apos;éditeur fournit le service avec diligence raisonnable et met à disposition les
            garanties légales de conformité et de délivrance applicables aux services numériques
            (notamment articles L. 217-3 et suivants du Code de la consommation). En cas de
            non-conformité signalée, l&apos;utilisateur peut demander la mise en conformité, une
            réduction du prix ou la résolution du contrat dans les conditions prévues par la loi.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">
            7. Compte personnel et une seule session active
          </h2>
          <p className="mt-2">
            Le compte et l&apos;Accès Premium sont strictement personnels et non cessibles. Pour
            les comptes apprenants, une seule session peut être active à la fois : toute nouvelle
            connexion depuis un autre appareil déconnecte automatiquement la session précédente.
            L&apos;utilisateur doit garder ses identifiants confidentiels. Toute utilisation
            partagée, toute revente ou tout contournement technique pourra entraîner la suspension
            du compte, dans le respect des droits du consommateur et des règles légales.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">
            8. Demandes d&apos;accès gratuit accordées par l&apos;administrateur
          </h2>
          <p className="mt-2">
            Un utilisateur qui ne peut pas payer peut adresser une demande motivée depuis la page
            Premium. L&apos;administrateur examine la demande et peut, de manière discrétionnaire,
            accorder un accès gratuit pour une durée déterminée (30 jours, 90 jours, 1 an) ou
            illimitée. Cet accès est personnel, non transférable et sans contrepartie ; il ne
            constitue pas une vente et peut être retiré en cas d&apos;abus ou d&apos;utilisation
            contraire aux présentes conditions.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">9. Disponibilité et responsabilité</h2>
          <p className="mt-2">
            Le service est accessible en principe 24h/24, sous réserve des opérations de
            maintenance, des mises à jour et des événements indépendants de la volonté de
            l&apos;éditeur. L&apos;éditeur ne garantit pas l&apos;absence d&apos;interruption
            temporaire ni la réussite à l&apos;examen. Sa responsabilité ne peut être engagée
            qu&apos;en cas de faute prouvée et pour les dommages directs prévisibles ; les
            limitations non autorisées par la loi ne s&apos;appliquent pas.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">10. Données personnelles</h2>
          <p className="mt-2">
            Les traitements de données personnelles sont décrits dans la{" "}
            <Link href="/legal/confidentialite" className="font-semibold text-brand-700 underline">
              politique de confidentialité
            </Link>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">11. Médiation et litiges</h2>
          <p className="mt-2">
            En cas de réclamation, l&apos;utilisateur peut contacter l&apos;éditeur à{" "}
            <LegalValue value={site.legalContactEmail} />. Après réponse écrite, le consommateur
            peut recourir gratuitement au médiateur de la consommation désigné par l&apos;éditeur :{" "}
            <LegalValue value={site.legalMediatorName} />,{" "}
            <LegalValue value={site.legalMediatorWebsite} />. À défaut d&apos;accord amiable, les
            tribunaux français sont compétents pour les litiges avec les consommateurs, selon les
            règles légales et de jurisprudence applicables.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">12. Âge et mineurs</h2>
          <p className="mt-2">
            L&apos;achat de l&apos;Accès Premium est réservé aux personnes âgées de 18 ans et plus.
            Le service n&apos;est pas conçu pour les enfants de moins de 15 ans ; tout compte d&apos;un
            mineur de 15 à 17 ans doit être créé et utilisé sous la responsabilité de ses
            représentants légaux.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">13. Modification des conditions</h2>
          <p className="mt-2">
            Les présentes CGV/CGU peuvent être mises à jour ; la version applicable à un achat est
            celle acceptée au moment de la commande. La date de dernière mise à jour figure en tête
            du présent document.
          </p>
        </section>
      </div>
    </article>
  );
}
