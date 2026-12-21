// Extracted verbatim from seed.ts
export const MODULES = [
  {
    code: "valeurs",
    order: 1,
    icon: "Scale",
    color: "#c2410c",
    isPremium: false,
    label: {
      fr: "Principes et valeurs de la République",
      bn: "প্রজাতন্ত্রের নীতি ও মূল্যবোধ",
      en: "Principles and values of the Republic",
      ar: "مبادئ وقيم الجمهورية",
    },
    description: {
      fr: "Devise, symboles, laïcité et mises en situation.",
      bn: "নীতিবাক্য, প্রতীক, ধর্মনিরপেক্ষতা ও পরিস্থিতিভিত্তিক প্রশ্ন।",
      en: "Motto, symbols, secularism and situational questions.",
      ar: "الشعار والرموز والعلمانية وأسئلة المواقف.",
    },
  },
  {
    code: "institutions",
    order: 2,
    icon: "Landmark",
    color: "#1d4ed8",
    isPremium: true,
    label: {
      fr: "Système institutionnel et politique",
      bn: "প্রাতিষ্ঠানিক ও রাজনৈতিক ব্যবস্থা",
      en: "Institutional and political system",
      ar: "النظام المؤسسي والسياسي",
    },
    description: {
      fr: "Démocratie, droit de vote, organisation de l'État et Union européenne.",
      bn: "গণতন্ত্র, ভোটাধিকার, রাষ্ট্রের সংগঠন ও ইউরোপীয় ইউনিয়ন।",
      en: "Democracy, voting rights, the organisation of the State and the European Union.",
      ar: "الديمقراطية وحق التصويت وتنظيم الدولة والاتحاد الأوروبي.",
    },
  },
  {
    code: "droits",
    order: 3,
    icon: "ShieldCheck",
    color: "#15803d",
    isPremium: true,
    label: {
      fr: "Droits et devoirs",
      bn: "অধিকার ও কর্তব্য",
      en: "Rights and duties",
      ar: "الحقوق والواجبات",
    },
    description: {
      fr: "Droits fondamentaux, obligations et mises en situation.",
      bn: "মৌলিক অধিকার, বাধ্যবাধকতা ও পরিস্থিতিভিত্তিক প্রশ্ন।",
      en: "Fundamental rights, obligations and situational questions.",
      ar: "الحقوق الأساسية والالتزامات وأسئلة المواقف.",
    },
  },
  {
    code: "histoire",
    order: 4,
    icon: "BookOpen",
    color: "#7c3aed",
    isPremium: true,
    label: {
      fr: "Histoire, géographie et culture",
      bn: "ইতিহাস, ভূগোল ও সংস্কৃতি",
      en: "History, geography and culture",
      ar: "التاريخ والجغرافيا والثقافة",
    },
    description: {
      fr: "Grandes périodes, personnages, territoires et patrimoine.",
      bn: "প্রধান যুগ, ব্যক্তিত্ব, অঞ্চল ও ঐতিহ্য।",
      en: "Major periods, figures, territories and heritage.",
      ar: "الفترات الكبرى والشخصيات والأقاليم والتراث.",
    },
  },
  {
    code: "vivre",
    order: 5,
    icon: "Home",
    color: "#db2777",
    isPremium: true,
    label: {
      fr: "Vivre dans la société française",
      bn: "ফরাসি সমাজে জীবন",
      en: "Living in French society",
      ar: "الحياة في المجتمع الفرنسي",
    },
    description: {
      fr: "Démarches, santé, emploi et parentalité.",
      bn: "প্রশাসনিক কাজ, স্বাস্থ্য, কর্মসংস্থান ও পিতৃত্ব-মাতৃত্ব।",
      en: "Administrative steps, health, employment and parenthood.",
      ar: "الإجراءات الإدارية والصحة والعمل والأبوة.",
    },
  },
];

