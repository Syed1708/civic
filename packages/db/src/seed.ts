/**
 * Seed modules, submodules, exam types and a starter question bank.
 * Every question carries FR + BN + EN + AR (PS optional).
 */

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

type Tr = { fr: string; bn: string; en: string; ar: string; ps?: string };

interface SeedOption {
  text: Tr;
  correct?: boolean;
}

interface SeedQuestion {
  kind: "KNOWLEDGE" | "SITUATION";
  submodule: string;
  text: Tr;
  explanation: Tr;
  options: SeedOption[];
}

const MODULES = [
  {
    code: "valeurs",
    order: 1,
    icon: "Scale",
    color: "#c2410c",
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

const SUBMODULES = [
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

interface SeedTheory {
  submodule: string;
  title: string;
  body: string;
  readingMinutes: number;
}

const THEORIES: SeedTheory[] = [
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

const QUESTIONS: SeedQuestion[] = [
  // ---------- valeurs-symboles ----------
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Quelle est la devise de la République française ?",
      bn: "ফরাসি প্রজাতন্ত্রের নীতিবাক্য কী?",
      en: "What is the motto of the French Republic?",
      ar: "ما هو شعار الجمهورية الفرنسية؟",
    },
    explanation: {
      fr: "La devise « Liberté, Égalité, Fraternité » est inscrite dans la Constitution et sur les bâtiments publics.",
      bn: "«স্বাধীনতা, সমতা, ভ্রাতৃত্ব» নীতিবাক্যটি সংবিধানে এবং সরকারি ভবনে লেখা থাকে।",
      en: "The motto \"Liberty, Equality, Fraternity\" appears in the Constitution and on public buildings.",
      ar: "شعار «الحرية، المساواة، الأخوة» مكتوب في الدستور وعلى المباني العامة.",
    },
    options: [
      { text: { fr: "Liberté, Égalité, Fraternité", bn: "স্বাধীনতা, সমতা, ভ্রাতৃত্ব", en: "Liberty, Equality, Fraternity", ar: "الحرية، المساواة، الأخوة" }, correct: true },
      { text: { fr: "Liberté, Sécurité, Prospérité", bn: "স্বাধীনতা, নিরাপত্তা, সমৃদ্ধি", en: "Liberty, Security, Prosperity", ar: "الحرية، الأمن، الازدهار" } },
      { text: { fr: "Unité, Travail, Patrie", bn: "ঐক্য, শ্রম, মাতৃভূমি", en: "Unity, Work, Fatherland", ar: "الوحدة، العمل، الوطن" } },
      { text: { fr: "Égalité, Justice, Solidarité", bn: "সমতা, ন্যায়, সংহতি", en: "Equality, Justice, Solidarity", ar: "المساواة، العدالة، التضامن" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Quelles sont les couleurs du drapeau français ?",
      bn: "ফরাসি পতাকার রঙ কী কী?",
      en: "What are the colours of the French flag?",
      ar: "ما هي ألوان العلم الفرنسي؟",
    },
    explanation: {
      fr: "Le drapeau est bleu, blanc, rouge. Le bleu et le rouge sont les couleurs de Paris, le blanc celle de la royauté.",
      bn: "পতাকার রঙ নীল, সাদা, লাল। নীল ও লাল প্যারির রঙ, সাদা রাজতন্ত্রের রঙ।",
      en: "The flag is blue, white and red. Blue and red are the colours of Paris, white was the royal colour.",
      ar: "العلم أزرق وأبيض وأحمر. الأزرق والأحمر هما لونا باريس، والأبيض كان لون الملكية.",
    },
    options: [
      { text: { fr: "Bleu, blanc, rouge", bn: "নীল, সাদা, লাল", en: "Blue, white, red", ar: "أزرق، أبيض، أحمر" }, correct: true },
      { text: { fr: "Bleu, blanc, vert", bn: "নীল, সাদা, সবুজ", en: "Blue, white, green", ar: "أزرق، أبيض، أخضر" } },
      { text: { fr: "Rouge, blanc, vert", bn: "লাল, সাদা, সবুজ", en: "Red, white, green", ar: "أحمر، أبيض، أخضر" } },
      { text: { fr: "Noir, blanc, rouge", bn: "কালো, সাদা, লাল", en: "Black, white, red", ar: "أسود، أبيض، أحمر" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Quel jour est célébrée la fête nationale française ?",
      bn: "ফরাসি জাতীয় দিবস কোন দিন উদযাপিত হয়?",
      en: "On which day is the French national holiday celebrated?",
      ar: "في أي يوم يُحتفل بالعيد الوطني الفرنسي؟",
    },
    explanation: {
      fr: "Le 14 juillet commémore la prise de la Bastille (1789) et la Fête de la Fédération (1790).",
      bn: "১৪ জুলাই বাস্তিল দুর্গের পতন (১৭৮৯) ও ফেডারেশন উৎসব (১৭৯০) স্মরণ করে।",
      en: "14 July commemorates the storming of the Bastille (1789) and the Fête de la Fédération (1790).",
      ar: "يُحيي 14 يوليو ذكرى اقتحام الباستيل (1789) وعيد الاتحاد (1790).",
    },
    options: [
      { text: { fr: "Le 14 juillet", bn: "১৪ জুলাই", en: "14 July", ar: "14 يوليو" }, correct: true },
      { text: { fr: "Le 1er mai", bn: "১ মে", en: "1 May", ar: "1 مايو" } },
      { text: { fr: "Le 11 novembre", bn: "১১ নভেম্বর", en: "11 November", ar: "11 نوفمبر" } },
      { text: { fr: "Le 8 mai", bn: "৮ মে", en: "8 May", ar: "8 مايو" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Qui est Marianne ?",
      bn: "মারিয়ান কে?",
      en: "Who is Marianne?",
      ar: "من هي ماريان؟",
    },
    explanation: {
      fr: "Marianne est la figure symbolique de la République. Elle porte le bonnet phrygien, symbole de liberté.",
      bn: "মারিয়ান প্রজাতন্ত্রের প্রতীকী রূপ। তিনি ফ্রিজিয়ান টুপি পরেন, যা স্বাধীনতার প্রতীক।",
      en: "Marianne is the symbolic figure of the Republic, wearing the Phrygian cap, a symbol of liberty.",
      ar: "ماريان هي الرمز التصويري للجمهورية، ترتدي القبعة الفريجية رمز الحرية.",
    },
    options: [
      { text: { fr: "La représentation symbolique de la République", bn: "প্রজাতন্ত্রের প্রতীকী রূপ", en: "The symbolic representation of the Republic", ar: "التمثيل الرمزي للجمهورية" }, correct: true },
      { text: { fr: "Une reine de France", bn: "ফ্রান্সের রানি", en: "A queen of France", ar: "ملكة فرنسا" } },
      { text: { fr: "La première présidente de la République", bn: "প্রজাতন্ত্রের প্রথম রাষ্ট্রপতি (মহিলা)", en: "The first woman president", ar: "أول رئيسة للجمهورية" } },
      { text: { fr: "Une héroïne de guerre", bn: "একজন যুদ্ধনায়িকা", en: "A war heroine", ar: "بطلة حرب" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Quel est l'hymne national français ?",
      bn: "ফ্রান্সের জাতীয় সংগীত কোনটি?",
      en: "What is the French national anthem?",
      ar: "ما هو النشيد الوطني الفرنسي؟",
    },
    explanation: {
      fr: "La Marseillaise a été composée en 1792 par Rouget de Lisle. Elle célèbre la liberté et la résistance.",
      bn: "লা মার্সেইয়েজ ১৭৯২ সালে রুজে দ্য লিল রচনা করেন। এটি স্বাধীনতা ও প্রতিরোধের গান।",
      en: "La Marseillaise was written in 1792 by Rouget de Lisle. It celebrates liberty and resistance.",
      ar: "أُلّف نشيد لا مرسييز عام 1792 على يد روجيه دو ليل، ويحتفي بالحرية والمقاومة.",
    },
    options: [
      { text: { fr: "La Marseillaise", bn: "লা মার্সেইয়েজ", en: "La Marseillaise", ar: "لا مرسييز" }, correct: true },
      { text: { fr: "Le Chant du départ", bn: "লে শঁ দ্যু দেপার", en: "Le Chant du départ", ar: "نشيد الرحيل" } },
      { text: { fr: "La Parisienne", bn: "লা পারিজিয়েন", en: "La Parisienne", ar: "لا باريزيان" } },
      { text: { fr: "L'Internationale", bn: "লাঁতেরনাসিওনাল", en: "L'Internationale", ar: "الأممية" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-symboles",
    text: {
      fr: "Quel animal est un symbole non officiel de la France ?",
      bn: "কোন প্রাণী ফ্রান্সের অ-সরকারি প্রতীক?",
      en: "Which animal is a non-official symbol of France?",
      ar: "أي حيوان رمز غير رسمي لفرنسا؟",
    },
    explanation: {
      fr: "Le coq gaulois est un symbole populaire, mais il n'a pas de statut officiel dans la Constitution.",
      bn: "গলীয় মোরগ একটি জনপ্রিয় প্রতীক, তবে সংবিধানে এর সরকারি মর্যাদা নেই।",
      en: "The Gallic rooster is a popular symbol but has no official status in the Constitution.",
      ar: "الديك الغالي رمز شعبي لكنه ليس له وضع رسمي في الدستور.",
    },
    options: [
      { text: { fr: "Le coq", bn: "মোরগ", en: "The rooster", ar: "الديك" }, correct: true },
      { text: { fr: "L'aigle", bn: "ঈগল", en: "The eagle", ar: "النسر" } },
      { text: { fr: "Le lion", bn: "সিংহ", en: "The lion", ar: "الأسد" } },
      { text: { fr: "L'ours", bn: "ভালুক", en: "The bear", ar: "الدب" } },
    ],
  },

  // ---------- valeurs-laicite ----------
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-laicite",
    text: {
      fr: "Que garantit la laïcité en France ?",
      bn: "ফ্রান্সে ধর্মনিরপেক্ষতা কী নিশ্চিত করে?",
      en: "What does secularism guarantee in France?",
      ar: "ماذا تضمن العلمانية في فرنسا؟",
    },
    explanation: {
      fr: "La laïcité garantit la liberté de croire ou de ne pas croire et la neutralité de l'État envers les religions.",
      bn: "ধর্মনিরপেক্ষতা বিশ্বাস করা বা না করার স্বাধীনতা এবং ধর্মের প্রতি রাষ্ট্রের নিরপেক্ষতা নিশ্চিত করে।",
      en: "Secularism guarantees freedom to believe or not to believe and the State's neutrality towards religions.",
      ar: "تضمن العلمانية حرية الاعتقاد أو عدم الاعتقاد وحياد الدولة تجاه الأديان.",
    },
    options: [
      { text: { fr: "La liberté de conscience et la neutralité de l'État", bn: "বিবেকের স্বাধীনতা ও রাষ্ট্রের নিরপেক্ষতা", en: "Freedom of conscience and State neutrality", ar: "حرية الضمير وحياد الدولة" }, correct: true },
      { text: { fr: "L'interdiction de toutes les religions", bn: "সব ধর্ম নিষিদ্ধ করা", en: "Banning all religions", ar: "حظر جميع الأديان" } },
      { text: { fr: "Une religion officielle de l'État", bn: "রাষ্ট্রের একটি সরকারি ধর্ম", en: "An official State religion", ar: "دين رسمي للدولة" } },
      { text: { fr: "Le financement public de tous les cultes", bn: "সব উপাসনার সরকারি অর্থায়ন", en: "Public funding of all faiths", ar: "التمويل العام لجميع العبادات" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-laicite",
    text: {
      fr: "En quelle année la loi de séparation des Églises et de l'État a-t-elle été votée ?",
      bn: "গির্জা ও রাষ্ট্রের বিচ্ছেদ আইন কোন সালে পাশ হয়?",
      en: "In which year was the law separating Church and State passed?",
      ar: "في أي سنة صدر قانون فصل الكنيسة عن الدولة؟",
    },
    explanation: {
      fr: "La loi de 1905 sépare les Églises et l'État et fonde la laïcité française.",
      bn: "১৯০৫ সালের আইন গির্জা ও রাষ্ট্রকে আলাদা করে এবং ফরাসি ধর্মনিরপেক্ষতার ভিত্তি স্থাপন করে।",
      en: "The 1905 law separated Church and State and established French secularism.",
      ar: "قانون 1905 فصل الكنيسة عن الدولة وأرسى العلمانية الفرنسية.",
    },
    options: [
      { text: { fr: "1905", bn: "১৯০৫", en: "1905", ar: "1905" }, correct: true },
      { text: { fr: "1789", bn: "১৭৮৯", en: "1789", ar: "1789" } },
      { text: { fr: "1946", bn: "১৯৪৬", en: "1946", ar: "1946" } },
      { text: { fr: "1958", bn: "১৯৫৮", en: "1958", ar: "1958" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-laicite",
    text: {
      fr: "Que signifie la neutralité des agents publics ?",
      bn: "সরকারি কর্মীর নিরপেক্ষতা বলতে কী বোঝায়?",
      en: "What does the neutrality of public officials mean?",
      ar: "ماذا يعني حياد الموظفين العموميين؟",
    },
    explanation: {
      fr: "Les agents publics ne doivent pas manifester leurs opinions religieuses ou politiques dans l'exercice de leurs fonctions.",
      bn: "সরকারি কর্মীরা দায়িত্ব পালনের সময় নিজের ধর্মীয় বা রাজনৈতিক মত প্রকাশ করতে পারেন না।",
      en: "Public officials must not display religious or political opinions while carrying out their duties.",
      ar: "لا يجوز للموظفين العموميين إظهار آرائهم الدينية أو السياسية أثناء أداء واجباتهم.",
    },
    options: [
      { text: { fr: "Ils ne montrent pas leurs opinions religieuses ou politiques au travail", bn: "কর্মক্ষেত্রে ধর্মীয় বা রাজনৈতিক মত প্রকাশ করেন না", en: "They do not display religious or political opinions at work", ar: "لا يُظهرون آراءهم الدينية أو السياسية في العمل" }, correct: true },
      { text: { fr: "Ils doivent choisir une religion officielle", bn: "তাদের একটি সরকারি ধর্ম বেছে নিতে হয়", en: "They must pick an official religion", ar: "يجب أن يختاروا دينًا رسميًا" } },
      { text: { fr: "Ils ne peuvent pas avoir d'opinion personnelle", bn: "তাদের ব্যক্তিগত মত থাকতে পারে না", en: "They may not have personal opinions", ar: "لا يمكن أن تكون لديهم آراء شخصية" } },
      { text: { fr: "Ils doivent travailler le dimanche", bn: "রবিবার কাজ করতে হয়", en: "They must work on Sundays", ar: "يجب أن يعملوا يوم الأحد" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "valeurs-laicite",
    text: {
      fr: "À l'école publique, que dit la loi de 2004 ?",
      bn: "সরকারি স্কুলে ২০০৪ সালের আইন কী বলে?",
      en: "What does the 2004 law say about public schools?",
      ar: "ماذا يقول قانون 2004 بشأن المدارس العامة؟",
    },
    explanation: {
      fr: "La loi de 2004 interdit les signes religieux ostensibles à l'école publique.",
      bn: "২০০৪ সালের আইন সরকারি স্কুলে দৃশ্যমান ধর্মীয় চিহ্ন নিষিদ্ধ করে।",
      en: "The 2004 law bans conspicuous religious symbols in public schools.",
      ar: "يحظر قانون 2004 الرموز الدينية الظاهرة في المدارس العامة.",
    },
    options: [
      { text: { fr: "Les signes religieux ostensibles sont interdits", bn: "দৃশ্যমান ধর্মীয় চিহ্ন নিষিদ্ধ", en: "Conspicuous religious symbols are banned", ar: "الرموز الدينية الظاهرة محظورة" }, correct: true },
      { text: { fr: "Toutes les religions sont interdites", bn: "সব ধর্ম নিষিদ্ধ", en: "All religions are banned", ar: "جميع الأديان محظورة" } },
      { text: { fr: "Les élèves choisissent leur religion à l'école", bn: "শিক্ষার্থীরা স্কুলে ধর্ম বেছে নেয়", en: "Pupils choose a religion at school", ar: "يختار التلاميذ دينهم في المدرسة" } },
      { text: { fr: "Les cours de religion sont obligatoires", bn: "ধর্ম শিক্ষা বাধ্যতামূলক", en: "Religion classes are compulsory", ar: "دروس الدين إلزامية" } },
    ],
  },

  // ---------- institutions ----------
  {
    kind: "KNOWLEDGE",
    submodule: "democratie-vote",
    text: {
      fr: "À quel âge peut-on voter en France ?",
      bn: "ফ্রান্সে কোন বয়সে ভোট দেওয়া যায়?",
      en: "At what age can you vote in France?",
      ar: "في أي عمر يمكن التصويت في فرنسا؟",
    },
    explanation: {
      fr: "Le droit de vote est accordé à 18 ans aux citoyens français.",
      bn: "ফরাসি নাগরিকরা ১৮ বছর বয়সে ভোটাধিকার পান।",
      en: "French citizens gain the right to vote at 18.",
      ar: "يحصل المواطنون الفرنسيون على حق التصويت في سن 18.",
    },
    options: [
      { text: { fr: "18 ans", bn: "১৮ বছর", en: "18", ar: "18 سنة" }, correct: true },
      { text: { fr: "16 ans", bn: "১৬ বছর", en: "16", ar: "16 سنة" } },
      { text: { fr: "21 ans", bn: "২১ বছর", en: "21", ar: "21 سنة" } },
      { text: { fr: "25 ans", bn: "২৫ বছর", en: "25", ar: "25 سنة" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "democratie-vote",
    text: {
      fr: "Qui élit le président de la République française ?",
      bn: "ফরাসি প্রজাতন্ত্রের রাষ্ট্রপতিকে কে নির্বাচিত করেন?",
      en: "Who elects the President of the French Republic?",
      ar: "من ينتخب رئيس الجمهورية الفرنسية؟",
    },
    explanation: {
      fr: "Le président est élu au suffrage universel direct pour cinq ans.",
      bn: "রাষ্ট্রপতি পাঁচ বছরের জন্য সরাসরি সর্বজনীন ভোটে নির্বাচিত হন।",
      en: "The President is elected by direct universal suffrage for five years.",
      ar: "يُنتخب الرئيس بالاقتراع العام المباشر لمدة خمس سنوات.",
    },
    options: [
      { text: { fr: "Les citoyens, au suffrage universel direct", bn: "নাগরিকরা, সরাসরি সর্বজনীন ভোটে", en: "Citizens, by direct universal suffrage", ar: "المواطنون بالاقتراع العام المباشر" }, correct: true },
      { text: { fr: "Le Parlement seul", bn: "শুধু সংসদ", en: "Parliament alone", ar: "البرلمان وحده" } },
      { text: { fr: "Le Conseil constitutionnel", bn: "সাংবিধানিক পরিষদ", en: "The Constitutional Council", ar: "المجلس الدستوري" } },
      { text: { fr: "Les maires", bn: "পৌরপ্রধানরা", en: "The mayors", ar: "رؤساء البلديات" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "democratie-vote",
    text: {
      fr: "Combien de temps dure le mandat présidentiel en France ?",
      bn: "ফ্রান্সে রাষ্ট্রপতির মেয়াদ কত বছর?",
      en: "How long is the presidential term in France?",
      ar: "كم تبلغ مدة الولاية الرئاسية في فرنسا؟",
    },
    explanation: {
      fr: "Le mandat présidentiel est de cinq ans (quinquennat).",
      bn: "রাষ্ট্রপতির মেয়াদ পাঁচ বছর (কাঁকেন্না)।",
      en: "The presidential term is five years.",
      ar: "مدة الولاية الرئاسية خمس سنوات.",
    },
    options: [
      { text: { fr: "5 ans", bn: "৫ বছর", en: "5 years", ar: "5 سنوات" }, correct: true },
      { text: { fr: "7 ans", bn: "৭ বছর", en: "7 years", ar: "7 سنوات" } },
      { text: { fr: "4 ans", bn: "৪ বছর", en: "4 years", ar: "4 سنوات" } },
      { text: { fr: "6 ans", bn: "৬ বছর", en: "6 years", ar: "6 سنوات" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "organisation-republique",
    text: {
      fr: "Quelles sont les deux chambres du Parlement français ?",
      bn: "ফরাসি সংসদের দুই কক্ষ কোনগুলো?",
      en: "What are the two chambers of the French Parliament?",
      ar: "ما هما غرفتا البرلمان الفرنسي؟",
    },
    explanation: {
      fr: "Le Parlement comprend l'Assemblée nationale et le Sénat.",
      bn: "সংসদে জাতীয় পরিষদ ও সেনেট রয়েছে।",
      en: "Parliament consists of the National Assembly and the Senate.",
      ar: "يتألف البرلمان من الجمعية الوطنية ومجلس الشيوخ.",
    },
    options: [
      { text: { fr: "L'Assemblée nationale et le Sénat", bn: "জাতীয় পরিষদ ও সেনেট", en: "The National Assembly and the Senate", ar: "الجمعية الوطنية ومجلس الشيوخ" }, correct: true },
      { text: { fr: "Le Conseil d'État et la Cour de cassation", bn: "রাজ্য পরিষদ ও সুপ্রিম কোর্ট", en: "The Council of State and the Court of Cassation", ar: "مجلس الدولة ومحكمة النقض" } },
      { text: { fr: "Le Sénat et le Conseil constitutionnel", bn: "সেনেট ও সাংবিধানিক পরিষদ", en: "The Senate and the Constitutional Council", ar: "مجلس الشيوخ والمجلس الدستوري" } },
      { text: { fr: "L'Assemblée nationale et le Conseil économique", bn: "জাতীয় পরিষদ ও অর্থনৈতিক পরিষদ", en: "The National Assembly and the Economic Council", ar: "الجمعية الوطنية والمجلس الاقتصادي" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "organisation-republique",
    text: {
      fr: "Qui est le chef du gouvernement en France ?",
      bn: "ফ্রান্সে সরকারপ্রধান কে?",
      en: "Who heads the government in France?",
      ar: "من يرأس الحكومة في فرنسا؟",
    },
    explanation: {
      fr: "Le Premier ministre dirige le gouvernement, nommé par le président.",
      bn: "প্রধানমন্ত্রী সরকার পরিচালনা করেন, রাষ্ট্রপতি তাঁকে নিয়োগ দেন।",
      en: "The Prime Minister leads the government and is appointed by the President.",
      ar: "يرأس رئيس الوزراء الحكومة ويُعيَّن من قبل الرئيس.",
    },
    options: [
      { text: { fr: "Le Premier ministre", bn: "প্রধানমন্ত্রী", en: "The Prime Minister", ar: "رئيس الوزراء" }, correct: true },
      { text: { fr: "Le président de la République", bn: "প্রজাতন্ত্রের রাষ্ট্রপতি", en: "The President of the Republic", ar: "رئيس الجمهورية" } },
      { text: { fr: "Le président du Sénat", bn: "সেনেটের সভাপতি", en: "The Senate President", ar: "رئيس مجلس الشيوخ" } },
      { text: { fr: "Le maire de Paris", bn: "প্যারির মেয়র", en: "The Mayor of Paris", ar: "عمدة باريس" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "institutions-europeennes",
    text: {
      fr: "Quelle est la monnaie de la France ?",
      bn: "ফ্রান্সের মুদ্রা কী?",
      en: "What is the currency of France?",
      ar: "ما هي عملة فرنسا؟",
    },
    explanation: {
      fr: "La France utilise l'euro, la monnaie commune de la zone euro.",
      bn: "ফ্রান্স ইউরো ব্যবহার করে, যা ইউরো অঞ্চলের সাধারণ মুদ্রা।",
      en: "France uses the euro, the common currency of the eurozone.",
      ar: "تستخدم فرنسا اليورو، العملة المشتركة لمنطقة اليورو.",
    },
    options: [
      { text: { fr: "L'euro", bn: "ইউরো", en: "The euro", ar: "اليورو" }, correct: true },
      { text: { fr: "Le franc", bn: "ফ্রাঁ", en: "The franc", ar: "الفرنك" } },
      { text: { fr: "La livre", bn: "পাউন্ড", en: "The pound", ar: "الجنيه" } },
      { text: { fr: "Le dollar", bn: "ডলার", en: "The dollar", ar: "الدولار" } },
    ],
  },

  // ---------- droits ----------
  {
    kind: "KNOWLEDGE",
    submodule: "droits-fondamentaux",
    text: {
      fr: "Quel texte proclame les droits fondamentaux en France ?",
      bn: "ফ্রান্সে কোন দলিল মৌলিক অধিকার ঘোষণা করে?",
      en: "Which text proclaims fundamental rights in France?",
      ar: "أي نص يعلن الحقوق الأساسية في فرنسا؟",
    },
    explanation: {
      fr: "La Déclaration des droits de l'homme et du citoyen de 1789 est un texte fondateur.",
      bn: "১৭৮৯ সালের মানব ও নাগরিক অধিকার ঘোষণাপত্র একটি ভিত্তি দলিল।",
      en: "The 1789 Declaration of the Rights of Man and of the Citizen is a founding text.",
      ar: "إعلان حقوق الإنسان والمواطن لعام 1789 نص مؤسس.",
    },
    options: [
      { text: { fr: "La Déclaration des droits de l'homme et du citoyen (1789)", bn: "মানব ও নাগরিক অধিকার ঘোষণাপত্র (১৭৮৯)", en: "The Declaration of the Rights of Man (1789)", ar: "إعلان حقوق الإنسان والمواطن (1789)" }, correct: true },
      { text: { fr: "Le Code civil", bn: "দেওয়ানি আইনসংহিতা", en: "The Civil Code", ar: "القانون المدني" } },
      { text: { fr: "Le Code du travail", bn: "শ্রম আইনসংহিতা", en: "The Labour Code", ar: "قانون العمل" } },
      { text: { fr: "Le règlement de l'Assemblée nationale", bn: "জাতীয় পরিষদের নিয়মাবলি", en: "The National Assembly rules", ar: "لائحة الجمعية الوطنية" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "droits-fondamentaux",
    text: {
      fr: "Quelle liberté est garantie par la Constitution française ?",
      bn: "ফরাসি সংবিধান কোন স্বাধীনতা নিশ্চিত করে?",
      en: "Which freedom is guaranteed by the French Constitution?",
      ar: "أي حرية يضمنها الدستور الفرنسي؟",
    },
    explanation: {
      fr: "La liberté d'expression, la liberté de religion et la liberté d'association sont garanties.",
      bn: "মতপ্রকাশের স্বাধীনতা, ধর্মের স্বাধীনতা ও সমিতি গঠনের স্বাধীনতা নিশ্চিত।",
      en: "Freedom of expression, religion and association are all guaranteed.",
      ar: "حرية التعبير والدين وتكوين الجمعيات مضمونة.",
    },
    options: [
      { text: { fr: "La liberté d'expression et de religion", bn: "মতপ্রকাশ ও ধর্মের স্বাধীনতা", en: "Freedom of expression and religion", ar: "حرية التعبير والدين" }, correct: true },
      { text: { fr: "Le droit de ne pas payer d'impôts", bn: "কর না দেওয়ার অধিকার", en: "The right not to pay taxes", ar: "الحق في عدم دفع الضرائب" } },
      { text: { fr: "Le droit de conduire sans permis", bn: "লাইসেন্স ছাড়া গাড়ি চালানোর অধিকার", en: "The right to drive without a licence", ar: "حق القيادة بدون رخصة" } },
      { text: { fr: "Le droit de refuser l'école", bn: "স্কুল প্রত্যাখ্যানের অধিকার", en: "The right to refuse school", ar: "حق رفض المدرسة" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "obligations-devoirs",
    text: {
      fr: "À quel âge l'instruction est-elle obligatoire en France ?",
      bn: "ফ্রান্সে কোন বয়স পর্যন্ত শিক্ষা বাধ্যতামূলক?",
      en: "Until what age is education compulsory in France?",
      ar: "حتى أي عمر يكون التعليم إلزاميًا في فرنسا؟",
    },
    explanation: {
      fr: "L'instruction est obligatoire de 3 à 16 ans.",
      bn: "৩ থেকে ১৬ বছর পর্যন্ত শিক্ষা বাধ্যতামূলক।",
      en: "Education is compulsory from age 3 to 16.",
      ar: "التعليم إلزامي من سن 3 إلى 16 عامًا.",
    },
    options: [
      { text: { fr: "De 3 à 16 ans", bn: "৩ থেকে ১৬ বছর", en: "From 3 to 16", ar: "من 3 إلى 16 سنة" }, correct: true },
      { text: { fr: "De 6 à 14 ans", bn: "৬ থেকে ১৪ বছর", en: "From 6 to 14", ar: "من 6 إلى 14 سنة" } },
      { text: { fr: "De 6 à 18 ans", bn: "৬ থেকে ১৮ বছর", en: "From 6 to 18", ar: "من 6 إلى 18 سنة" } },
      { text: { fr: "De 5 à 12 ans", bn: "৫ থেকে ১২ বছর", en: "From 5 to 12", ar: "من 5 إلى 12 سنة" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "obligations-devoirs",
    text: {
      fr: "Que doit faire toute personne qui travaille en France ?",
      bn: "ফ্রান্সে কাজ করা প্রত্যেককে কী করতে হয়?",
      en: "What must everyone working in France do?",
      ar: "ماذا يجب على كل من يعمل في فرنسا أن يفعل؟",
    },
    explanation: {
      fr: "Déclarer ses revenus et payer ses impôts est une obligation.",
      bn: "আয় ঘোষণা করা ও কর দেওয়া বাধ্যতামূলক।",
      en: "Declaring income and paying taxes is an obligation.",
      ar: "الإقرار بالدخل ودفع الضرائب واجب.",
    },
    options: [
      { text: { fr: "Déclarer ses revenus et payer ses impôts", bn: "আয় ঘোষণা করা ও কর দেওয়া", en: "Declare income and pay taxes", ar: "الإقرار بالدخل ودفع الضرائب" }, correct: true },
      { text: { fr: "Adhérer à un parti politique", bn: "কোনো রাজনৈতিক দলে যোগ দেওয়া", en: "Join a political party", ar: "الانضمام إلى حزب سياسي" } },
      { text: { fr: "Voter à chaque élection", bn: "প্রতিটি নির্বাচনে ভোট দেওয়া", en: "Vote in every election", ar: "التصويت في كل انتخابات" } },
      { text: { fr: "Payer une assurance santé privée", bn: "বেসরকারি স্বাস্থ্য বীমা নেওয়া", en: "Buy private health insurance", ar: "شراء تأمين صحي خاص" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "obligations-devoirs",
    text: {
      fr: "Le travail non déclaré est-il autorisé en France ?",
      bn: "ফ্রান্সে ঘোষণাবিহীন কাজ কি অনুমোদিত?",
      en: "Is undeclared work allowed in France?",
      ar: "هل العمل غير المعلن مسموح في فرنسا؟",
    },
    explanation: {
      fr: "Non, le travail non déclaré est interdit et sanctionné pour l'employeur comme pour le salarié.",
      bn: "না, ঘোষণাবিহীন কাজ নিষিদ্ধ এবং নিয়োগকর্তা ও কর্মচারী উভয়ের জন্য শাস্তিযোগ্য।",
      en: "No, undeclared work is illegal and punishable for both employer and employee.",
      ar: "لا، العمل غير المعلن محظور ومعاقب عليه صاحب العمل والعامل على حد سواء.",
    },
    options: [
      { text: { fr: "Non, il est interdit et sanctionné", bn: "না, এটি নিষিদ্ধ ও শাস্তিযোগ্য", en: "No, it is illegal and punished", ar: "لا، محظور ومعاقب عليه" }, correct: true },
      { text: { fr: "Oui, sans limite", bn: "হ্যাঁ, কোনো সীমা ছাড়া", en: "Yes, without limit", ar: "نعم، بلا حدود" } },
      { text: { fr: "Oui, pour les moins de 18 ans", bn: "হ্যাঁ, ১৮ বছরের কম বয়সীদের জন্য", en: "Yes, for under-18s", ar: "نعم، لمن هم دون 18" } },
      { text: { fr: "Oui, pendant 6 mois", bn: "হ্যাঁ, ৬ মাসের জন্য", en: "Yes, for 6 months", ar: "نعم، لمدة 6 أشهر" } },
    ],
  },

  // ---------- histoire ----------
  {
    kind: "KNOWLEDGE",
    submodule: "histoire",
    text: {
      fr: "En quelle année a eu lieu la Révolution française ?",
      bn: "ফরাসি বিপ্লব কোন সালে সংঘটিত হয়?",
      en: "In which year did the French Revolution take place?",
      ar: "في أي سنة حدثت الثورة الفرنسية؟",
    },
    explanation: {
      fr: "La Révolution française débute en 1789 avec la prise de la Bastille.",
      bn: "১৭৮৯ সালে বাস্তিল দুর্গের পতনের সঙ্গে ফরাসি বিপ্লব শুরু হয়।",
      en: "The French Revolution began in 1789 with the storming of the Bastille.",
      ar: "بدأت الثورة الفرنسية عام 1789 باقتحام الباستيل.",
    },
    options: [
      { text: { fr: "1789", bn: "১৭৮৯", en: "1789", ar: "1789" }, correct: true },
      { text: { fr: "1815", bn: "১৮১৫", en: "1815", ar: "1815" } },
      { text: { fr: "1848", bn: "১৮৪৮", en: "1848", ar: "1848" } },
      { text: { fr: "1914", bn: "১৯১৪", en: "1914", ar: "1914" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "histoire",
    text: {
      fr: "Qui a été le premier président de la Ve République ?",
      bn: "পঞ্চম প্রজাতন্ত্রের প্রথম রাষ্ট্রপতি কে ছিলেন?",
      en: "Who was the first President of the Fifth Republic?",
      ar: "من كان أول رئيس للجمهورية الخامسة؟",
    },
    explanation: {
      fr: "Charles de Gaulle a été le premier président de la Ve République, fondée en 1958.",
      bn: "১৯৫৮ সালে প্রতিষ্ঠিত পঞ্চম প্রজাতন্ত্রের প্রথম রাষ্ট্রপতি ছিলেন শার্ল দ্য গোল।",
      en: "Charles de Gaulle was the first President of the Fifth Republic, founded in 1958.",
      ar: "كان شارل ديغول أول رئيس للجمهورية الخامسة التي تأسست عام 1958.",
    },
    options: [
      { text: { fr: "Charles de Gaulle", bn: "শার্ল দ্য গোল", en: "Charles de Gaulle", ar: "شارل ديغول" }, correct: true },
      { text: { fr: "François Mitterrand", bn: "ফ্রাঁসোয়া মিতেরাঁ", en: "François Mitterrand", ar: "فرانسوا ميتران" } },
      { text: { fr: "Napoléon Bonaparte", bn: "নাপোলিয়ন বোনাপার্ত", en: "Napoleon Bonaparte", ar: "نابليون بونابرت" } },
      { text: { fr: "Georges Pompidou", bn: "জর্জ পম্পিদু", en: "Georges Pompidou", ar: "جورج بومبيدو" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "geographie",
    text: {
      fr: "Quelle est la capitale de la France ?",
      bn: "ফ্রান্সের রাজধানী কোনটি?",
      en: "What is the capital of France?",
      ar: "ما هي عاصمة فرنسا؟",
    },
    explanation: {
      fr: "Paris est la capitale et la ville la plus peuplée de France.",
      bn: "প্যারি ফ্রান্সের রাজধানী ও সর্বাধিক জনবহুল শহর।",
      en: "Paris is the capital and the most populated city in France.",
      ar: "باريس هي العاصمة وأكثر المدن سكانًا في فرنسا.",
    },
    options: [
      { text: { fr: "Paris", bn: "প্যারি", en: "Paris", ar: "باريس" }, correct: true },
      { text: { fr: "Lyon", bn: "লিওঁ", en: "Lyon", ar: "ليون" } },
      { text: { fr: "Marseille", bn: "মার্সেই", en: "Marseille", ar: "مرسيليا" } },
      { text: { fr: "Bordeaux", bn: "বর্দো", en: "Bordeaux", ar: "بوردو" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "geographie",
    text: {
      fr: "Quel fleuve traverse Paris ?",
      bn: "কোন নদী প্যারির মধ্য দিয়ে বয়ে গেছে?",
      en: "Which river flows through Paris?",
      ar: "أي نهر يمر عبر باريس؟",
    },
    explanation: {
      fr: "La Seine traverse Paris et se jette dans la Manche.",
      bn: "সেন নদী প্যারির মধ্য দিয়ে বয়ে গিয়ে ইংলিশ চ্যানেলে পতিত হয়েছে।",
      en: "The Seine flows through Paris and empties into the English Channel.",
      ar: "يعبر نهر السين باريس ويصب في القنال الإنجليزي.",
    },
    options: [
      { text: { fr: "La Seine", bn: "সেন", en: "The Seine", ar: "السين" }, correct: true },
      { text: { fr: "La Loire", bn: "লোয়ার", en: "The Loire", ar: "اللوار" } },
      { text: { fr: "Le Rhône", bn: "রোন", en: "The Rhône", ar: "الرون" } },
      { text: { fr: "La Garonne", bn: "গারোন", en: "The Garonne", ar: "الغارون" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "geographie",
    text: {
      fr: "Combien y a-t-il de régions en France métropolitaine ?",
      bn: "মেট্রোপলিটান ফ্রান্সে কতটি অঞ্চল আছে?",
      en: "How many regions are there in metropolitan France?",
      ar: "كم عدد الأقاليم في فرنسا القارية؟",
    },
    explanation: {
      fr: "La France métropolitaine compte 13 régions depuis 2016.",
      bn: "২০১৬ সাল থেকে মেট্রোপলিটান ফ্রান্সে ১৩টি অঞ্চল রয়েছে।",
      en: "Metropolitan France has had 13 regions since 2016.",
      ar: "تضم فرنسا القارية 13 إقليمًا منذ 2016.",
    },
    options: [
      { text: { fr: "13", bn: "১৩", en: "13", ar: "13" }, correct: true },
      { text: { fr: "22", bn: "২২", en: "22", ar: "22" } },
      { text: { fr: "18", bn: "১৮", en: "18", ar: "18" } },
      { text: { fr: "10", bn: "১০", en: "10", ar: "10" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "patrimoine",
    text: {
      fr: "Quel musée parisien abrite la Joconde ?",
      bn: "কোন প্যারির জাদুঘরে মোনালিসা রয়েছে?",
      en: "Which Paris museum houses the Mona Lisa?",
      ar: "أي متحف في باريس يضم الموناليزا؟",
    },
    explanation: {
      fr: "La Joconde de Léonard de Vinci est exposée au musée du Louvre.",
      bn: "লেওনার্দো দা ভিঞ্চির মোনালিসা লুভর জাদুঘরে প্রদর্শিত হয়।",
      en: "Leonardo da Vinci's Mona Lisa is displayed at the Louvre museum.",
      ar: "تُعرض موناليزا ليوناردو دافنشي في متحف اللوفر.",
    },
    options: [
      { text: { fr: "Le Louvre", bn: "লুভর", en: "The Louvre", ar: "اللوفر" }, correct: true },
      { text: { fr: "Le musée d'Orsay", bn: "মুসে দরসে", en: "The Musée d'Orsay", ar: "متحف أورسيه" } },
      { text: { fr: "Le Centre Pompidou", bn: "সঁত্র পম্পিদু", en: "The Centre Pompidou", ar: "مركز بومبيدو" } },
      { text: { fr: "Le musée Rodin", bn: "মুসে রোদাঁ", en: "The Rodin Museum", ar: "متحف رودان" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "patrimoine",
    text: {
      fr: "Quel écrivain français est l'auteur des Misérables ?",
      bn: "«লে মিজেরাবল»-এর লেখক কোন ফরাসি সাহিত্যিক?",
      en: "Which French writer wrote Les Misérables?",
      ar: "أي كاتب فرنسي ألف رواية البؤساء؟",
    },
    explanation: {
      fr: "Victor Hugo a écrit Les Misérables, publié en 1862.",
      bn: "ভিক্তর উগো ১৮৬২ সালে প্রকাশিত «লে মিজেরাবল» রচনা করেন।",
      en: "Victor Hugo wrote Les Misérables, published in 1862.",
      ar: "كتب فيكتور هوغو رواية البؤساء التي نُشرت عام 1862.",
    },
    options: [
      { text: { fr: "Victor Hugo", bn: "ভিক্তর উগো", en: "Victor Hugo", ar: "فيكتور هوغو" }, correct: true },
      { text: { fr: "Émile Zola", bn: "এমিল জোলা", en: "Émile Zola", ar: "إميل زولا" } },
      { text: { fr: "Molière", bn: "মোলিয়ের", en: "Molière", ar: "موليير" } },
      { text: { fr: "Albert Camus", bn: "আলবের কামু", en: "Albert Camus", ar: "ألبير كامو" } },
    ],
  },

  // ---------- vivre ----------
  {
    kind: "KNOWLEDGE",
    submodule: "demarches",
    text: {
      fr: "Quel numéro appeler pour les urgences médicales en France ?",
      bn: "ফ্রান্সে চিকিৎসা জরুরি অবস্থায় কোন নম্বরে ফোন করবেন?",
      en: "Which number do you call for a medical emergency in France?",
      ar: "أي رقم تتصل به لحالة طبية طارئة في فرنسا؟",
    },
    explanation: {
      fr: "Le 15 joint le SAMU, le service d'aide médicale urgente. Le 112 est le numéro d'urgence européen.",
      bn: "১৫ নম্বরে SAMU (জরুরি চিকিৎসা সহায়তা) পাওয়া যায়। ১১২ ইউরোপীয় জরুরি নম্বর।",
      en: "15 reaches the SAMU, the emergency medical service. 112 is the European emergency number.",
      ar: "الرقم 15 يصل بك إلى SAMU لخدمة الطوارئ الطبية. و112 هو رقم الطوارئ الأوروبي.",
    },
    options: [
      { text: { fr: "Le 15", bn: "১৫", en: "15", ar: "15" }, correct: true },
      { text: { fr: "Le 17", bn: "১৭", en: "17", ar: "17" } },
      { text: { fr: "Le 18", bn: "১৮", en: "18", ar: "18" } },
      { text: { fr: "Le 19", bn: "১৯", en: "19", ar: "19" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "sante",
    text: {
      fr: "Que signifie la carte Vitale ?",
      bn: "কার্ত ভিতাল কী?",
      en: "What is the carte Vitale?",
      ar: "ما هي بطاقة فيتال؟",
    },
    explanation: {
      fr: "La carte Vitale est la carte d'assurance maladie qui permet le remboursement des soins.",
      bn: "কার্ত ভিতাল হলো স্বাস্থ্য বীমা কার্ড, যা চিকিৎসার খরচ ফেরত পেতে সাহায্য করে।",
      en: "The carte Vitale is the health insurance card used to get healthcare costs reimbursed.",
      ar: "بطاقة فيتال هي بطاقة التأمين الصحي التي تتيح استرداد تكاليف العلاج.",
    },
    options: [
      { text: { fr: "La carte d'assurance maladie", bn: "স্বাস্থ্য বীমা কার্ড", en: "The health insurance card", ar: "بطاقة التأمين الصحي" }, correct: true },
      { text: { fr: "La carte d'identité", bn: "পরিচয়পত্র", en: "The identity card", ar: "بطاقة الهوية" } },
      { text: { fr: "La carte bancaire", bn: "ব্যাংক কার্ড", en: "The bank card", ar: "البطاقة البنكية" } },
      { text: { fr: "Le permis de conduire", bn: "ড্রাইভিং লাইসেন্স", en: "The driving licence", ar: "رخصة القيادة" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "emploi",
    text: {
      fr: "Quelle est la durée légale du travail à temps plein en France ?",
      bn: "ফ্রান্সে পূর্ণকালীন কাজের আইনি সময় কত?",
      en: "What is the legal full-time working week in France?",
      ar: "ما هي مدة العمل القانونية بدوام كامل في فرنسا؟",
    },
    explanation: {
      fr: "La durée légale du travail est de 35 heures par semaine.",
      bn: "আইনি কাজের সময় সপ্তাহে ৩৫ ঘণ্টা।",
      en: "The legal working week is 35 hours.",
      ar: "مدة العمل القانونية 35 ساعة في الأسبوع.",
    },
    options: [
      { text: { fr: "35 heures par semaine", bn: "সপ্তাহে ৩৫ ঘণ্টা", en: "35 hours per week", ar: "35 ساعة أسبوعيًا" }, correct: true },
      { text: { fr: "40 heures par semaine", bn: "সপ্তাহে ৪০ ঘণ্টা", en: "40 hours per week", ar: "40 ساعة أسبوعيًا" } },
      { text: { fr: "30 heures par semaine", bn: "সপ্তাহে ৩০ ঘণ্টা", en: "30 hours per week", ar: "30 ساعة أسبوعيًا" } },
      { text: { fr: "48 heures par semaine", bn: "সপ্তাহে ৪৮ ঘণ্টা", en: "48 hours per week", ar: "48 ساعة أسبوعيًا" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "parentalite",
    text: {
      fr: "L'école publique en France est :",
      bn: "ফ্রান্সের সরকারি স্কুল কী?",
      en: "Public schools in France are:",
      ar: "المدارس العامة في فرنسا:",
    },
    explanation: {
      fr: "L'école publique est gratuite, obligatoire et laïque.",
      bn: "সরকারি স্কুল বিনামূল্যে, বাধ্যতামূলক ও ধর্মনিরপেক্ষ।",
      en: "Public school is free, compulsory and secular.",
      ar: "المدرسة العامة مجانية وإلزامية وعلمانية.",
    },
    options: [
      { text: { fr: "Gratuite, obligatoire et laïque", bn: "বিনামূল্যে, বাধ্যতামূলক ও ধর্মনিরপেক্ষ", en: "Free, compulsory and secular", ar: "مجانية وإلزامية وعلمانية" }, correct: true },
      { text: { fr: "Payante et religieuse", bn: "অর্থসাপেক্ষ ও ধর্মীয়", en: "Paid and religious", ar: "مدفوعة ودينية" } },
      { text: { fr: "Facultative", bn: "ঐচ্ছিক", en: "Optional", ar: "اختيارية" } },
      { text: { fr: "Réservée aux garçons", bn: "শুধু ছেলেদের জন্য", en: "Boys only", ar: "للفتيان فقط" } },
    ],
  },

  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Un usager veut entrer dans une mairie avec un couteau pour se défendre. Que dit la loi ?",
      bn: "এক ব্যবহারকারী আত্মরক্ষার জন্য ছুরি নিয়ে পৌরসভায় ঢুকতে চান। আইন কী বলে?",
      en: "A visitor wants to enter a town hall carrying a knife for self-defence. What does the law say?",
      ar: "يريد زائر دخول البلدية حاملًا سكينًا للدفاع عن نفسه. ماذا يقول القانون؟",
    },
    explanation: {
      fr: "Le port d'une arme dans un bâtiment public est interdit. La sécurité prime sur la liberté individuelle.",
      bn: "সরকারি ভবনে অস্ত্র বহন নিষিদ্ধ। নিরাপত্তা ব্যক্তিগত স্বাধীনতার ঊর্ধ্বে।",
      en: "Carrying a weapon into a public building is prohibited. Security overrides individual freedom.",
      ar: "حمل سلاح في مبنى عام محظور. الأمن يتقدم على الحرية الفردية.",
    },
    options: [
      { text: { fr: "Le port d'arme est interdit dans un bâtiment public", bn: "সরকারি ভবনে অস্ত্র বহন নিষিদ্ধ", en: "Carrying a weapon in a public building is banned", ar: "حمل السلاح في مبنى عام محظور" }, correct: true },
      { text: { fr: "C'est autorisé pour se défendre", bn: "আত্মরক্ষার জন্য অনুমোদিত", en: "It is allowed for self-defence", ar: "مسموح للدفاع عن النفس" } },
      { text: { fr: "C'est autorisé si l'arme est petite", bn: "অস্ত্র ছোট হলে অনুমোদিত", en: "Allowed if the weapon is small", ar: "مسموح إذا كان السلاح صغيرًا" } },
      { text: { fr: "Seul le maire décide", bn: "শুধু মেয়র সিদ্ধান্ত নেন", en: "Only the mayor decides", ar: "العمدة وحده يقرر" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Un électeur veut voter sans pièce d'identité. Que se passe-t-il ?",
      bn: "এক ভোটার পরিচয়পত্র ছাড়া ভোট দিতে চান। কী হয়?",
      en: "A voter wants to vote without ID. What happens?",
      ar: "يريد ناخب التصويت بدون هوية. ماذا يحدث؟",
    },
    explanation: {
      fr: "Une pièce d'identité est exigée pour voter. Sans elle, le vote est impossible.",
      bn: "ভোট দেওয়ার জন্য পরিচয়পত্র আবশ্যক। এটি ছাড়া ভোট দেওয়া যায় না।",
      en: "ID is required to vote. Without it, voting is not possible.",
      ar: "الهوية مطلوبة للتصويت. بدونها لا يمكن التصويت.",
    },
    options: [
      { text: { fr: "Il ne peut pas voter sans pièce d'identité", bn: "পরিচয়পত্র ছাড়া ভোট দিতে পারবেন না", en: "They cannot vote without ID", ar: "لا يمكنه التصويت بدون هوية" }, correct: true },
      { text: { fr: "Il vote avec une simple signature", bn: "শুধু সই করে ভোট দিতে পারবেন", en: "They vote with just a signature", ar: "يصوّت بتوقيع فقط" } },
      { text: { fr: "Un voisin peut confirmer son identité", bn: "প্রতিবেশী পরিচয় নিশ্চিত করতে পারেন", en: "A neighbour can confirm identity", ar: "يمكن لجار تأكيد هويته" } },
      { text: { fr: "Il vote deux fois", bn: "দুইবার ভোট দেন", en: "They vote twice", ar: "يصوّت مرتين" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Dans un hôpital, un patient exige un médecin du même sexe pour des raisons religieuses. Que faire ?",
      bn: "হাসপাতালে একজন রোগী ধর্মীয় কারণে সমলিঙ্গের চিকিৎসক চান। কী করবেন?",
      en: "In hospital, a patient demands a doctor of the same sex for religious reasons. What should be done?",
      ar: "في المستشفى، يطالب مريض بطبيب من الجنس نفسه لأسباب دينية. ماذا نفعل؟",
    },
    explanation: {
      fr: "La demande peut être étudiée si l'organisation le permet, mais l'hôpital doit garantir les soins à tous sans discrimination.",
      bn: "সংগঠন অনুমতি দিলে অনুরোধ বিবেচনা করা যায়, তবে হাসপাতালকে বৈষম্য ছাড়া সবার চিকিৎসা নিশ্চিত করতে হবে।",
      en: "The request can be considered if the organisation allows it, but the hospital must provide care to all without discrimination.",
      ar: "يمكن دراسة الطلب إذا سمحت المؤسسة، لكن على المستشفى ضمان الرعاية للجميع دون تمييز.",
    },
    options: [
      { text: { fr: "Étudier la demande sans refuser les soins", bn: "চিকিৎসা না আটকে অনুরোধ বিবেচনা করা", en: "Consider it without withholding care", ar: "دراسة الطلب دون حجب الرعاية" }, correct: true },
      { text: { fr: "Refuser tout soin", bn: "সব চিকিৎসা প্রত্যাখ্যান", en: "Refuse all care", ar: "رفض كل رعاية" } },
      { text: { fr: "Imposer la religion du médecin", bn: "চিকিৎসকের ধর্ম চাপিয়ে দেওয়া", en: "Impose the doctor's religion", ar: "فرض دين الطبيب" } },
      { text: { fr: "Appeler la police", bn: "পুলিশ ডাকা", en: "Call the police", ar: "استدعاء الشرطة" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Un salarié travaille 50 heures par semaine sans heures supplémentaires payées. Est-ce légal ?",
      bn: "এক কর্মচারী প্রতি সপ্তাহে ৫০ ঘণ্টা কাজ করেন, অতিরিক্ত সময়ের বেতন পান না। এটি কি বৈধ?",
      en: "An employee works 50 hours a week with no overtime pay. Is this legal?",
      ar: "يعمل موظف 50 ساعة أسبوعيًا دون أجر إضافي. هل هذا قانوني؟",
    },
    explanation: {
      fr: "Non. La durée légale est de 35 heures ; au-delà, les heures supplémentaires doivent être payées ou récupérées.",
      bn: "না। আইনি সময় ৩৫ ঘণ্টা; এর বেশি কাজের জন্য অতিরিক্ত বেতন বা ছুটি দিতে হবে।",
      en: "No. The legal week is 35 hours; beyond that, overtime must be paid or compensated.",
      ar: "لا. المدة القانونية 35 ساعة؛ وما زاد يجب دفع أجر إضافي عنه أو تعويضه.",
    },
    options: [
      { text: { fr: "Non, les heures supplémentaires doivent être payées", bn: "না, অতিরিক্ত সময়ের বেতন দিতে হবে", en: "No, overtime must be paid", ar: "لا، يجب دفع أجر العمل الإضافي" }, correct: true },
      { text: { fr: "Oui, jusqu'à 50 heures sans majoration", bn: "হ্যাঁ, ৫০ ঘণ্টা পর্যন্ত বাড়তি বেতন ছাড়া", en: "Yes, up to 50 hours with no extra pay", ar: "نعم، حتى 50 ساعة دون أجر إضافي" } },
      { text: { fr: "Oui, si le salarié est d'accord", bn: "হ্যাঁ, কর্মচারী রাজি থাকলে", en: "Yes, if the employee agrees", ar: "نعم، إذا وافق الموظف" } },
      { text: { fr: "Cela dépend de la nationalité", bn: "এটি জাতীয়তার উপর নির্ভর করে", en: "It depends on nationality", ar: "يعتمد على الجنسية" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Votre propriétaire refuse de vous rendre la caution sans raison. Que faire ?",
      bn: "মালিক কোনো কারণ ছাড়াই জামানতের টাকা ফেরত দিতে অস্বীকার করছেন। কী করবেন?",
      en: "Your landlord refuses to return your deposit without reason. What should you do?",
      ar: "يرفض المالك إعادة الوديعة دون سبب. ماذا تفعل؟",
    },
    explanation: {
      fr: "Il faut d'abord une demande écrite, puis une commission de conciliation ou le tribunal peut être saisi.",
      bn: "প্রথমে লিখিত অনুরোধ পাঠান, তারপর সমঝোতা কমিশন বা আদালতে যাওয়া যায়।",
      en: "Send a written request first, then a conciliation commission or the court can be involved.",
      ar: "أرسل طلبًا مكتوبًا أولًا، ثم يمكن اللجوء إلى لجنة التوفيق أو المحكمة.",
    },
    options: [
      { text: { fr: "Envoyer une demande écrite puis saisir la commission de conciliation", bn: "লিখিত অনুরোধ পাঠিয়ে সমঝোতা কমিশনে যাওয়া", en: "Send a written request then use the conciliation commission", ar: "إرسال طلب مكتوب ثم اللجوء للجنة التوفيق" }, correct: true },
      { text: { fr: "Ne rien faire", bn: "কিছু না করা", en: "Do nothing", ar: "لا تفعل شيئًا" } },
      { text: { fr: "Arrêter de payer le loyer immédiatement", bn: "সঙ্গে সঙ্গে ভাড়া দেওয়া বন্ধ", en: "Stop paying rent immediately", ar: "التوقف عن دفع الإيجار فورًا" } },
      { text: { fr: "Changer la serrure", bn: "তালা বদলানো", en: "Change the lock", ar: "تغيير القفل" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Un enfant est régulièrement insulté par ses camarades à l'école. Que faire ?",
      bn: "স্কুলে একজন শিশুকে সহপাঠীরা নিয়মিত অপমান করছে। কী করবেন?",
      en: "A child is regularly insulted by classmates at school. What should be done?",
      ar: "يتعرض طفل للإهانة بانتظام من زملائه في المدرسة. ماذا نفعل؟",
    },
    explanation: {
      fr: "Le harcèlement scolaire doit être signalé à l'établissement ; le 3020 est le numéro dédié.",
      bn: "স্কুলে হয়রানি প্রতিষ্ঠানকে জানাতে হবে; 3020 নম্বরটি এর জন্য নির্ধারিত।",
      en: "School bullying must be reported to the school; 3020 is the dedicated number.",
      ar: "يجب الإبلاغ عن التنمر المدرسي للمؤسسة؛ والرقم 3020 مخصص لذلك.",
    },
    options: [
      { text: { fr: "Le signaler à l'établissement ou appeler le 3020", bn: "প্রতিষ্ঠানকে জানান বা 3020-এ ফোন করুন", en: "Report it to the school or call 3020", ar: "الإبلاغ للمؤسسة أو الاتصال بـ 3020" }, correct: true },
      { text: { fr: "Dire à l'enfant de se défendre par la violence", bn: "শিশুকে সহিংসভাবে জবাব দিতে বলা", en: "Tell the child to fight back", ar: "أن يرد الطفل بالعنف" } },
      { text: { fr: "Changer l'enfant d'école sans rien dire", bn: "কিছু না বলে স্কুল বদলানো", en: "Change schools without reporting", ar: "تغيير المدرسة دون إبلاغ" } },
      { text: { fr: "Ignorer, c'est un jeu", bn: "উপেক্ষা করা, এটি খেলা", en: "Ignore it, it is a game", ar: "تجاهل، إنها لعبة" } },
    ],
  },

  {
    kind: "KNOWLEDGE",
    submodule: "histoire",
    text: {
      fr: "Quel roi a fait construire le château de Versailles ?",
      bn: "কোন রাজা ভার্সাই প্রাসাদ নির্মাণ করেন?",
      en: "Which king had the Palace of Versailles built?",
      ar: "أي ملك أمر ببناء قصر فرساي؟",
    },
    explanation: {
      fr: "Louis XIV a fait agrandir et transformer Versailles en palais royal au XVIIe siècle.",
      bn: "সপ্তদশ শতকে লুই চতুর্দশ ভার্সাইকে রাজপ্রাসাদে রূপান্তর করেন।",
      en: "Louis XIV transformed Versailles into a royal palace in the 17th century.",
      ar: "حوّل لويس الرابع عشر فرساي إلى قصر ملكي في القرن السابع عشر.",
    },
    options: [
      { text: { fr: "Louis XIV", bn: "লুই চতুর্দশ", en: "Louis XIV", ar: "لويس الرابع عشر" }, correct: true },
      { text: { fr: "Louis XVI", bn: "লুই ষোড়শ", en: "Louis XVI", ar: "لويس السادس عشر" } },
      { text: { fr: "Napoléon Ier", bn: "নাপোলিয়ন প্রথম", en: "Napoleon I", ar: "نابليون الأول" } },
      { text: { fr: "François Ier", bn: "ফ্রাঁসোয়া প্রথম", en: "Francis I", ar: "فرانسوا الأول" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "geographie",
    text: {
      fr: "Quelle mer se trouve au sud de la France ?",
      bn: "ফ্রান্সের দক্ষিণে কোন সাগর?",
      en: "Which sea lies to the south of France?",
      ar: "أي بحر يقع جنوب فرنسا؟",
    },
    explanation: {
      fr: "La mer Méditerranée borde le sud de la France.",
      bn: "ভূমধ্যসাগর ফ্রান্সের দক্ষিণ সীমান্তে অবস্থিত।",
      en: "The Mediterranean Sea borders southern France.",
      ar: "تحد البحر الأبيض المتوسط جنوب فرنسا.",
    },
    options: [
      { text: { fr: "La mer Méditerranée", bn: "ভূমধ্যসাগর", en: "The Mediterranean", ar: "البحر الأبيض المتوسط" }, correct: true },
      { text: { fr: "La mer du Nord", bn: "উত্তর সাগর", en: "The North Sea", ar: "بحر الشمال" } },
      { text: { fr: "La mer Baltique", bn: "বাল্টিক সাগর", en: "The Baltic Sea", ar: "بحر البلطيق" } },
      { text: { fr: "La mer Noire", bn: "কৃষ্ণ সাগর", en: "The Black Sea", ar: "البحر الأسود" } },
    ],
  },
  {
    kind: "KNOWLEDGE",
    submodule: "histoire",
    text: {
      fr: "En quelle année a pris fin la Seconde Guerre mondiale en Europe ?",
      bn: "ইউরোপে দ্বিতীয় বিশ্বযুদ্ধ কোন সালে শেষ হয়?",
      en: "In which year did the Second World War end in Europe?",
      ar: "في أي سنة انتهت الحرب العالمية الثانية في أوروبا؟",
    },
    explanation: {
      fr: "La Seconde Guerre mondiale s'est terminée en Europe le 8 mai 1945.",
      bn: "ইউরোপে দ্বিতীয় বিশ্বযুদ্ধ ১৯৪৫ সালের ৮ মে শেষ হয়।",
      en: "The Second World War ended in Europe on 8 May 1945.",
      ar: "انتهت الحرب العالمية الثانية في أوروبا في 8 مايو 1945.",
    },
    options: [
      { text: { fr: "1945", bn: "১৯৪৫", en: "1945", ar: "1945" }, correct: true },
      { text: { fr: "1918", bn: "১৯১৮", en: "1918", ar: "1918" } },
      { text: { fr: "1939", bn: "১৯৩৯", en: "1939", ar: "1939" } },
      { text: { fr: "1958", bn: "১৯৫৮", en: "1958", ar: "1958" } },
    ],
  },

  // ---------- situations (valeurs) ----------
  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Un collègue refuse de serrer la main d'une collègue femme. Que dit la loi ?",
      bn: "এক সহকর্মী মহিলা সহকর্মীর সঙ্গে হাত মেলাতে অস্বীকার করেন। আইন কী বলে?",
      en: "A colleague refuses to shake hands with a female colleague. What does the law say?",
      ar: "يرفض زميل مصافحة زميلة امرأة. ماذا يقول القانون؟",
    },
    explanation: {
      fr: "Le refus de contact avec une femme au travail peut constituer une discrimination fondée sur le sexe, interdite par la loi.",
      bn: "কর্মক্ষেত্রে নারীর সঙ্গে যোগাযোগে অস্বীকৃতি লিঙ্গভিত্তিক বৈষম্য হতে পারে, যা আইনে নিষিদ্ধ।",
      en: "Refusing contact with a woman at work can constitute sex-based discrimination, which is illegal.",
      ar: "رفض التواصل مع امرأة في العمل قد يشكل تمييزًا على أساس الجنس، وهو محظور قانونًا.",
    },
    options: [
      { text: { fr: "Ce refus peut être une discrimination interdite", bn: "এই অস্বীকৃতি নিষিদ্ধ বৈষম্য হতে পারে", en: "This refusal may be prohibited discrimination", ar: "قد يكون هذا الرفض تمييزًا محظورًا" }, correct: true },
      { text: { fr: "C'est autorisé si c'est pour des raisons religieuses", bn: "ধর্মীয় কারণে এটি অনুমোদিত", en: "It is allowed for religious reasons", ar: "مسموح لأسباب دينية" } },
      { text: { fr: "C'est obligatoire dans toutes les entreprises", bn: "সব প্রতিষ্ঠানে এটি বাধ্যতামূলক", en: "It is mandatory in all companies", ar: "إلزامي في جميع الشركات" } },
      { text: { fr: "La loi ne dit rien", bn: "আইন কিছু বলে না", en: "The law says nothing", ar: "القانون لا يقول شيئًا" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Dans un service public, un usager demande un traitement différent en raison de sa religion. Que doit faire l'agent ?",
      bn: "সরকারি সেবায় একজন ব্যবহারকারী নিজের ধর্মের কারণে ভিন্ন আচরণ চান। কর্মীর কী করা উচিত?",
      en: "In a public service, a user asks for different treatment because of their religion. What should the official do?",
      ar: "في خدمة عامة، يطلب مستخدم معاملة مختلفة بسبب دينه. ماذا يجب على الموظف أن يفعل؟",
    },
    explanation: {
      fr: "Le service public est neutre : tous les usagers reçoivent le même traitement, sans distinction de religion.",
      bn: "সরকারি সেবা নিরপেক্ষ: ধর্ম নির্বিশেষে সব ব্যবহারকারী একই আচরণ পান।",
      en: "Public services are neutral: all users receive the same treatment regardless of religion.",
      ar: "الخدمة العامة محايدة: يتلقى جميع المستخدمين المعاملة نفسها بغض النظر عن الدين.",
    },
    options: [
      { text: { fr: "Refuser la demande et appliquer la même règle à tous", bn: "অনুরোধ প্রত্যাখ্যান করে সবার জন্য একই নিয়ম প্রয়োগ করা", en: "Refuse and apply the same rule to everyone", ar: "رفض الطلب وتطبيق القاعدة نفسها على الجميع" }, correct: true },
      { text: { fr: "Accepter pour éviter un conflit", bn: "সংঘাত এড়াতে মেনে নেওয়া", en: "Accept to avoid conflict", ar: "القبول لتجنب النزاع" } },
      { text: { fr: "Demander l'avis des autres usagers", bn: "অন্য ব্যবহারকারীদের মত নেওয়া", en: "Ask other users' opinion", ar: "سؤال المستخدمين الآخرين" } },
      { text: { fr: "Orienter vers un autre service selon la religion", bn: "ধর্ম অনুযায়ী অন্য বিভাগে পাঠানো", en: "Redirect by religion", ar: "التوجيه حسب الدين" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "valeurs-situations",
    text: {
      fr: "Une personne insulte un passant à cause de sa couleur de peau. Que faire ?",
      bn: "এক ব্যক্তি কারও ত্বকের রঙ নিয়ে অপমান করছে। কী করবেন?",
      en: "Someone insults a passer-by because of their skin colour. What should you do?",
      ar: "شخص يهين أحد المارة بسبب لون بشرته. ماذا تفعل؟",
    },
    explanation: {
      fr: "Les insultes racistes sont des infractions. Il faut le signaler aux autorités (police, 17 ou plainte).",
      bn: "বর্ণবাদী অপমান একটি অপরাধ। পুলিশ (১৭) বা অভিযোগের মাধ্যমে জানানো উচিত।",
      en: "Racist insults are offences. Report them to the authorities (police, 17 or a complaint).",
      ar: "الإهانات العنصرية جرائم. يجب الإبلاغ عنها للسلطات (الشرطة أو 17 أو تقديم شكوى).",
    },
    options: [
      { text: { fr: "Signaler les faits à la police", bn: "পুলিশকে জানানো", en: "Report it to the police", ar: "الإبلاغ للشرطة" }, correct: true },
      { text: { fr: "Ne rien faire, c'est la liberté d'expression", bn: "কিছু না করা, এটি মতপ্রকাশের স্বাধীনতা", en: "Do nothing, it is free speech", ar: "لا تفعل شيئًا، إنها حرية التعبير" } },
      { text: { fr: "Répondre par la violence", bn: "সহিংসতায় জবাব দেওয়া", en: "Respond with violence", ar: "الرد بالعنف" } },
      { text: { fr: "Publier la vidéo sans accord", bn: "সম্মতি ছাড়া ভিডিও প্রকাশ", en: "Post the video without consent", ar: "نشر الفيديو بدون موافقة" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Votre employeur vous demande de travailler sans contrat ni déclaration. Que dit la loi ?",
      bn: "নিয়োগকর্তা চুক্তি ও ঘোষণা ছাড়া কাজ করতে বলছেন। আইন কী বলে?",
      en: "Your employer asks you to work without a contract or declaration. What does the law say?",
      ar: "يطلب صاحب العمل أن تعمل بدون عقد أو تصريح. ماذا يقول القانون؟",
    },
    explanation: {
      fr: "Le travail dissimulé est interdit. Le salarié doit refuser et peut signaler la situation à l'inspection du travail.",
      bn: "গোপন কাজ নিষিদ্ধ। কর্মচারীর উচিত প্রত্যাখ্যান করা ও শ্রম পরিদর্শনে জানানো।",
      en: "Undeclared work is illegal. The employee should refuse and can report it to the labour inspectorate.",
      ar: "العمل غير المعلن محظور. على العامل الرفض ويمكنه إبلاغ مفتشية العمل.",
    },
    options: [
      { text: { fr: "Refuser : le travail non déclaré est interdit", bn: "প্রত্যাখ্যান করা: ঘোষণাবিহীন কাজ নিষিদ্ধ", en: "Refuse: undeclared work is illegal", ar: "الرفض: العمل غير المعلن محظور" }, correct: true },
      { text: { fr: "Accepter, c'est plus simple", bn: "মেনে নেওয়া, এটা সহজ", en: "Accept, it is simpler", ar: "القبول، إنه أسهل" } },
      { text: { fr: "Accepter si le salaire est correct", bn: "বেতন ভালো হলে মেনে নেওয়া", en: "Accept if the pay is right", ar: "القبول إذا كان الأجر مناسبًا" } },
      { text: { fr: "Accepter pendant un an maximum", bn: "সর্বোচ্চ এক বছরের জন্য মেনে নেওয়া", en: "Accept for up to a year", ar: "القبول لمدة سنة كحد أقصى" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Un parent refuse que sa fille participe au cours de natation pour des raisons religieuses. Que se passe-t-il ?",
      bn: "ধর্মীয় কারণে এক অভিভাবক মেয়েকে সাঁতার ক্লাসে পাঠাতে অস্বীকার করেন। কী হয়?",
      en: "A parent refuses to let their daughter attend swimming lessons for religious reasons. What happens?",
      ar: "يرفض أحد الوالدين مشاركة ابنته في دروس السباحة لأسباب دينية. ماذا يحدث؟",
    },
    explanation: {
      fr: "L'école est laïque : l'élève ne peut pas refuser un enseignement obligatoire pour des raisons religieuses.",
      bn: "স্কুল ধর্মনিরপেক্ষ: ধর্মীয় কারণে বাধ্যতামূলক শিক্ষা প্রত্যাখ্যান করা যায় না।",
      en: "School is secular: a pupil cannot refuse a compulsory subject for religious reasons.",
      ar: "المدرسة علمانية: لا يمكن للتلميذ رفض مادة إلزامية لأسباب دينية.",
    },
    options: [
      { text: { fr: "L'élève doit suivre le cours comme les autres", bn: "শিক্ষার্থীকে অন্যদের মতো ক্লাসে অংশ নিতে হবে", en: "The pupil must attend like everyone else", ar: "على التلميذ حضور الدرس كالآخرين" }, correct: true },
      { text: { fr: "L'élève est dispensée automatiquement", bn: "শিক্ষার্থী স্বয়ংক্রিয়ভাবে ছাড় পাবে", en: "The pupil is automatically exempt", ar: "التلميذة معفاة تلقائيًا" } },
      { text: { fr: "L'école doit changer le programme", bn: "স্কুলকে পাঠ্যক্রম বদলাতে হবে", en: "The school must change the curriculum", ar: "يجب أن تغير المدرسة المنهج" } },
      { text: { fr: "Le parent décide seul", bn: "অভিভাবক একাই সিদ্ধান্ত নেন", en: "The parent decides alone", ar: "يقرر الوالد وحده" } },
    ],
  },
  {
    kind: "SITUATION",
    submodule: "droits-situations",
    text: {
      fr: "Vous êtes témoin d'insultes sexistes au travail. Que faire ?",
      bn: "কর্মক্ষেত্রে যৌনবাদী অপমানের সাক্ষী হলেন। কী করবেন?",
      en: "You witness sexist insults at work. What should you do?",
      ar: "تشهد إهانات جنسانية في العمل. ماذا تفعل؟",
    },
    explanation: {
      fr: "Le sexisme est interdit. Il faut le signaler à la direction ou aux représentants du personnel.",
      bn: "যৌনবাদ নিষিদ্ধ। ব্যবস্থাপনা বা কর্মী প্রতিনিধিকে জানানো উচিত।",
      en: "Sexism is prohibited. Report it to management or staff representatives.",
      ar: "التحيز الجنسي محظور. يجب الإبلاغ عنه للإدارة أو ممثلي الموظفين.",
    },
    options: [
      { text: { fr: "Signaler les faits à la direction", bn: "ব্যবস্থাপনাকে জানানো", en: "Report it to management", ar: "الإبلاغ للإدارة" }, correct: true },
      { text: { fr: "Ignorer, ce n'est pas grave", bn: "উপেক্ষা করা, কিছু হয়নি", en: "Ignore it, it is not serious", ar: "تجاهل، الأمر ليس خطيرًا" } },
      { text: { fr: "Rire avec les collègues", bn: "সহকর্মীদের সঙ্গে হাসা", en: "Laugh along", ar: "الضحك مع الزملاء" } },
      { text: { fr: "Quitter son travail immédiatement", bn: "সঙ্গে সঙ্গে চাকরি ছেড়ে দেওয়া", en: "Quit immediately", ar: "ترك العمل فورًا" } },
    ],
  },
];

async function main() {
  console.log("Seeding modules…");

  const moduleIdByCode = new Map<string, string>();
  for (const m of MODULES) {
    const mod = await prisma.module.upsert({
      where: { code: m.code },
      update: {},
      create: {
        code: m.code,
        order: m.order,
        icon: m.icon,
        color: m.color,
        labelFr: m.label.fr,
        labelBn: m.label.bn,
        labelEn: m.label.en,
        labelAr: m.label.ar,
        descriptionFr: m.description.fr,
        descriptionBn: m.description.bn,
        descriptionEn: m.description.en,
        descriptionAr: m.description.ar,
      },
    });
    moduleIdByCode.set(m.code, mod.id);
  }

  const submoduleIdByCode = new Map<string, string>();
  for (const s of SUBMODULES) {
    const sub = await prisma.submodule.upsert({
      where: { code: s.code },
      update: {},
      create: {
        code: s.code,
        moduleId: moduleIdByCode.get(s.module)!,
        order: s.order,
        examQuota: s.quota,
        labelFr: s.label.fr,
        labelBn: s.label.bn,
        labelEn: s.label.en,
        labelAr: s.label.ar,
      },
    });
    submoduleIdByCode.set(s.code, sub.id);
  }

  console.log(`Seeding ${THEORIES.length} theory sheets…`);
  let theoriesCreated = 0;
  for (const item of THEORIES) {
    const submoduleId = submoduleIdByCode.get(item.submodule);
    if (!submoduleId) {
      console.warn(`Unknown submodule ${item.submodule}, skipping theory`);
      continue;
    }
    const existing = await prisma.theory.findUnique({ where: { submoduleId } });
    if (existing) continue;
    await prisma.theory.create({
      data: {
        submoduleId,
        status: "PUBLISHED",
        titleFr: item.title,
        bodyFr: item.body.trim(),
        readingMinutes: item.readingMinutes,
      },
    });
    theoriesCreated++;
  }
  console.log(`  ${theoriesCreated} theory sheet(s) created.`);

  console.log("Seeding exam types…");
  const examTypes = [
    { code: "CSP" as const, minLevel: "A2", order: 1, questionCount: 20, durationSec: 30 * 60, label: { fr: "Carte de séjour pluriannuelle", bn: "বহুবর্ষী বাসিন্দা কার্ড", en: "Multi-year residence permit", ar: "بطاقة إقامة متعددة السنوات" } },
    { code: "CR" as const, minLevel: "B1", order: 2, questionCount: 30, durationSec: 40 * 60, label: { fr: "Carte de résident", bn: "বাসিন্দা কার্ড", en: "Residence card", ar: "بطاقة مقيم" } },
    { code: "NAT" as const, minLevel: "B2", order: 3, questionCount: 40, durationSec: 45 * 60, label: { fr: "Naturalisation", bn: "নাগরিকত্ব", en: "Naturalisation", ar: "الجنسية" } },
  ];

  for (const et of examTypes) {
    const created = await prisma.examType.upsert({
      where: { code: et.code },
      update: {},
      create: {
        code: et.code,
        minLevel: et.minLevel,
        order: et.order,
        labelFr: et.label.fr,
        labelBn: et.label.bn,
        labelEn: et.label.en,
        labelAr: et.label.ar,
      },
    });

    await prisma.examConfig.upsert({
      where: { examTypeId: created.id },
      update: {},
      create: {
        examTypeId: created.id,
        questionCount: et.questionCount,
        durationSec: et.durationSec,
        passRatio: 0.8,
        isActive: true,
      },
    });

    for (const mod of MODULES) {
      await prisma.moduleExamType.upsert({
        where: { moduleId_examTypeId: { moduleId: moduleIdByCode.get(mod.code)!, examTypeId: created.id } },
        update: {},
        create: { moduleId: moduleIdByCode.get(mod.code)!, examTypeId: created.id },
      });
    }
  }

  console.log(`Seeding ${QUESTIONS.length} questions…`);
  let created = 0;
  for (const q of QUESTIONS) {
    const submoduleId = submoduleIdByCode.get(q.submodule);
    if (!submoduleId) {
      console.warn(`Unknown submodule ${q.submodule}, skipping`);
      continue;
    }

    const existing = await prisma.question.findFirst({ where: { textFr: q.text.fr } });
    if (existing) continue;

    await prisma.question.create({
      data: {
        kind: q.kind,
        status: "PUBLISHED",
        isPublic: true,
        textFr: q.text.fr,
        textBn: q.text.bn,
        textEn: q.text.en,
        textAr: q.text.ar,
        textPs: q.text.ps ?? null,
        explanationFr: q.explanation.fr,
        explanationBn: q.explanation.bn,
        explanationEn: q.explanation.en,
        explanationAr: q.explanation.ar,
        explanationPs: q.explanation.ps ?? null,
        submodules: { create: [{ submoduleId }] },
        options: {
          create: q.options.map((o, index) => ({
            ord: index + 1,
            isCorrect: Boolean(o.correct),
            textFr: o.text.fr,
            textBn: o.text.bn,
            textEn: o.text.en,
            textAr: o.text.ar,
            textPs: o.text.ps ?? null,
          })),
        },
      },
    });
    created++;
  }

  const total = await prisma.question.count();
  console.log(`Done. ${created} new questions, ${total} total.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
