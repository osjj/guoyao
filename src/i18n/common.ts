import { translatedLocales, type Locale } from "./routing";

// English source, followed by French, Spanish, Arabic and Portuguese.
type Translations = [fr: string, es: string, ar: string, pt: string];

const common: Record<string, Translations> = {
  "Skip to content": ["Aller au contenu", "Saltar al contenido", "تخطَّ إلى المحتوى", "Ir para o conteúdo"],
  "Home": ["Accueil", "Inicio", "الرئيسية", "Início"],
  "Capabilities": ["Savoir-faire", "Capacidades", "قدراتنا", "Capacidades"],
  "Finish samples": ["Échantillons de finitions", "Muestras de acabados", "عينات التشطيبات", "Amostras de acabamentos"],
  "Focused Fabrication Packages & Finish Samples": [
    "Ouvrages sur mesure et échantillons de finitions",
    "Fabricación especializada y muestras de acabados",
    "أعمال معدنية متخصصة وعينات التشطيبات",
    "Fabricação especializada e amostras de acabamentos",
  ],
  "Projects": ["Projets", "Proyectos", "المشاريع", "Projetos"],
  "Blog": ["Blog", "Blog", "المدونة", "Blog"],
  "About": ["À propos", "Nosotros", "من نحن", "Sobre nós"],
  "Language": ["Langue", "Idioma", "اللغة", "Idioma"],
  "Guoyao Metal, home": ["Guoyao Metal, accueil", "Guoyao Metal, inicio", "Guoyao Metal، الرئيسية", "Guoyao Metal, início"],
  "Guoyao Metal, back to top": ["Guoyao Metal, haut de page", "Guoyao Metal, volver arriba", "Guoyao Metal، العودة إلى الأعلى", "Guoyao Metal, voltar ao topo"],
  "Primary navigation": ["Navigation principale", "Navegación principal", "التنقل الرئيسي", "Navegação principal"],
  "Mobile navigation": ["Navigation mobile", "Navegación móvil", "التنقل على الهاتف", "Navegação móvel"],
  "Open navigation menu": ["Ouvrir le menu", "Abrir el menú", "فتح قائمة التنقل", "Abrir o menu"],
  "Close navigation menu": ["Fermer le menu", "Cerrar el menú", "إغلاق قائمة التنقل", "Fechar o menu"],
  "Menu": ["Menu", "Menú", "القائمة", "Menu"],
  "Start a Project": ["Lancer un projet", "Iniciar un proyecto", "ابدأ مشروعًا", "Iniciar um projeto"],
  "Footer navigation": ["Navigation de pied de page", "Navegación del pie de página", "روابط تذييل الصفحة", "Navegação do rodapé"],
  "Case Studies": ["Études de cas", "Casos de estudio", "دراسات حالة", "Estudos de caso"],
  "Technical Journal": ["Revue technique", "Revista técnica", "المجلة التقنية", "Revista técnica"],
  "About Guoyao": ["À propos de Guoyao", "Sobre Guoyao", "عن Guoyao", "Sobre a Guoyao"],
  "Discuss Your Project": ["Parlons de votre projet", "Hablemos de su proyecto", "ناقش مشروعك معنا", "Vamos falar do seu projeto"],
  "Back to top": ["Haut de page", "Volver arriba", "العودة إلى الأعلى", "Voltar ao topo"],
  "Top": ["Haut", "Arriba", "أعلى", "Topo"],
  "Fabrication capabilities": ["Savoir-faire de fabrication", "Capacidades de fabricación", "قدرات التصنيع", "Capacidades de fabricação"],
  "Storefronts & facades": ["Devantures et façades", "Escaparates y fachadas", "واجهات المتاجر والمباني", "Fachadas de lojas e edifícios"],
  "Curved cladding": ["Habillages courbes", "Revestimientos curvos", "الكسوات المنحنية", "Revestimentos curvos"],
  "Stairs & balustrades": ["Escaliers et garde-corps", "Escaleras y barandillas", "السلالم والدرابزينات", "Escadas e guarda-corpos"],
  "Vitrines & hospitality FF&E": ["Vitrines et mobilier hôtelier", "Vitrinas y equipamiento hotelero", "خزائن العرض وتجهيزات الفنادق", "Vitrines e mobiliário hoteleiro"],
  "Start a Fabrication Brief": ["Préparer votre dossier de fabrication", "Prepare su solicitud de fabricación", "تحضير متطلبات التصنيع", "Prepare seu pedido de fabricação"],
  "Send your drawings.": ["Envoyez vos plans.", "Envíenos sus planos.", "أرسل رسوماتك.", "Envie seus desenhos."],
  "We’ll shape the alloy.": ["Nous façonnerons le métal.", "Daremos forma al metal.", "سنشكّل المعدن.", "Daremos forma ao metal."],
  "Share architectural plans, surface samples, or concept Rhino models with our Guangzhou engineering team for technical feasibility review and sample quoting.": [
    "Envoyez vos plans, échantillons de finition ou modèles Rhino à nos ingénieurs de Guangzhou pour une étude de faisabilité et un devis d’échantillonnage.",
    "Comparta planos, muestras de acabados o modelos conceptuales de Rhino con nuestros ingenieros en Guangzhou para evaluar la viabilidad técnica y cotizar las muestras.",
    "شارك المخططات المعمارية أو عينات التشطيب أو نماذج Rhino الأولية مع فريقنا الهندسي في قوانغتشو لدراسة الجدوى الفنية وتسعير العينات.",
    "Envie plantas, amostras de acabamento ou modelos conceituais do Rhino à nossa equipe de engenharia em Guangzhou para avaliar a viabilidade técnica e orçar as amostras.",
  ],
  "Recommended Brief Package": ["Éléments à joindre", "Documentación recomendada", "المعلومات المقترحة للطلب", "Documentação recomendada"],
  "Project location & architectural application": ["Lieu du projet et application architecturale", "Ubicación del proyecto y uso arquitectónico", "موقع المشروع والاستخدام المعماري", "Local do projeto e aplicação arquitetônica"],
  "CAD / PDF drawings & approximate dimensions": ["Plans CAO ou PDF et dimensions approximatives", "Planos CAD o PDF y medidas aproximadas", "رسومات CAD أو PDF والأبعاد التقريبية", "Desenhos CAD ou PDF e dimensões aproximadas"],
  "Finish references, quantities & target schedule": ["Références de finition, quantités et délais souhaités", "Referencias de acabado, cantidades y plazos previstos", "مراجع التشطيب والكميات والجدول الزمني المطلوب", "Referências de acabamento, quantidades e prazos previstos"],
};

export function commonText(locale: Locale, source: string): string {
  if (locale === "en" || !Object.hasOwn(common, source)) return source;
  return common[source][translatedLocales.indexOf(locale)];
}