export const SUBMODULES = [
  { code: "valeurs-symboles", module: "valeurs", order: 1, quota: 3, label: { fr: "Devise et symboles", bn: "নীতিবাক্য ও প্রতীক", en: "Motto and symbols", ar: "الشعار والرموز" } },
  { code: "valeurs-laicite", module: "valeurs", order: 2, quota: 2, label: { fr: "Laïcité", bn: "ধর্মনিরপেক্ষতা", en: "Secularism", ar: "العلمانية" } },
  { code: "valeurs-situations", module: "valeurs", order: 3, quota: 6, label: { fr: "Mises en situation", bn: "পরিস্থিতিভিত্তিক প্রশ্ন", en: "Situational questions", ar: "أسئلة المواقف" } },
  { code: "democratie-vote", module: "institutions", order: 1, quota: 3, label: { fr: "Démocratie et droit de vote", bn: "গণতন্ত্র ও ভোটাধিকার", en: "Democracy and voting", ar: "الديمقراطية والتصويت" } },
  { code: "organisation-republique", module: "institutions", order: 2, quota: 2, label: { fr: "Organisation de la République", bn: "প্রজাতন্ত্রের সংগঠন", en: "Organisation of the Republic", ar: "تنظيم الجمهورية" } },
  { code: "institutions-europeennes", module: "institutions", order: 3, quota: 1, label: { fr: "Institutions européennes", bn: "ইউরোপীয় প্রতিষ্ঠান", en: "European institutions", ar: "المؤسسات الأوروبية" } },
  { code: "droits-fondamentaux", module: "droits", order: 1, quota: 2, label: { fr: "Droits fondamentaux", bn: "মৌলিক অধিকার", en: "Fundamental rights", ar: "الحقوق الأساسية" } },
  { code: "obligations-devoirs", module: "droits", order: 2, quota: 3, label: { fr: "Obligations et devoirs", bn: "বাধ্যবাধকতা ও কর্তব্য", en: "Obligations and duties", ar: "الالتزامات والواجبات" } },
  { code: "droits-situations", module: "droits", order: 3, quota: 6, label: { fr: "Mises en situation", bn: "পরিস্থিতিভিত্তিক প্রশ্ন", en: "Situational questions", ar: "أسئلة المواقف" } },
  { code: "histoire", module: "histoire", order: 1, quota: 3, label: { fr: "Histoire", bn: "ইতিহাস", en: "History", ar: "التاريخ" } },
  { code: "geographie", module: "histoire", order: 2, quota: 3, label: { fr: "Géographie", bn: "ভূগোল", en: "Geography", ar: "الجغرافيا" } },
  { code: "patrimoine", module: "histoire", order: 3, quota: 2, label: { fr: "Culture et patrimoine", bn: "সংস্কৃতি ও ঐতিহ্য", en: "Culture and heritage", ar: "الثقافة والتراث" } },
  { code: "demarches", module: "vivre", order: 1, quota: 1, label: { fr: "Démarches administratives", bn: "প্রশাসনিক কাজকর্ম", en: "Administrative procedures", ar: "الإجراءات الإدارية" } },
  { code: "sante", module: "vivre", order: 2, quota: 1, label: { fr: "Santé", bn: "স্বাস্থ্য", en: "Health", ar: "الصحة" } },
  { code: "emploi", module: "vivre", order: 3, quota: 1, label: { fr: "Emploi", bn: "কর্মসংস্থান", en: "Employment", ar: "العمل" } },
  { code: "parentalite", module: "vivre", order: 4, quota: 1, label: { fr: "Parentalité et école", bn: "পিতৃত্ব-মাতৃত্ব ও স্কুল", en: "Parenthood and school", ar: "الأبوة والمدرسة" } },
];

export interface SeedTheory {
  submodule: string;
  title: string;
  body: string;
  readingMinutes: number;
}

