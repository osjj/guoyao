import { DEFAULT_SITE_URL } from "../lib/site-identity";
import { localizedPath, unlocalizedPath, type Locale } from "./routing";

// Editor.js stores both root-relative links and absolute links to the public site.
export function localizedArticleHref(locale: Locale, href: string) {
  const path = href.startsWith(DEFAULT_SITE_URL + "/") ? href.slice(DEFAULT_SITE_URL.length) : href;
  const guideIndex = unlocalizedPath(path).match(/^\/guides\/?([?#].*)?$/);
  if (guideIndex) return localizedPath(locale, "/blog" + (guideIndex[1] ?? ""));

  // The backlit facade guide cites the old catalog for its panel and finish options.
  const target = localizedPath(locale, path === "/products" ? "/capabilities/storefront-facades" : path);
  return target === path ? href : target;
}

const columns = { en: 0, fr: 1, es: 2, ar: 3, pt: 4 } as const;
type Translation = [en: string, fr: string, es: string, ar: string, pt: string];

// Keep the CMS category as the filter key so new labels and "All" work in every language.
const categories: Record<string, Translation> = {
  All: ["All", "Tout", "Todo", "الكل", "Tudo"],
  "Sourcing & Quality": ["Sourcing & Quality", "Achats et qualité", "Compras y calidad", "التوريد والجودة", "Compras e qualidade"],
  "Fabrication Process": ["Fabrication Process", "Fabrication", "Fabricación", "التصنيع", "Fabricação"],
  "Materials & Finishes": ["Materials & Finishes", "Matériaux et finitions", "Materiales y acabados", "المواد والتشطيبات", "Materiais e acabamentos"],
  "Engineering & QC": ["Engineering & QC", "Ingénierie et contrôle qualité", "Ingeniería y control de calidad", "الهندسة وضبط الجودة", "Engenharia e controle de qualidade"],
  "Procurement Guide": ["Procurement Guide", "Guide d’achat", "Guía de compras", "دليل الشراء", "Guia de compras"],
  "Curved Cladding": ["Curved Cladding", "Habillages cintrés", "Revestimientos curvos", "الكسوات المنحنية", "Revestimentos curvos"],
  "Stairs & Balustrades": ["Stairs & Balustrades", "Escaliers et garde-corps", "Escaleras y barandillas", "السلالم والدرابزينات", "Escadas e guarda-corpos"],
  "Display Vitrines & FF&E": ["Display Vitrines & FF&E", "Vitrines et mobilier", "Vitrinas y mobiliario", "خزائن العرض والأثاث والتجهيزات", "Vitrines e mobiliário"],
  "Storefronts & Facades": ["Storefronts & Facades", "Devantures et façades", "Escaparates y fachadas", "واجهات المتاجر والمباني", "Vitrines e fachadas"],
};

export function editorialCategory(locale: Locale, category: string) {
  return Object.hasOwn(categories, category) ? categories[category][columns[locale]] : category;
}

const copy = {
  journalTitle: ["Architectural Metal & Finishes Blog", "Blog sur les métaux et les finitions en architecture", "Blog sobre metales y acabados arquitectónicos", "مدونة المعادن والتشطيبات المعمارية", "Blog sobre metais e acabamentos arquitetônicos"],
  journalDescription: [
    "Perspectives on architectural metal, surface finishes and the details that shape a space. Read the Guoyao Metal journal.",
    "Découvrez dans le journal de Guoyao Metal les métaux architecturaux, les finitions et les détails qui façonnent les espaces.",
    "Descubra en la revista de Guoyao Metal los metales arquitectónicos, los acabados y los detalles que dan forma a un espacio.",
    "اكتشف في مجلة Guoyao Metal المعادن المعمارية وتشطيبات الأسطح والتفاصيل التي تشكّل ملامح المكان.",
    "Conheça os metais arquitetônicos, os acabamentos e os detalhes que dão forma aos espaços na revista da Guoyao Metal.",
  ],
  journalImage: ["Connection detail of a curved architectural metal entrance framework", "Détail d’assemblage d’une ossature d’entrée cintrée en métal", "Detalle de unión de la estructura metálica curva de una entrada", "تفاصيل وصلة في الهيكل المعدني المنحني لمدخل", "Detalhe da união da estrutura metálica curva de uma entrada"],
  journalStrip: ["Hand-Hammered Bronze · Ideas & Observations", "Bronze martelé à la main · Réflexions", "Bronce martillado a mano · Ideas y observaciones", "برونز مطروق يدويًا · أفكار وملاحظات", "Bronze martelado à mão · Ideias e observações"],
  publishedArticle: ["{n} Published Article", "{n} article publié", "{n} artículo publicado", "المقالات المنشورة · {n}", "{n} artigo publicado"],
  publishedArticles: ["{n} Published Articles", "{n} articles publiés", "{n} artículos publicados", "المقالات المنشورة · {n}", "{n} artigos publicados"],
  bronzeInteraction: [
    "Move cursor to catch bronze facets · Click to ripple",
    "Survolez le bronze pour révéler ses facettes · Cliquez pour créer une onde",
    "Mueva el cursor para ver las facetas del bronce · Haga clic para crear ondas",
    "حرّك المؤشر لإظهار أوجه البرونز · انقر لإحداث تموّجات",
    "Mova o cursor para revelar as facetas do bronze · Clique para criar ondas",
  ],
  journalFirst: ["The Material", "Le journal", "La revista", "مجلة", "A revista"],
  journalSecond: ["Journal.", "des matières.", "de materiales.", "المواد.", "de materiais."],
  journalLead: [
    "Notes on what we make and what goes into the making—covering alloy selection, surface finishing, welding tolerances, and architectural detailing from our Guangzhou studio.",
    "Notre atelier de Guangzhou raconte ses réalisations et ses méthodes, du choix des alliages aux finitions, en passant par les tolérances de soudage et les détails architecturaux.",
    "Desde nuestro taller de Guangzhou explicamos cómo elegimos las aleaciones, acabamos las superficies y definimos las tolerancias de soldadura y los detalles arquitectónicos.",
    "نشارككم من ورشتنا في قوانغتشو تفاصيل ما نصنعه، من اختيار السبائك وتشطيب الأسطح إلى تحديد سماحات اللحام والتفاصيل المعمارية.",
    "Em nossa oficina em Guangzhou, mostramos como escolhemos as ligas, fazemos os acabamentos e definimos as tolerâncias de soldagem e os detalhes arquitetônicos.",
  ],
  welding: ["Welding & Tolerances", "Soudage et tolérances", "Soldadura y tolerancias", "اللحام والسماحات", "Soldagem e tolerâncias"],
  craftsmanship: ["Craftsmanship", "Savoir-faire", "Artesanía", "الحرفية", "Trabalho artesanal"],
  featuredArticle: ["Featured article", "Article à la une", "Artículo destacado", "مقال مميز", "Artigo em destaque"],
  editorChoice: ["Editor’s Selection", "Choix de la rédaction", "Selección editorial", "اختيار المحرر", "Seleção editorial"],
  readTime: ["{n} min read", "{n} min de lecture", "{n} min de lectura", "مدة القراءة · {n} د", "{n} min de leitura"],
  readArticle: ["Read article", "Lire l’article", "Leer artículo", "قراءة المقال", "Ler artigo"],
  further: ["Further Reading", "À lire aussi", "Más lecturas", "قراءات إضافية", "Outras leituras"],
  notes: ["Workshop notes &", "Carnets d’atelier et", "Notas de taller y", "ملاحظات الورشة", "Notas da oficina e"],
  guides: ["technical guides.", "guides techniques.", "guías técnicas.", "وأدلة تقنية.", "guias técnicos."],
  articleCount: ["{n} articles in the journal", "{n} articles dans le journal", "{n} artículos en la revista", "عدد مقالات المجلة · {n}", "{n} artigos na revista"],
  filterArticles: ["Filter journal articles by category", "Filtrer les articles par catégorie", "Filtrar artículos por categoría", "تصفية المقالات حسب الفئة", "Filtrar artigos por categoria"],
  topics: ["Journal topics", "Thèmes du journal", "Temas de la revista", "مواضيع المجلة", "Temas da revista"],
  editorialLens: ["Our Editorial Lens", "Notre ligne éditoriale", "Nuestra línea editorial", "محاور المجلة", "Nossa linha editorial"],
  topicsFirst: ["Three disciplines", "Trois disciplines", "Tres disciplinas", "ثلاثة مجالات", "Três áreas"],
  topicsSecond: ["we write about.", "à découvrir.", "que abordamos.", "نكتب عنها.", "que abordamos."],
  materials: ["Materials & finishes", "Matériaux et finitions", "Materiales y acabados", "المواد والتشطيبات", "Materiais e acabamentos"],
  materialsDescription: [
    "Directional brushing, antique brass patination, mirror stainless steel, and grazing-light surface control.",
    "Brossage directionnel, patine du laiton vieilli, inox poli miroir et contrôle des surfaces en lumière rasante.",
    "Cepillado direccional, pátina de latón envejecido, acero inoxidable pulido a espejo y control de superficies con luz rasante.",
    "الصقل بالفرشاة في اتجاه محدد، وتعتيق النحاس الأصفر، وتلميع الفولاذ المقاوم للصدأ كالمرآة، وفحص الأسطح بإضاءة مائلة.",
    "Escovamento direcional, pátina de latão envelhecido, aço inox polido espelhado e inspeção de superfícies com luz rasante.",
  ],
  architecture: ["Architecture & interiors", "Architecture et intérieurs", "Arquitectura e interiores", "العمارة والتصميم الداخلي", "Arquitetura e interiores"],
  architectureDescription: [
    "Illuminated boutique elevations, curved atrium cladding, sculptural staircases, and bespoke display vitrines.",
    "Façades de boutiques éclairées, habillages cintrés d’atriums, escaliers sculpturaux et vitrines sur mesure.",
    "Fachadas iluminadas de tiendas, revestimientos curvos de atrios, escaleras escultóricas y vitrinas a medida.",
    "واجهات متاجر مضاءة وكسوات منحنية للأفنية الداخلية وسلالم نحتية وخزائن عرض مصممة حسب الطلب.",
    "Fachadas iluminadas de lojas, revestimentos curvos de átrios, escadas esculturais e vitrines sob medida.",
  ],
  details: ["Details & craftsmanship", "Détails et savoir-faire", "Detalles y artesanía", "التفاصيل والحرفية", "Detalhes e trabalho artesanal"],
  detailsDescription: [
    "TIG and laser welding standards, concealed subframe tolerances, mitered nodes, and 1:1 workshop verification.",
    "Normes de soudage TIG et laser, tolérances des ossatures cachées, joints d’onglet et contrôles grandeur nature en atelier.",
    "Normas de soldadura TIG y láser, tolerancias de subestructuras ocultas, uniones a inglete y comprobación a escala real en taller.",
    "معايير اللحام بتقنية TIG والليزر، وسماحات الهياكل المخفية، والوصلات المشطوفة، والتحقق بالحجم الطبيعي في الورشة.",
    "Normas de soldagem TIG e a laser, tolerâncias de subestruturas ocultas, juntas em meia-esquadria e verificação em escala real na oficina.",
  ],
  casesTitle: ["Architectural Metalwork Case Studies", "Réalisations en métallerie architecturale", "Proyectos de metalistería arquitectónica", "دراسات حالة للأعمال المعدنية المعمارية", "Projetos de metalurgia arquitetônica"],
  casesDescription: [
    "Explore published Guoyao Metal project stories, with the material choices, design briefs and architectural details behind each space.",
    "Découvrez les projets de Guoyao Metal, du cahier des charges au choix des matériaux et aux détails architecturaux de chaque espace.",
    "Explore los proyectos de Guoyao Metal, desde los requisitos de diseño hasta la elección de materiales y los detalles arquitectónicos de cada espacio.",
    "استكشف مشاريع Guoyao Metal ومتطلبات التصميم واختيار المواد والتفاصيل المعمارية لكل مساحة.",
    "Explore os projetos da Guoyao Metal, dos requisitos de projeto à escolha de materiais e aos detalhes arquitetônicos de cada espaço.",
  ],
  casesImage: ["Sculptural metal column cladding during workshop pre-assembly", "Prémontage en atelier d’un habillage de colonne en métal sculptural", "Premontaje en taller del revestimiento metálico escultórico de una columna", "تجميع أولي لكسوة عمود معدنية ذات طابع نحتي في الورشة", "Pré-montagem na oficina de um revestimento metálico escultural para coluna"],
  casesStrip: ["Fluted Champagne Brass · Selected Works Archive", "Laiton champagne cannelé · Projets choisis", "Latón champán acanalado · Proyectos seleccionados", "نحاس أصفر مخدد بلون الشامبانيا · مشاريع مختارة", "Latão champanhe canelado · Projetos selecionados"],
  brassInteraction: [
    "Move cursor to bend studio light · Click to ripple brass",
    "Déplacez le curseur pour modifier la lumière · Cliquez pour faire onduler le laiton",
    "Mueva el cursor para desviar la luz · Haga clic para crear ondas en el latón",
    "حرّك المؤشر لتغيير اتجاه الضوء · انقر لإحداث تموّجات على النحاس",
    "Mova o cursor para mudar a luz · Clique para criar ondas no latão",
  ],
  casesFirst: ["Material,", "La matière", "El material", "المادة", "O material"],
  casesSecond: ["in context.", "en situation.", "en contexto.", "في سياقها.", "em contexto."],
  casesLead: [
    "From the first shop drawing and finish coupon to full-scale workshop trial assembly and site installation—a closer look at the geometry, seams, and alloy decisions behind our architectural metalwork.",
    "Des premiers plans et échantillons de finition au montage à blanc grandeur nature et à la pose sur site, découvrez nos choix de géométrie, de joints et d’alliages.",
    "Desde los primeros planos y muestras de acabado hasta el montaje de prueba a escala real y la instalación en obra, descubra cómo definimos la geometría, las juntas y las aleaciones.",
    "من أول رسم تنفيذي وعينة تشطيب إلى التجميع التجريبي بالحجم الطبيعي والتركيب في الموقع، اكتشف كيف نحدد الأشكال الهندسية والفواصل ونختار السبائك.",
    "Dos primeiros desenhos e amostras de acabamento à montagem de teste em escala real e à instalação na obra, veja como definimos a geometria, as juntas e as ligas.",
  ],
  browse: ["Browse {n} Stories", "Voir les {n} projets", "Ver los {n} proyectos", "تصفّح المشاريع ({n})", "Ver os {n} projetos"],
  overview: ["Project archive overview", "Aperçu des réalisations", "Resumen de los proyectos", "نظرة عامة على المشاريع", "Visão geral dos projetos"],
  archive: ["Archive Index", "Répertoire", "Archivo", "الأرشيف", "Arquivo"],
  publishedProject: ["{n} Published Project", "{n} projet publié", "{n} proyecto publicado", "المشاريع المنشورة · {n}", "{n} projeto publicado"],
  publishedProjects: ["{n} Published Projects", "{n} projets publiés", "{n} proyectos publicados", "المشاريع المنشورة · {n}", "{n} projetos publicados"],
  verification: ["Verification", "Contrôle", "Control", "التحقق", "Verificação"],
  preassembly: ["1:1 Guangzhou Pre-Assembly", "Prémontage 1:1 à Guangzhou", "Premontaje 1:1 en Guangzhou", "تجميع أولي بمقياس 1:1 في قوانغتشو", "Pré-montagem 1:1 em Guangzhou"],
  scope: ["Scope", "Domaines", "Ámbito", "النطاق", "Escopo"],
  scopeValue: ["Facades · Cladding · Stairs", "Façades · Habillages · Escaliers", "Fachadas · Revestimientos · Escaleras", "واجهات · كسوات · سلالم", "Fachadas · Revestimentos · Escadas"],
  project: ["Project", "Projet", "Proyecto", "مشروع", "Projeto"],
  featuredCase: ["Featured Case Study", "Projet à la une", "Proyecto destacado", "مشروع مميز", "Projeto em destaque"],
  moreStories: ["More Project Stories", "Autres réalisations", "Más proyectos", "مشاريع أخرى", "Outros projetos"],
  forms: ["Engineered forms,", "Des formes étudiées", "Formas diseñadas", "أشكال هندسية", "Formas projetadas"],
  documented: ["documented in detail.", "et documentées en détail.", "y documentadas en detalle.", "موثّقة بالتفصيل.", "e documentadas em detalhe."],
  index: ["Index", "Index", "Índice", "الفهرس", "Índice"],
  otherWorks: ["{n} additional documented works", "Autres réalisations · {n}", "Otros proyectos · {n}", "مشاريع أخرى موثقة · {n}", "Outros projetos · {n}"],
  match: ["Showing {n} matching work", "{n} projet correspondant", "{n} proyecto encontrado", "المشاريع المطابقة · {n}", "{n} projeto encontrado"],
  matches: ["Showing {n} matching works", "{n} projets correspondants", "{n} proyectos encontrados", "المشاريع المطابقة · {n}", "{n} projetos encontrados"],
  filterCases: ["Filter case studies by category", "Filtrer les projets par catégorie", "Filtrar proyectos por categoría", "تصفية المشاريع حسب الفئة", "Filtrar projetos por categoria"],
  story: ["Project Story", "Réalisation", "Proyecto", "قصة المشروع", "Projeto"],
  inside: ["Inside the project", "Le projet en détail", "Detalles del proyecto", "تفاصيل المشروع", "Detalhes do projeto"],
  checkBack: ["Please check back", "Revenez bientôt", "Vuelva pronto", "يرجى العودة لاحقًا", "Volte em breve"],
  chapter: ["A new chapter", "Un nouveau chapitre", "Un nuevo capítulo", "فصل جديد", "Um novo capítulo"],
  journalOffline: ["Our journal is temporarily unavailable.", "Le journal est temporairement indisponible.", "La revista no está disponible temporalmente.", "المجلة غير متاحة مؤقتًا.", "A revista está temporariamente indisponível."],
  casesOffline: ["Our project archive is temporarily unavailable.", "Les projets sont temporairement indisponibles.", "Los proyectos no están disponibles temporalmente.", "أرشيف المشاريع غير متاح مؤقتًا.", "Os projetos estão temporariamente indisponíveis."],
  journalSoon: ["New perspectives are taking shape.", "De nouveaux articles sont en préparation.", "Estamos preparando nuevos artículos.", "نعمل على إعداد مقالات جديدة.", "Estamos preparando novos artigos."],
  casesSoon: ["Our project archive is taking shape.", "Nos réalisations seront bientôt en ligne.", "Pronto publicaremos nuestros proyectos.", "سننشر مشاريعنا هنا قريبًا.", "Em breve publicaremos nossos projetos."],
  retry: [
    "Please try again shortly. You can also start a conversation with our Guangzhou engineering team.",
    "Réessayez dans un instant ou contactez notre équipe d’ingénierie à Guangzhou.",
    "Inténtelo de nuevo en unos momentos o contacte con nuestro equipo de ingeniería en Guangzhou.",
    "حاول مجددًا بعد قليل أو تواصل مع فريقنا الهندسي في قوانغتشو.",
    "Tente novamente em instantes ou fale com a nossa equipe de engenharia em Guangzhou.",
  ],
  pending: [
    "We’ll publish new architectural metalwork records and technical stories here as they are released.",
    "Vous trouverez ici nos projets de métallerie architecturale et nos articles techniques dès leur publication.",
    "Aquí encontrará nuestros proyectos de metalistería arquitectónica y artículos técnicos a medida que se publiquen.",
    "سننشر هنا أحدث مشاريع الأعمال المعدنية المعمارية والمقالات التقنية فور صدورها.",
    "Aqui você encontrará nossos projetos de metalurgia arquitetônica e artigos técnicos assim que forem publicados.",
  ],
  contact: ["Start a conversation", "Nous contacter", "Contactar", "تواصل معنا", "Fale conosco"],
  backJournal: ["Back to the journal", "Retour au journal", "Volver a la revista", "العودة إلى المجلة", "Voltar à revista"],
  backCases: ["Back to case studies", "Retour aux projets", "Volver a los proyectos", "العودة إلى المشاريع", "Voltar aos projetos"],
  author: ["By", "Par", "Por", "بقلم", "Por"],
  published: ["Published", "Publié le", "Publicado el", "تاريخ النشر", "Publicado em"],
  updated: ["Updated", "Mis à jour le", "Actualizado el", "آخر تحديث", "Atualizado em"],
  englishArticle: ["", "Le texte intégral est en anglais.", "El artículo completo está en inglés.", "النص الكامل للمقال متاح باللغة الإنجليزية.", "O artigo completo está em inglês."],
  englishProject: ["", "Le dossier complet est en anglais.", "El proyecto completo está documentado en inglés.", "تفاصيل المشروع الكاملة متاحة باللغة الإنجليزية.", "A documentação completa do projeto está em inglês."],
  contents: ["In this article", "Dans cet article", "En este artículo", "محتويات المقال", "Neste artigo"],
  scrollTable: ["Scroll sideways to see all columns", "Faites défiler pour voir toutes les colonnes", "Desliza para ver todas las columnas", "مرّر أفقيًا لرؤية جميع الأعمدة", "Deslize para ver todas as colunas"],
  journal: ["The Material Journal", "Le journal des matières", "La revista de materiales", "مجلة المواد", "A revista de materiais"],
  perspectives: ["More perspectives on architectural metal, finishes, and fabrication standards.", "Retrouvez nos articles sur les métaux architecturaux, les finitions et les normes de fabrication.", "Más artículos sobre metales arquitectónicos, acabados y normas de fabricación.", "المزيد عن المعادن المعمارية والتشطيبات ومعايير التصنيع.", "Mais artigos sobre metais arquitetônicos, acabamentos e normas de fabricação."],
  materialInquiry: ["Material inquiry from:", "Demande de renseignements sur les matériaux ·", "Consulta sobre materiales ·", "استفسار عن المواد ·", "Consulta sobre materiais ·"],
  similarInquiry: ["Similar project to", "Projet similaire à", "Proyecto similar a", "مشروع مشابه لـ", "Projeto semelhante a"],
  discussMaterial: ["Discuss a material brief", "Parlons matériaux", "Consultar sobre materiales", "ناقش متطلبات المواد", "Falar sobre materiais"],
  exploreJournal: ["Explore the journal", "Explorer le journal", "Explorar la revista", "تصفّح المجلة", "Explorar a revista"],
  fabricationRecord: ["Documented Fabrication Record", "Dossier de fabrication", "Registro de fabricación", "سجل التصنيع", "Registro de fabricação"],
  brief: ["The Project Brief", "Cahier des charges", "Requisitos del proyecto", "متطلبات المشروع", "Requisitos do projeto"],
  briefFirst: ["A closer look", "Le projet", "El encargo", "نظرة أقرب", "O projeto"],
  briefSecond: ["at the brief.", "en détail.", "en detalle.", "على المتطلبات.", "em detalhe."],
  atGlance: ["Project at a glance", "Le projet en bref", "Resumen del proyecto", "لمحة عن المشروع", "Resumo do projeto"],
  caseContents: ["In this case study", "Sommaire du projet", "Contenido del proyecto", "محتويات دراسة الحالة", "Conteúdo do projeto"],
  video: ["Project video", "Vidéo du projet", "Vídeo del proyecto", "فيديو المشروع", "Vídeo do projeto"],
  reflections: ["Project reflections", "Retour sur le projet", "Reflexiones sobre el proyecto", "تأملات في المشروع", "Reflexões sobre o projeto"],
  related: ["Related reading", "À lire aussi", "Lecturas relacionadas", "قراءات ذات صلة", "Leituras relacionadas"],
  conclusionFirst: ["From the brief", "Du cahier des charges", "Del encargo", "من المتطلبات", "Dos requisitos"],
  conclusionSecond: ["to the detail.", "au détail.", "al detalle.", "إلى التفاصيل.", "aos detalhes."],
  continue: ["Continue Exploring", "Poursuivre la visite", "Seguir explorando", "تابع الاستكشاف", "Continue explorando"],
  discover: ["Discover more documented architectural metalwork stories.", "Découvrez d’autres réalisations en métallerie architecturale.", "Descubra más proyectos de metalistería arquitectónica.", "اكتشف المزيد من مشاريع الأعمال المعدنية المعمارية الموثقة.", "Conheça outros projetos de metalurgia arquitetônica."],
  discussSimilar: ["Discuss a similar brief", "Parler d’un projet similaire", "Consultar un proyecto similar", "ناقش مشروعًا مشابهًا", "Falar de um projeto similar"],
  exploreCases: ["Explore all case studies", "Voir tous les projets", "Ver todos los proyectos", "جميع المشاريع", "Ver todos os projetos"],
} satisfies Record<string, Translation>;

export function editorial(locale: Locale) {
  return (key: keyof typeof copy, count?: number | string) => {
    const value = copy[key][columns[locale]];
    return count === undefined ? value : value.replace("{n}", String(count));
  };
}

export function editorialDate(locale: Locale, date: string | Date) {
  return new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeZone: "UTC" }).format(new Date(date));
}
