import Link from "next/link";
import { LegalValue } from "@/components/legal-value";
import { LEGAL_UPDATED_AT, LEGAL_VERSION } from "@/lib/premium-shared";
import { getSiteSettings } from "@/lib/site-settings";

export const metadata = {
  title: "Politique de confidentialité — Civic",
  description: "Politique de confidentialité et cookies de Civic (RGPD).",
};

const tableClass = "w-full border-collapse text-left text-xs";
const thClass = "border-b border-line bg-stone-50 px-2.5 py-2 font-bold text-ink";
const tdClass = "border-b border-line px-2.5 py-2 align-top text-ink-soft";

export default async function ConfidentialitePage() {
  const site = await getSiteSettings();

  return (
    <article className="card p-6 sm:p-8">
      <p className="text-[11px] font-bold uppercase tracking-wide text-brand-700">
        Protection des données
      </p>
      <h1 className="mt-1 font-serif text-3xl font-extrabold tracking-tight text-ink">
        Politique de confidentialité
      </h1>
      <p className="mt-2 text-xs font-semibold text-muted">
        Dernière mise à jour : {LEGAL_UPDATED_AT} — version {LEGAL_VERSION}
      </p>

      <div className="mt-6 space-y-6 text-sm leading-relaxed text-ink-soft">
        <section>
          <h2 className="text-base font-bold text-ink">1. Responsable de traitement</h2>
          <p className="mt-2">
            Le responsable de traitement des données collectées sur Civic est :{" "}
            <strong>
              <LegalValue value={site.legalPublisherName} />
            </strong>
            , <LegalValue value={site.legalPublisherAddress} />. Contact pour toute question ou
            demande relative à vos données personnelles :{" "}
            <LegalValue value={site.legalContactEmail} />.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">2. Principes et base légale</h2>
          <p className="mt-2">
            Civic traite vos données conformément au Règlement général sur la protection des
            données (RGPD — règlement UE 2016/679) et à la loi française Informatique et Libertés
            du 6 janvier 1978 modifiée. Nous collectons uniquement les données nécessaires au
            fonctionnement du service et ne vendons ni ne louons vos données à des tiers.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">3. Données collectées, finalités et durées</h2>
          <div className="mt-3 overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Catégorie</th>
                  <th className={thClass}>Données / finalité</th>
                  <th className={thClass}>Base légale</th>
                  <th className={thClass}>Durée de conservation</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={tdClass}>
                    <strong>Compte et authentification</strong>
                  </td>
                  <td className={tdClass}>
                    Nom, adresse e-mail, mot de passe stocké sous forme hachée par Better Auth,
                    identifiants de connexion Google si vous utilisez ce moyen. Finalité :
                    création et gestion du compte, authentification.
                  </td>
                  <td className={tdClass}>Exécution du contrat (art. 6.1.b RGPD)</td>
                  <td className={tdClass}>
                    Durée de vie du compte, puis suppression après 3 ans d&apos;inactivité.
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Progression pédagogique</strong>
                  </td>
                  <td className={tdClass}>
                    Réponses, tentatives d&apos;examen, progression, révisions programmées,
                    réglages d&apos;apprentissage (langue, objectifs, date d&apos;examen
                    éventuelle). Finalité : suivi et personnalisation de l&apos;apprentissage.
                  </td>
                  <td className={tdClass}>Exécution du contrat (art. 6.1.b RGPD)</td>
                  <td className={tdClass}>Durée de vie du compte.</td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Paiements et facturation</strong>
                  </td>
                  <td className={tdClass}>
                    Identifiant de session et de paiement Stripe, montant, devise, statut du
                    paiement, e-mail de facturation, numéro de facture et liens de consultation ou
                    de téléchargement de la facture, date d&apos;acceptation des CGV, date de
                    renonciation au droit de rétractation, version des CGV. Aucune donnée de carte
                    bancaire n&apos;est stockée sur nos serveurs. Finalité : traitement des achats,
                    preuve des consentements et facturation.
                  </td>
                  <td className={tdClass}>
                    Exécution du contrat (art. 6.1.b) et obligation légale comptable et fiscale
                    (art. 6.1.c)
                  </td>
                  <td className={tdClass}>
                    Pièces comptables et factures : 10 ans (art. L. 123-22 du Code de commerce).
                    Autres données de paiement : durée nécessaire à la gestion et à la preuve.
                  </td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Demandes d&apos;accès gratuit</strong>
                  </td>
                  <td className={tdClass}>
                    Message motivé, statut de la demande, note de l&apos;administrateur, date de
                    décision. Finalité : examen de la demande et attribution éventuelle d&apos;un
                    accès gratuit.
                  </td>
                  <td className={tdClass}>
                    Consentement de l&apos;utilisateur et intérêt légitime de l&apos;éditeur
                    (art. 6.1.a et 6.1.f RGPD)
                  </td>
                  <td className={tdClass}>Jusqu&apos;à 2 ans après la décision.</td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Signalements de questions</strong>
                  </td>
                  <td className={tdClass}>
                    Motif, message, identifiant de la question, statut et date de traitement ;
                    identifiant de l&apos;auteur si vous êtes connecté (visiteur anonyme sinon).
                    Finalité : vérification des erreurs signalées.
                  </td>
                  <td className={tdClass}>Intérêt légitime de l&apos;éditeur (art. 6.1.f RGPD)</td>
                  <td className={tdClass}>12 mois après la clôture du signalement.</td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Demandes de devis organismes</strong>
                  </td>
                  <td className={tdClass}>
                    Nom de la structure, nom et coordonnées de la personne de contact, nombre
                    d&apos;apprenants et message. Finalité : réponse aux demandes de devis et
                    gestion de la relation commerciale.
                  </td>
                  <td className={tdClass}>
                    Mesures précontractuelles et exécution du contrat (art. 6.1.b RGPD)
                  </td>
                  <td className={tdClass}>3 ans à compter du dernier contact.</td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <strong>Sécurité et limitation d&apos;appareil</strong>
                  </td>
                  <td className={tdClass}>
                    Jeton de session, adresse IP, identifiant navigateur (user-agent), dates de
                    connexion et historique des connexions (date, adresse IP, appareil), pour
                    assurer la sécurité du compte, limiter l&apos;accès à une seule session active
                    par compte apprenant et permettre au support de tracer les connexions.
                    L&apos;administrateur peut consulter ces données de connexion, de paiement et
                    de facturation pour la gestion et le support du service. Finalité : sécurité,
                    prévention du partage de compte, gestion et support.
                  </td>
                  <td className={tdClass}>Intérêt légitime (art. 6.1.f RGPD)</td>
                  <td className={tdClass}>
                    Durée de vie de la session (30 jours maximum) ; suppression à la déconnexion ou
                    lors d&apos;une nouvelle connexion. Historique des connexions conservé 12 mois.
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">4. Destinataires et sous-traitants</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              <strong>Stripe</strong> (Stripe Payments Europe Ltd, Irlande ; et Stripe, Inc. pour
              certaines opérations) : traitement des paiements et génération des factures. Stripe
              agit en qualité de sous-traitant et traite les données de carte directement sur ses
              systèmes. Voir la politique de confidentialité de Stripe.
            </li>
            <li>
              <strong>Hébergeur :</strong> <LegalValue value={site.legalHostName} />,{" "}
              <LegalValue value={site.legalHostAddress} />, qui héberge le site et la base de
              données.
            </li>
            <li>
              Administrateurs de la plateforme, dans la limite de leurs fonctions (gestion des
              comptes et des demandes d&apos;accès).
            </li>
            <li>
              Autorités administratives ou judiciaires, lorsque la loi l&apos;exige.
            </li>
          </ul>
          <p className="mt-2">
            Certains prestataires (notamment Stripe) peuvent traiter des données en dehors de
            l&apos;Espace économique européen. Ces transferts sont encadrés par des garanties
            appropriées prévues par le RGPD (clauses contractuelles types et/ou décision
            d&apos;adéquation, notamment le cadre de protection des données UE-États-Unis lorsque
            applicable).
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">5. Cookies et traceurs</h2>
          <p className="mt-2">
            Le site utilise uniquement des cookies strictement nécessaires à son fonctionnement.
            Aucun cookie publicitaire, analytique ou de suivi n&apos;est déposé ; en conséquence,
            aucun bandeau de consentement n&apos;est requis pour ces cookies essentiels.
          </p>
          <div className="mt-3 overflow-x-auto">
            <table className={tableClass}>
              <thead>
                <tr>
                  <th className={thClass}>Cookie</th>
                  <th className={thClass}>Finalité</th>
                  <th className={thClass}>Durée</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className={tdClass}>
                    <code>better-auth.session_token</code> (préfixé <code>__Secure-</code> en
                    HTTPS)
                  </td>
                  <td className={tdClass}>
                    Maintenir la session authentifiée ; attribut HttpOnly, SameSite=Lax.
                  </td>
                  <td className={tdClass}>30 jours maximum</td>
                </tr>
                <tr>
                  <td className={tdClass}>
                    <code>civic_lang</code>
                  </td>
                  <td className={tdClass}>
                    Mémoriser la langue d&apos;interface choisie.
                  </td>
                  <td className={tdClass}>1 an</td>
                </tr>
              </tbody>
            </table>
          </div>
          <p className="mt-2">
            Lors du paiement, vous êtes redirigé vers le site sécurisé de Stripe, qui peut déposer
            ses propres cookies de fonctionnement sur son domaine. Si des outils non essentiels
            étaient ajoutés ultérieurement, un consentement préalable serait recueilli.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">6. Vos droits</h2>
          <p className="mt-2">
            Vous disposez des droits suivants sur vos données : droit d&apos;accès, de
            rectification, d&apos;effacement, de limitation, d&apos;opposition, de portabilité et de
            retrait de votre consentement lorsque celui-ci est la base du traitement. Vous pouvez
            exercer ces droits en écrivant à{" "}
            <LegalValue value={site.legalContactEmail} />. Une réponse vous sera adressée dans un
            délai d&apos;un mois (prolongeable dans les conditions légales) ; une preuve
            d&apos;identité peut être demandée en cas de doute raisonnable. Vous avez également le
            droit d&apos;introduire une réclamation auprès de la Commission nationale de
            l&apos;informatique et des libertés (CNIL) —{" "}
            <a
              href="https://www.cnil.fr"
              className="font-semibold text-brand-700 underline"
              target="_blank"
              rel="noreferrer"
            >
              www.cnil.fr
            </a>
            .
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">7. Sécurité et décisions automatisées</h2>
          <p className="mt-2">
            Nous mettons en œuvre des mesures techniques et organisationnelles adaptées : HTTPS,
            mots de passe hachés via Better Auth, sessions stockées en base de données, accès
            d&apos;administration restreint, paiement hébergé par Stripe sans stockage de données
            bancaires sur nos serveurs. Les demandes d&apos;accès gratuit sont examinées par un
            administrateur : aucune décision entièrement automatisée n&apos;est prise à votre
            égard.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">8. Mineurs</h2>
          <p className="mt-2">
            Le service n&apos;est pas destiné aux enfants de moins de 15 ans et l&apos;achat de
            l&apos;Accès Premium est réservé aux personnes de 18 ans et plus. Tout compte
            d&apos;un mineur de 15 à 17 ans doit être utilisé avec l&apos;accord de ses
            représentants légaux.
          </p>
        </section>

        <section>
          <h2 className="text-base font-bold text-ink">9. Modification de la politique</h2>
          <p className="mt-2">
            La présente politique peut être mise à jour pour tenir compte de l&apos;évolution du
            service ou de la réglementation. La date de dernière mise à jour et la version figurent
            en tête du document. Pour toute question, consultez les{" "}
            <Link href="/legal/cgv" className="font-semibold text-brand-700 underline">
              conditions générales de vente
            </Link>{" "}
            ou les{" "}
            <Link
              href="/legal/mentions-legales"
              className="font-semibold text-brand-700 underline"
            >
              mentions légales
            </Link>
            .
          </p>
        </section>
      </div>
    </article>
  );
}