export const THEORIES: SeedTheory[] = [
  {
    submodule: "valeurs-symboles",
    title: "La devise et les symboles de la République",
    readingMinutes: 3,
    body: `
      <h2>Les symboles officiels</h2>
      <p>La République française s'incarne dans des symboles partagés : le drapeau tricolore <strong>bleu, blanc, rouge</strong>, l'hymne national <em>La Marseillaise</em>, la devise <strong>« Liberté, Égalité, Fraternité »</strong>, Marianne et le coq gaulois.</p>
      <h2>La fête nationale</h2>
      <p>Le <strong>14 juillet</strong> commémore la prise de la Bastille en 1789 et la Fête de la Fédération de 1790. Ces symboles rappellent les valeurs communes de la nation.</p>
      <ul>
        <li>Drapeau : bleu, blanc, rouge</li>
        <li>Hymne : La Marseillaise</li>
        <li>Devise : Liberté, Égalité, Fraternité</li>
        <li>Fête nationale : 14 juillet</li>
      </ul>
    `,
  },
  {
    submodule: "valeurs-laicite",
    title: "La laïcité",
    readingMinutes: 3,
    body: `
      <h2>Un principe de la République</h2>
      <p>La laïcité garantit la liberté de conscience et l'égalité de tous devant la loi, sans distinction de religion. La loi de séparation des Églises et de l'État date de <strong>1905</strong>.</p>
      <h2>Dans la vie quotidienne</h2>
      <p>L'État est neutre et ne favorise aucune religion. Les agents publics et les élèves des écoles publiques ne doivent pas porter de signes religieux ostensibles. Chacun reste libre de pratiquer ou non une religion, dans le respect de l'ordre public.</p>
    `,
  },
  {
    submodule: "valeurs-situations",
    title: "Les valeurs dans les situations du quotidien",
    readingMinutes: 3,
    body: `
      <h2>Respect et égalité</h2>
      <p>Vivre ensemble suppose de respecter autrui, ses convictions et sa dignité. L'égalité entre les femmes et les hommes est une valeur et un droit fondamental : elle s'applique au travail, dans la famille et dans l'espace public.</p>
      <h2>Fraternité et solidarité</h2>
      <p>La fraternité invite à l'entraide et à la solidarité, par exemple envers les personnes âgées, malades ou en difficulté. Les discriminations, le harcèlement et la violence sont interdits.</p>
      <ul>
        <li>Respecter les autres et les règles communes</li>
        <li>Refuser les discriminations et les stéréotypes</li>
        <li>Agir avec civilité et solidarité</li>
      </ul>
    `,
  },
  {
    submodule: "democratie-vote",
    title: "La démocratie et le droit de vote",
    readingMinutes: 3,
    body: `
      <h2>Le suffrage universel</h2>
      <p>En France, la souveraineté nationale appartient au peuple, qui l'exerce par ses représentants et par la voie du référendum. Tout citoyen français âgé de <strong>18 ans</strong> et jouissant de ses droits civils et politiques peut voter.</p>
      <h2>Les élections</h2>
      <p>Le vote est personnel, libre, secret et égal. Les principales élections sont présidentielle, législatives, sénatoriales, régionales, départementales, municipales et européennes. L'abstention consiste à ne pas voter.</p>
    `,
  },
  {
    submodule: "organisation-republique",
    title: "L'organisation de la République",
    readingMinutes: 4,
    body: `
      <h2>La Constitution et les pouvoirs</h2>
      <p>La Constitution de la <strong>Ve République</strong> date de <strong>1958</strong>. Elle organise la séparation des pouvoirs : le Président de la République et le gouvernement exercent le pouvoir exécutif, le Parlement (Assemblée nationale et Sénat) vote la loi, et la justice est indépendante.</p>
      <h2>Les collectivités territoriales</h2>
      <p>La France est une République indivisible, laïque, démocratique et sociale. Les communes, départements et régions disposent de compétences propres. Le Conseil constitutionnel veille au respect de la Constitution.</p>
    `,
  },
  {
    submodule: "institutions-europeennes",
    title: "Les institutions de l'Union européenne",
    readingMinutes: 3,
    body: `
      <h2>L'Union européenne</h2>
      <p>L'Union européenne regroupe <strong>27 États membres</strong>. Ses institutions principales sont le Parlement européen, la Commission européenne, le Conseil de l'Union européenne, le Conseil européen et la Cour de justice de l'Union européenne.</p>
      <h2>La vie européenne</h2>
      <p>L'euro est la monnaie de nombreux États membres, dont la France. L'espace Schengen permet la libre circulation des personnes. L'Union européenne repose sur la dignité humaine, la liberté, la démocratie, l'État de droit et le respect des droits fondamentaux.</p>
    `,
  },
  {
    submodule: "droits-fondamentaux",
    title: "Les droits fondamentaux",
    readingMinutes: 3,
    body: `
      <h2>Des droits garantis</h2>
      <p>La Déclaration des droits de l'homme et du citoyen de <strong>1789</strong> et la Constitution garantissent les libertés fondamentales : liberté d'expression et d'opinion, liberté de conscience, égalité devant la loi, sûreté, droit de propriété et présomption d'innocence.</p>
      <h2>Des droits protégés</h2>
      <p>Les libertés s'exercent dans le respect des droits d'autrui et de l'ordre public. La France est liée par la Convention européenne des droits de l'homme. Les discriminations sont interdites par la loi.</p>
    `,
  },
  {
    submodule: "obligations-devoirs",
    title: "Les obligations et les devoirs",
    readingMinutes: 3,
    body: `
      <h2>Des devoirs envers la société</h2>
      <p>Vivre en France implique de respecter les lois et les valeurs de la République, de payer ses impôts, de respecter autrui et les biens publics, et de ne pas commettre de discriminations ou de violences.</p>
      <h2>École, défense et solidarité</h2>
      <p>L'instruction est obligatoire de <strong>3 à 16 ans</strong>. Le recensement citoyen est obligatoire à 16 ans et la journée défense et citoyenneté (JDC) complète ce parcours. Chacun contribue aussi à la protection de l'environnement et à la solidarité nationale.</p>
    `,
  },
  {
    submodule: "droits-situations",
    title: "Les droits en situation",
    readingMinutes: 4,
    body: `
      <h2>Au travail et dans l'espace public</h2>
      <p>Chacun a droit au respect de sa vie privée, de sa dignité et de ses convictions. Le droit de grève et la liberté d'association sont garantis. Le harcèlement moral ou sexuel et les discriminations à l'embauche ou au travail sont interdits.</p>
      <h2>Laïcité et neutralité</h2>
      <p>Les usagers des services publics ont droit à la neutralité des agents publics. Dans l'entreprise, les convictions religieuses ou politiques ne doivent pas gêner le bon fonctionnement du service ou la liberté d'autrui. En cas de conflit, le dialogue et la loi sont les références.</p>
    `,
  },
  {
    submodule: "histoire",
    title: "Les grandes dates de l'histoire de France",
    readingMinutes: 4,
    body: `
      <h2>Dates repères</h2>
      <ul>
        <li><strong>1789</strong> : Révolution française, prise de la Bastille et Déclaration des droits de l'homme et du citoyen.</li>
        <li><strong>1905</strong> : loi de séparation des Églises et de l'État.</li>
        <li><strong>1945</strong> : les femmes obtiennent le droit de vote.</li>
        <li><strong>1958</strong> : Constitution de la Ve République.</li>
        <li><strong>1962</strong> : indépendance de l'Algérie.</li>
        <li><strong>2002</strong> : l'euro devient la monnaie courante en France.</li>
      </ul>
      <p>La France a aussi une histoire européenne et mondiale marquée par les deux guerres mondiales, la construction européenne et la décolonisation.</p>
    `,
  },
  {
    submodule: "geographie",
    title: "La géographie de la France",
    readingMinutes: 4,
    body: `
      <h2>Le territoire</h2>
      <p>La France est présente sur plusieurs continents grâce à l'outre-mer. La France métropolitaine est bordée par l'océan Atlantique, la Manche et la mer Méditerranée. Sa capitale est <strong>Paris</strong> et le pays compte <strong>18 régions</strong> (13 en métropole et 5 d'outre-mer).</p>
      <h2>Reliefs et fleuves</h2>
      <p>Les principaux massifs sont les Alpes, les Pyrénées, le Massif central, les Vosges et le Jura. Les grands fleuves sont la Seine, la Loire, le Rhône, la Garonne et le Rhin. La France partage des frontières avec huit pays européens et, en Guyane, avec le Brésil et le Suriname.</p>
    `,
  },
  {
    submodule: "patrimoine",
    title: "La culture et le patrimoine français",
    readingMinutes: 3,
    body: `
      <h2>Un patrimoine riche</h2>
      <p>La France possède de nombreux monuments et sites célèbres : la tour Eiffel, le musée du Louvre, le château de Versailles, le Mont-Saint-Michel, Notre-Dame de Paris et de nombreux sites classés au patrimoine mondial de l'UNESCO.</p>
      <h2>Langue et traditions</h2>
      <p>Le français est la langue officielle de la République. La culture française se nourrit de la littérature, du cinéma, de la gastronomie, de la musique et des fêtes traditionnelles. Partager ce patrimoine favorise le vivre-ensemble.</p>
    `,
  },
  {
    submodule: "demarches",
    title: "Les démarches administratives",
    readingMinutes: 3,
    body: `
      <h2>Où s'adresser ?</h2>
      <p>La mairie délivre les actes d'état civil et les cartes d'identité ou passeports. La préfecture et les sous-préfectures traitent les titres de séjour et l'asile. Les impôts sont gérés par les services fiscaux.</p>
      <h2>Services en ligne</h2>
      <p>Le site <strong>service-public.fr</strong> et FranceConnect facilitent les démarches administratives. Pour la santé, il faut s'inscrire à la protection universelle maladie (PUMa) et créer un compte sur ameli.fr. Conserver ses justificatifs et respecter les délais est essentiel.</p>
    `,
  },
  {
    submodule: "sante",
    title: "La santé",
    readingMinutes: 3,
    body: `
      <h2>L'accès aux soins</h2>
      <p>La Sécurité sociale rembourse une partie des frais médicaux. La <strong>carte Vitale</strong> permet d'être remboursé rapidement. Choisir un médecin traitant et consulter régulièrement favorise le suivi médical.</p>
      <h2>Urgences et prévention</h2>
      <p>Le 15 correspond au SAMU, le 18 aux pompiers et le 112 aux urgences européennes. La prévention passe par les vaccinations, l'hygiène et le dépistage. En cas de doute, il ne faut pas hésiter à consulter un professionnel de santé.</p>
    `,
  },
  {
    submodule: "emploi",
    title: "L'emploi et le droit du travail",
    readingMinutes: 3,
    body: `
      <h2>Le contrat de travail</h2>
      <p>Le contrat de travail unit un employeur et un salarié. Le CDI est un contrat à durée indéterminée ; le CDD a une durée déterminée. Le salarié bénéficie d'un salaire au moins égal au <strong>SMIC</strong>, de congés payés et de la protection sociale.</p>
      <h2>Recherche d'emploi et formation</h2>
      <p>France Travail (anciennement Pôle emploi) accompagne les demandeurs d'emploi et propose des formations. La formation professionnelle permet d'acquérir de nouvelles compétences. Le droit du travail protège contre les discriminations et encadre les conditions de travail.</p>
    `,
  },
  {
    submodule: "parentalite",
    title: "La parentalité, l'école et la famille",
    readingMinutes: 3,
    body: `
      <h2>L'école républicaine</h2>
      <p>L'instruction est obligatoire de <strong>3 à 16 ans</strong>. L'école publique est gratuite, laïque et ouverte à tous. Les parents ont le devoir d'inscrire leur enfant et de veiller à son assiduité.</p>
      <h2>La famille</h2>
      <p>L'autorité parentale appartient aux parents et implique de protéger, éduquer et respecter les droits de l'enfant. La CAF verse certaines aides sociales et familiales. Les congés maternité et paternité accompagnent la naissance. Respecter les règles de l'école et participer à la vie scolaire favorise la réussite de l'enfant.</p>
    `,
  },
];

export const EXAM_TYPES = [
  {
    code: "CSP" as const,
    minLevel: "A2",
    order: 1,
    questionCount: 40,
    durationSec: 45 * 60,
    label: {
      fr: "Carte de séjour pluriannuelle",
      bn: "বহুবর্ষী বাসিন্দা কার্ড",
      en: "Multi-year residence permit",
      ar: "بطاقة إقامة متعددة السنوات",
    },
  },
  {
    code: "CR" as const,
    minLevel: "B1",
    order: 2,
    questionCount: 40,
    durationSec: 45 * 60,
    label: {
      fr: "Carte de résident",
      bn: "বাসিন্দা কার্ড",
      en: "Residence card",
      ar: "بطاقة مقيم",
    },
  },
  {
    code: "NAT" as const,
    minLevel: "B2",
    order: 3,
    questionCount: 40,
    durationSec: 45 * 60,
    label: {
      fr: "Naturalisation",
      bn: "নাগরিকত্ব",
      en: "Naturalisation",
      ar: "الجنسية",
    },
  },
];
