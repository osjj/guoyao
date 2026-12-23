import type { Locale } from "./routing";

type Summary = [title: string, excerpt: string, coverImageAlt: string];

// Public card copy only. The CMS remains the source of the full article and case study.
const summaries: Record<string, Record<Locale, Summary>> = {
  "metalwork-raw-material-screening-process-and-quality-control": {
    en: [
      "Luxury Retail Fit-Out Metalwork: Raw Material Screening — Eight Gates, Fourteen Tests and Three Validation Rounds",
      "Procurement-grade raw-material screening guide for luxury metalwork: an 8-step closed loop with veto items; a 120→2 supplier funnel; a base-material grade matrix; 7 surface treatments and cost structure; on-site inspection; 14 contract tests and acceptance criteria; first-pass yield and ΔE control; tiered supplier management; an 8-week sampling timeline; 8 common failure modes; and 12 document types to archive.",
      "Supplier pre-screening on site: an auditor checking capacity and equipment in the stainless sheet-stock warehouse.",
    ],
    fr: [
      "Sélection des métaux pour les boutiques de luxe en huit étapes",
      "Huit étapes, quatorze essais et trois cycles de validation pour sélectionner les fournisseurs, contrôler les finitions et approuver les matières premières.",
      "Un auditeur vérifie les équipements et la capacité de stockage de tôles inox.",
    ],
    es: [
      "Selección de metales para tiendas de lujo en ocho etapas",
      "Ocho etapas, catorce pruebas y tres rondas de validación para evaluar proveedores, controlar acabados y aprobar las materias primas.",
      "Un auditor comprueba los equipos y la capacidad en un almacén de chapas de acero inoxidable.",
    ],
    ar: [
      "اختيار المعادن لمتاجر التجزئة الفاخرة في ثماني مراحل",
      "ثماني مراحل وأربعة عشر اختبارًا وثلاث جولات تحقق لتقييم المورّدين وضبط التشطيبات واعتماد المواد الخام.",
      "مدقق يفحص المعدات والطاقة الاستيعابية في مستودع ألواح الفولاذ المقاوم للصدأ.",
    ],
    pt: [
      "Seleção de metais para lojas de luxo em oito etapas",
      "Oito etapas, quatorze ensaios e três rodadas de validação para avaliar fornecedores, verificar acabamentos e aprovar matérias-primas.",
      "Um auditor verifica os equipamentos e a capacidade de um depósito de chapas de aço inox.",
    ],
  },
  "metalwork-welding-process-and-quality-control": {
    en: [
      "High-End Metalwork Welding: Full-Process Workmanship Standard",
      "A full-process welding workmanship standard for luxury retail, residence and hotel interiors: weld grade zoning, the ten-step process chain, base-metal and filler matching, TIG and laser welding parameters, groove design, distortion control, post-weld finishing, defect prevention and acceptance criteria.",
      "Stainless steel sheet-metal workshop with welding in progress",
    ],
    fr: [
      "Les normes de soudage en métallerie haut de gamme",
      "Du choix du métal d’apport aux contrôles de réception, suivez les dix étapes du soudage, avec les réglages TIG et laser, la maîtrise des déformations et les finitions.",
      "Soudage en cours dans un atelier de tôlerie inox.",
    ],
    es: [
      "Normas de soldadura para metalistería de alta gama",
      "Diez pasos desde la selección del metal de aporte hasta la recepción, con parámetros de soldadura TIG y láser, control de deformaciones y acabados.",
      "Trabajos de soldadura en un taller de chapa de acero inoxidable.",
    ],
    ar: [
      "معايير لحام الأعمال المعدنية الراقية",
      "عشر خطوات من اختيار معدن الحشو إلى فحوص القبول، تشمل إعدادات اللحام بتقنية TIG والليزر وضبط التشوهات والتشطيب.",
      "أعمال لحام جارية في ورشة ألواح الفولاذ المقاوم للصدأ.",
    ],
    pt: [
      "Padrões de soldagem para projetos metálicos de alto padrão",
      "Dez etapas da escolha do metal de adição à inspeção de recebimento, com parâmetros de soldagem TIG e a laser, controle de deformações e acabamento.",
      "Soldagem em uma oficina de chapas de aço inox.",
    ],
  },
  "metalwork-assembly-fit-out-process-and-quality-control": {
    en: [
      "Luxury Retail Fit-Out Metalwork: Assembly and Installation — 12 Process Steps, 28 Control Points and 6 Joint Details",
      "Concise guide to architectural metalwork assembly and fit-out for luxury retail, high-end residential and hospitality: differing priorities across three settings; base-material/surface systems with PVD colour control; 12 steps from 3D laser survey to handover (6 factory, 6 site) with control points; six joints from back-bolt hanging to concealed light coves; 12-week programme and overlaps; thermal expansion; six defects causing >80% of complaints; tool lists and acceptance criteria side by side.",
      "Luxury retail flagship facade at night clad in mirror-polished stainless steel and brushed brass fins with concealed linear lighting.",
    ],
    fr: [
      "Assemblage et pose de métallerie en boutique de luxe",
      "Du relevé laser 3D à la réception, passez en revue les 12 étapes, les 28 points de contrôle et les 6 détails d’assemblage en atelier et sur chantier.",
      "Façade de boutique de nuit, avec inox miroir, ailettes en laiton brossé et éclairage linéaire dissimulé.",
    ],
    es: [
      "Montaje e instalación de metalistería en tiendas de lujo",
      "Del levantamiento láser 3D a la entrega, repase 12 etapas, 28 puntos de control y 6 detalles de unión en taller y obra.",
      "Fachada nocturna de una tienda con acero inoxidable espejo, lamas de latón cepillado e iluminación lineal oculta.",
    ],
    ar: [
      "تجميع الأعمال المعدنية وتركيبها في المتاجر الفاخرة",
      "من المسح الليزري ثلاثي الأبعاد إلى التسليم، تعرّف على 12 خطوة و28 نقطة فحص و6 تفاصيل للوصلات في المصنع والموقع.",
      "واجهة متجر ليلًا بكسوة فولاذية عاكسة وزعانف من النحاس الأصفر المصقول وإضاءة خطية مخفية.",
    ],
    pt: [
      "Montagem e instalação de estruturas metálicas em lojas de luxo",
      "Do levantamento a laser 3D à entrega, confira 12 etapas, 28 pontos de controle e 6 detalhes de união na oficina e na obra.",
      "Fachada de loja à noite com aço inox espelhado, aletas de latão escovado e iluminação linear oculta.",
    ],
  },
  "luxury-metalwork-requirements-designers-owners": {
    en: [
      "What Luxury Projects Really Demand From Metalwork — Through the Eyes of the Designer and the Owner",
      "Luxury retail venues—boutiques, hotels, residences, museums—punish different metalwork failures. This guide pairs designer specs (signed samples, reflection integrity, 3 mm reveals, ΔE≤1.0) with owner issues (fingerprints, wobbling reflections, rattling seams, night glare, cleaning damage, ageing) and shared specs. It closes with a designer–owner–factory dialogue turning sentences into numbers, tests and evidence, plus a requirement-evidence matrix and six handover checks per venue.",
      "Designer, owner's development director and factory project manager reviewing metal sample coupons, shop drawings and a lobby render at one table.",
    ],
    fr: [
      "Métallerie de luxe, du point de vue du concepteur et du propriétaire",
      "Comment relier les échantillons approuvés, les reflets et la largeur des joints aux exigences d’entretien et de réception de chaque lieu.",
      "Des représentants du concepteur, du propriétaire et de l’usine examinent les échantillons et les plans.",
    ],
    es: [
      "Metales en proyectos de lujo según el diseñador y el propietario",
      "Cómo vincular las muestras aprobadas, los reflejos y el ancho de las juntas con las necesidades de mantenimiento y los criterios de entrega de cada espacio.",
      "El diseñador y los representantes del propietario y de la fábrica revisan muestras y planos.",
    ],
    ar: [
      "الأعمال المعدنية الفاخرة بعيون المصمم والمالك",
      "كيف تربط بين العينات المعتمدة وجودة الانعكاس وعرض الفواصل من جهة ومتطلبات التنظيف والتسليم لكل مساحة من جهة أخرى.",
      "المصمم وممثلا المالك والمصنع يراجعون العينات والرسومات.",
    ],
    pt: [
      "Metais em projetos de luxo na visão de projetistas e proprietários",
      "Como relacionar amostras aprovadas, reflexos e largura das juntas às necessidades de manutenção e aos critérios de entrega de cada ambiente.",
      "Projetista e representantes do proprietário e da fábrica analisam amostras e desenhos.",
    ],
  },
  "metalwork-cutting-fabrication-process-and-quality-control": {
    en: [
      "Metalwork Cutting and Fabrication: Full Process, Details and Quality Control",
      "A full-process technical guide to architectural metalwork fabrication for luxury retail, premium residential and hotel projects: material grades and surface finishes, nesting and cutting, V-grooving and bending, welding and polishing, PVD coating, four typical junction details, inspection standards, defect control and key production data.",
      "Fibre laser cutters and CNC press brakes on the shop floor of a stainless steel fabrication workshop, with sheet stock racked alongside.",
    ],
    fr: [
      "Découpe, fabrication et contrôle qualité des pièces métalliques",
      "Suivez la fabrication de la tôle, de l’imbrication et de la découpe au rainurage en V, au pliage et au dépôt PVD, avec quatre exemples de raccords.",
      "Machines de découpe laser et presses plieuses CNC près d’un stock de tôles.",
    ],
    es: [
      "Corte, fabricación y control de calidad de piezas metálicas",
      "Del anidado y corte de chapa al ranurado en V, el plegado y el recubrimiento PVD, con cuatro ejemplos de uniones.",
      "Máquinas de corte por láser y plegadoras CNC junto a estantes de chapas.",
    ],
    ar: [
      "قطع القطع المعدنية وتصنيعها وضبط جودتها",
      "من توزيع القطع على الألواح وقصها إلى الحز على شكل V والثني والطلاء بتقنية PVD، مع أربعة أمثلة على الوصلات.",
      "آلات قطع بالليزر ومكابس ثني CNC بجانب رفوف الألواح المعدنية.",
    ],
    pt: [
      "Corte, fabricação e controle de qualidade de peças metálicas",
      "Da distribuição das peças na chapa e do corte até a abertura de sulcos em V, a dobra e o revestimento PVD, com quatro exemplos de juntas.",
      "Máquinas de corte a laser e dobradeiras CNC junto a estantes de chapas.",
    ],
  },
  "architectural-metal-finishes-brushed-mirror-hammered-pvd-guide": {
    en: [
      "How to Specify Brushed, Mirror, Hammered and PVD Architectural Metal Finishes",
      "A buyer's guide to comparing brushed and mirror stainless steel, hammered brass and PVD colour on full-size samples, joints and curves before releasing a metalwork package.",
      "Close-up of a mitred hammered brass corner around a glazed display case",
    ],
    fr: [
      "Comment spécifier les finitions brossées, miroir, martelées et PVD",
      "Comparez l’inox brossé et miroir, le laiton martelé et les teintes PVD sur des échantillons grandeur nature, des joints et des courbes avant fabrication.",
      "Détail d’un angle à onglet en laiton martelé sur une vitrine.",
    ],
    es: [
      "Cómo especificar acabados cepillados, espejo, martillados y PVD",
      "Compare el acero inoxidable cepillado y espejo, el latón martillado y los colores PVD en muestras a escala real, juntas y curvas antes de fabricar.",
      "Detalle de una esquina a inglete de latón martillado en una vitrina.",
    ],
    ar: [
      "تحديد مواصفات التشطيبات المصقولة والعاكسة والمطروقة وطلاءات PVD",
      "قارن تشطيبات الفولاذ المقاوم للصدأ المصقولة والعاكسة والنحاس الأصفر المطروق وألوان PVD على عينات بالحجم الطبيعي وفواصل ومنحنيات قبل التصنيع.",
      "تفصيل لوصلة زاوية مشطوفة من النحاس الأصفر المطروق حول خزانة عرض زجاجية.",
    ],
    pt: [
      "Como especificar acabamentos escovados, espelhados, martelados e PVD",
      "Compare o aço inox escovado e espelhado, o latão martelado e as cores PVD em amostras em escala real, juntas e curvas antes da fabricação.",
      "Detalhe de um canto em meia-esquadria de latão martelado em uma vitrine.",
    ],
  },
  "why-1-to-1-factory-trial-assembly-matters-curved-metalwork": {
    en: [
      "What a 1:1 Factory Trial Assembly Should Prove for Curved Metalwork",
      "Use a full-scale workshop trial to check the hard-to-correct interfaces in curved cladding, handrails and balustrades. Define the trial extent, datums, finish review and evidence before packing.",
      "Four curved metal handrail runs on an unfinished stair mock-up in the workshop",
    ],
    fr: [
      "Que vérifier lors du montage à blanc à l’échelle 1:1 de pièces métalliques courbes ?",
      "Précisez le périmètre du montage, les repères et les contrôles de finition pour les habillages cintrés, les mains courantes et les garde-corps avant l’emballage.",
      "Quatre mains courantes métalliques courbes sur une maquette d’escalier en atelier.",
    ],
    es: [
      "Qué comprobar en el montaje de prueba a escala real de metales curvos",
      "Defina el alcance, las referencias y los controles de acabado para revestimientos curvos, pasamanos y barandillas antes de embalar.",
      "Cuatro tramos de pasamanos metálicos curvos en una maqueta de escalera en taller.",
    ],
    ar: [
      "ما الذي يثبته التجميع التجريبي بالحجم الطبيعي للأعمال المعدنية المنحنية؟",
      "حدّد نطاق التجميع والنقاط المرجعية وفحوص التشطيب للكسوات المنحنية ومساند اليد والدرابزينات قبل التغليف.",
      "أربعة مقاطع من مساند اليد المعدنية المنحنية على نموذج سلم في الورشة.",
    ],
    pt: [
      "O que verificar na montagem de teste em escala real de peças metálicas curvas",
      "Defina o escopo, as referências e os controles de acabamento de revestimentos curvos, corrimãos e guarda-corpos antes da embalagem.",
      "Quatro trechos de corrimão metálico curvo em um modelo de escada na oficina.",
    ],
  },
  "stainless-steel-304-vs-316l-brass-bronze-commercial-projects": {
    en: [
      "304 vs 316L Stainless Steel, Brass and Bronze for Commercial Metalwork",
      "Choose substrates for commercial metalwork by exposure and fabrication. Compare 304 with 316L stainless steel, identify brass and bronze alloys, and specify PVD separately from the base grade.",
      "Curved stainless steel column shells standing beside vertical inspection lights in the workshop",
    ],
    fr: [
      "Inox 304 ou 316L, laiton ou bronze pour un projet commercial",
      "Comparez les alliages selon l’exposition et les procédés de fabrication. Précisez le traitement PVD indépendamment de la nuance du métal de base.",
      "Coques de colonnes cintrées en inox près des lampes de contrôle.",
    ],
    es: [
      "Acero inoxidable 304 o 316L, latón y bronce en proyectos comerciales",
      "Compare aleaciones según la exposición y la fabricación. Especifique el tratamiento PVD por separado del grado del metal base.",
      "Revestimientos curvos de columnas en acero inoxidable junto a luces de inspección.",
    ],
    ar: [
      "الفولاذ المقاوم للصدأ 304 و316L والنحاس الأصفر والبرونز للمشاريع التجارية",
      "قارن السبائك حسب ظروف التعرض وطريقة التصنيع، وحدّد مواصفات طلاء PVD بصورة منفصلة عن درجة المعدن الأساسي.",
      "أغلفة أعمدة منحنية من الفولاذ المقاوم للصدأ بجانب مصابيح الفحص.",
    ],
    pt: [
      "Aço inox 304 ou 316L, latão e bronze em projetos comerciais",
      "Compare ligas conforme a exposição e a fabricação. Especifique o tratamento PVD separadamente do tipo de metal base.",
      "Revestimentos curvos de colunas em aço inox junto a luzes de inspeção.",
    ],
  },
  "how-to-prepare-rfq-package-custom-architectural-metalwork": {
    en: [
      "How to Prepare an RFQ Package for Custom Architectural Metalwork",
      "Build a fabricator-ready RFQ with coordinated drawings, finish and sample requirements, surveyed interfaces and a delivery route. Use the bid checklist to compare scope and assumptions.",
      "Unfinished curved escalator panel with parallel flutes on a workshop bench",
    ],
    fr: [
      "Préparer une demande de prix pour des pièces métalliques sur mesure",
      "Réunissez plans coordonnés, échantillons, relevés des interfaces et itinéraire de livraison pour comparer les offres à périmètre égal.",
      "Panneau cintré et cannelé d’escalier mécanique en cours de fabrication.",
    ],
    es: [
      "Cómo preparar una solicitud de cotización para metalistería a medida",
      "Reúna planos coordinados, muestras de acabado, medidas de las uniones y rutas de entrega para comparar ofertas de igual alcance.",
      "Panel curvo y acanalado de escalera mecánica sobre un banco de taller.",
    ],
    ar: [
      "كيفية إعداد طلب عرض سعر لأعمال معدنية معمارية حسب الطلب",
      "اجمع الرسومات المنسقة وعينات التشطيب وقياسات نقاط التقاء العناصر ومسار التسليم لمقارنة عروض الأسعار وفق نطاق واحد.",
      "لوح منحني ومخدد لسلم متحرك قيد التصنيع على منضدة الورشة.",
    ],
    pt: [
      "Como preparar um pedido de cotação para peças metálicas sob medida",
      "Reúna desenhos compatibilizados, amostras de acabamento, medidas das interfaces e rota de entrega para comparar propostas com o mesmo escopo.",
      "Painel curvo e canelado de escada rolante sobre uma bancada na oficina.",
    ],
  },
  "brushed-brass-vs-pvd-champagne-stainless-steel-commercial-interiors": {
    en: [
      "Brushed Brass vs. PVD Champagne Stainless Steel for Commercial Interiors",
      "Choose solid brass or champagne PVD stainless steel for vitrines, counters, cladding and handrails. Compare welded corners, finish batches, repair options and cleaning trials.",
      "Fluted brass counter front curving beneath a dark worktop in the workshop",
    ],
    fr: [
      "Laiton brossé ou inox PVD champagne pour les espaces commerciaux",
      "Comparez les angles soudés, les lots de finition, les réparations et les essais de nettoyage pour les vitrines, comptoirs, habillages et mains courantes.",
      "Façade de comptoir courbe en laiton cannelé sous un plateau sombre.",
    ],
    es: [
      "Latón cepillado o acero inoxidable PVD champán en interiores comerciales",
      "Compare esquinas soldadas, lotes de acabado, reparaciones y pruebas de limpieza en vitrinas, mostradores, revestimientos y pasamanos.",
      "Frente curvo de mostrador en latón acanalado bajo una encimera oscura.",
    ],
    ar: [
      "النحاس الأصفر المصقول أم الفولاذ المقاوم للصدأ بطلاء PVD بلون الشامبانيا؟",
      "قارن الزوايا الملحومة ودفعات التشطيب وخيارات الإصلاح واختبارات التنظيف لخزائن العرض والمناضد والكسوات ومساند اليد.",
      "واجهة منضدة منحنية من النحاس الأصفر المخدد تحت سطح داكن.",
    ],
    pt: [
      "Latão escovado ou aço inox PVD champanhe em interiores comerciais",
      "Compare cantos soldados, lotes de acabamento, reparos e testes de limpeza em vitrines, balcões, revestimentos e corrimãos.",
      "Frente curva de balcão em latão canelado sob um tampo escuro.",
    ],
  },
  "v-grooving-sharp-edge-bending-stainless-steel-architectural-panels": {
    en: [
      "V-Grooving and Sharp-Edge Bending for Stainless Steel Storefront, Elevator and Column Panels",
      "Specify a crisp stainless steel corner from survey to sample approval. Compare fold profiles, check residual thickness and bend allowance, and inspect seams under grazing light.",
      "Open metal storefront subframes arranged side by side on supports during a workshop trial",
    ],
    fr: [
      "Rainurage en V et pliage à arête vive de panneaux en inox",
      "Pour les devantures, ascenseurs et colonnes, comparez les plis, vérifiez l’épaisseur résiduelle et contrôlez les joints en lumière rasante.",
      "Ossatures métalliques de devantures sur des supports lors d’un montage à blanc.",
    ],
    es: [
      "Ranurado en V y plegado de aristas vivas en paneles de acero inoxidable",
      "Compare pliegues, compruebe el espesor residual e inspeccione las juntas con luz rasante en paneles de escaparates, ascensores y columnas.",
      "Subestructuras metálicas de escaparates sobre soportes durante una prueba en taller.",
    ],
    ar: [
      "الحز على شكل V وثني الحواف الحادة لألواح الفولاذ المقاوم للصدأ",
      "قارن أشكال الثني وتحقق من السمك المتبقي وافحص الفواصل تحت ضوء مائل لألواح واجهات المتاجر والمصاعد والأعمدة.",
      "هياكل معدنية فرعية لواجهات المتاجر مصطفة على حوامل أثناء تجربة في الورشة.",
    ],
    pt: [
      "Sulcos em V e dobras de cantos vivos em painéis de aço inox",
      "Compare perfis de dobra, verifique a espessura residual e inspecione juntas com luz rasante em painéis de vitrines, elevadores e colunas.",
      "Subestruturas metálicas de vitrines sobre suportes durante um teste na oficina.",
    ],
  },
  "escalator-cladding-soffit-metal-panels-design-fabrication-guide": {
    en: [
      "Escalator Cladding and Soffit Metal Panels: Curved Geometry, Subframes and Site Access",
      "Set out the joints of an escalator soffit, coordinate truss clearances and access panels, and specify a full-size trial of the incline and curved end pod before crating.",
      "Illuminated fluted metal casing beside the handrail and steps at an escalator landing",
    ],
    fr: [
      "Habillage métallique et sous-face d’escalier mécanique",
      "Implantez les joints, prévoyez les dégagements et les trappes d’accès, puis testez la pente et l’extrémité courbe à l’échelle réelle avant l’emballage.",
      "Habillage métallique cannelé et éclairé près du palier d’un escalier mécanique.",
    ],
    es: [
      "Revestimientos y paneles metálicos bajo escaleras mecánicas",
      "Defina las juntas, las holguras y los registros de acceso. Pruebe el tramo inclinado y el extremo curvo a escala real antes de embalar.",
      "Revestimiento metálico acanalado e iluminado junto al rellano de una escalera mecánica.",
    ],
    ar: [
      "الكسوات المعدنية والألواح السفلية للسلالم المتحركة",
      "حدّد مواضع الفواصل والخلوص حول الهيكل وفتحات الصيانة، واختبر الجزء المائل والنهاية المنحنية بالحجم الطبيعي قبل التغليف.",
      "كسوة معدنية مخددة ومضاءة عند بسطة سلم متحرك.",
    ],
    pt: [
      "Revestimentos e painéis metálicos sob escadas rolantes",
      "Defina as juntas, as folgas e os painéis de acesso. Teste o trecho inclinado e a extremidade curva em escala real antes de embalar.",
      "Revestimento metálico canelado e iluminado junto ao patamar de uma escada rolante.",
    ],
  },
  "architectural-storefront-subframes-datums-glazing-tolerances": {
    en: [
      "Storefront Subframes: 7 Gates for Datums & Glazing",
      "Release a storefront subframe on three numbers: one survey datum, a +/-2 mm glazing rebate line and 20 mm of site adjustment. Seven gates, six failure modes.",
      "A steel storefront subframe erected inside a shopping mall, with a red laser datum line across the soffit and installers checking the base track.",
    ],
    fr: [
      "Ossatures de devanture, sept contrôles des repères et du vitrage",
      "Un repère de relevé unique, une ligne de feuillure à ±2 mm et 20 mm de réglage sur site. Découvrez les sept contrôles et six défauts possibles.",
      "Ossature en acier et repère laser rouge dans un centre commercial, avec contrôle du rail bas.",
    ],
    es: [
      "Subestructuras de escaparates y siete controles de referencias y acristalamiento",
      "Una referencia de levantamiento, una línea de galce de ±2 mm y 20 mm de ajuste en obra. Siete controles y seis fallos posibles.",
      "Instaladores revisan el carril inferior de una estructura de acero bajo una línea láser roja.",
    ],
    ar: [
      "سبعة فحوص للمناسيب وتركيب الزجاج في هياكل واجهات المتاجر",
      "مرجع مساحي واحد وخط تجويف الزجاج بسماح ±2 مم ومجال ضبط 20 مم في الموقع. تعرّف على سبعة فحوص وستة أوجه محتملة للخلل.",
      "فنيو تركيب يفحصون المسار السفلي لهيكل فولاذي تحت خط ليزر أحمر في مركز تجاري.",
    ],
    pt: [
      "Subestruturas de vitrines e sete verificações de referências e vidros",
      "Uma referência de levantamento, linha de encaixe do vidro com tolerância de ±2 mm e 20 mm de ajuste na obra. Sete controles e seis falhas possíveis.",
      "Instaladores verificam a guia inferior de uma estrutura de aço sob uma linha de laser vermelho.",
    ],
  },
  "backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access": {
    en: [
      "Backlit Metal Facades: Diffuser Depth & LED Uniformity Spec",
      "Backlit metal storefronts pass on three numbers: 1:1–1.5:1 diffuser setback, 5% LED uniformity and a driver reachable in 10 minutes. Seven approval gates.",
      "A golden backlit metal storefront facade at night, seen from the street, with large illuminated panels framed by dark bronze reveals and display windows below.",
    ],
    fr: [
      "Façades métalliques rétroéclairées, recul du diffuseur et uniformité des LED",
      "Sept contrôles d’approbation, avec un rapport de recul de 1:1 à 1,5:1, une uniformité LED de 5 % et l’accès à l’alimentation en dix minutes.",
      "Façade dorée rétroéclairée de nuit, avec panneaux lumineux et encadrements bronze foncé.",
    ],
    es: [
      "Fachadas metálicas retroiluminadas, profundidad del difusor y uniformidad LED",
      "Siete controles de aprobación con una relación de separación de 1:1 a 1,5:1, uniformidad LED del 5 % y acceso al controlador en diez minutos.",
      "Fachada dorada retroiluminada de noche con paneles luminosos enmarcados en bronce oscuro.",
    ],
    ar: [
      "الواجهات المعدنية ذات الإضاءة الخلفية وعمق الناشر وتجانس إضاءة LED",
      "سبعة فحوص للاعتماد تشمل نسبة بُعد الناشر من 1:1 إلى 1.5:1، وتجانس إضاءة LED بنسبة 5%، والوصول إلى وحدة التشغيل خلال عشر دقائق.",
      "واجهة ذهبية بإضاءة خلفية ليلًا وألواح مضيئة بإطارات برونزية داكنة.",
    ],
    pt: [
      "Fachadas metálicas retroiluminadas, profundidade do difusor e uniformidade dos LEDs",
      "Sete controles de aprovação com proporção de recuo de 1:1 a 1,5:1, uniformidade de LED de 5% e acesso ao driver em dez minutos.",
      "Fachada dourada retroiluminada à noite com painéis luminosos em molduras de bronze escuro.",
    ],
  },
  "stainless-steel-column-covers-panel-splits-reveal-joints-site-measurements": {
    en: [
      "Stainless Steel Column Covers: Panel Splits, Reveal Joints and Site Measurements",
      "Use a full-height workshop trial to plan panel splits, check a recessed joint and decide which site dimensions a fabricator needs before quoting column cladding.",
      "Two curved stainless steel column mock-ups beside vertical inspection lights in the workshop",
    ],
    fr: [
      "Habillage de colonnes en inox, calepinage, joints creux et relevés sur site",
      "Un montage à blanc sur toute la hauteur permet de répartir les panneaux, de vérifier le joint creux et de préciser les cotes nécessaires au devis.",
      "Deux maquettes de colonnes en inox cintré près des lampes de contrôle.",
    ],
    es: [
      "Revestimiento de columnas de acero inoxidable, despiece, juntas rehundidas y medidas",
      "Una prueba a altura completa permite planificar el despiece, comprobar una junta rehundida y definir las medidas necesarias para cotizar.",
      "Dos modelos de columnas de acero inoxidable curvo junto a las luces de inspección.",
    ],
    ar: [
      "كسوة الأعمدة بالفولاذ المقاوم للصدأ وتقسيم الألواح والفواصل الغائرة والقياسات",
      "استخدم نموذجًا بارتفاع كامل لتخطيط تقسيم الألواح وفحص فاصل غائر وتحديد القياسات الميدانية اللازمة للتسعير.",
      "نموذجان لعمودين منحنيين من الفولاذ المقاوم للصدأ بجانب مصابيح الفحص.",
    ],
    pt: [
      "Revestimento de colunas de aço inox, divisão dos painéis, juntas rebaixadas e medições",
      "Um teste em altura total permite planejar a divisão dos painéis, verificar uma junta rebaixada e definir as medidas necessárias para a cotação.",
      "Dois modelos de colunas em aço inox curvo junto às luzes de inspeção.",
    ],
  },
  "murray-road-column-cladding": {
    en: [
      "Double-Curved Satin Stainless Steel Column Cladding — Workshop 1:1 Trial Assembly",
      "A full-height workshop trial for double-curved satin stainless steel column cladding in Central Hong Kong, showing formed skins, steel ring frames, inspection lighting and narrow seams.",
      "Full-height curved stainless steel mock-ups beside inspection lights",
    ],
    fr: [
      "Montage à blanc à l’échelle 1:1 d’un habillage de colonne en inox satiné à double courbure",
      "Pour le quartier Central de Hong Kong, l’essai en atelier sur toute la hauteur montre les tôles formées, les anneaux d’acier et les joints fins sous l’éclairage de contrôle.",
      "Maquettes grandeur nature en inox cintré près des lampes de contrôle.",
    ],
    es: [
      "Montaje de prueba a escala real de columnas con doble curvatura en acero inoxidable satinado",
      "La prueba a altura completa para el distrito Central de Hong Kong muestra chapas conformadas, aros de acero y juntas finas bajo luces de inspección.",
      "Modelos de acero inoxidable curvo a altura completa junto a luces de inspección.",
    ],
    ar: [
      "تجميع تجريبي بالحجم الطبيعي لكسوة أعمدة مزدوجة الانحناء من الفولاذ الساتاني المقاوم للصدأ",
      "يوضح نموذج الورشة بارتفاع كامل لمشروع في منطقة سنترال في هونغ كونغ الألواح المشكلة والإطارات الحلقية الفولاذية والفواصل الدقيقة تحت إضاءة الفحص.",
      "نماذج فولاذية منحنية بارتفاع كامل بجانب مصابيح الفحص.",
    ],
    pt: [
      "Montagem de teste em escala real de revestimento de colunas em aço inox acetinado de dupla curvatura",
      "O teste em altura total para o distrito Central de Hong Kong mostra chapas conformadas, anéis de aço e juntas estreitas sob iluminação de inspeção.",
      "Modelos em altura total de aço inox curvo junto a luzes de inspeção.",
    ],
  },
  "curved-fluted-escalator-atrium-cladding": {
    en: [
      "Double-Curved Fluted Metal Escalator Cladding for a Multi-Level Atrium",
      "Champagne-bronze fluted metal cladding wraps the escalator undersides and rounded end pods of a multi-level retail atrium. Workshop and site photographs show the bare panels, the full-scale fit-up and the installed casings.",
      "Matching champagne-bronze fluted escalator casings on either side of a retail atrium",
    ],
    fr: [
      "Habillages cannelés à double courbure pour les escaliers mécaniques d’un atrium",
      "Le métal cannelé couleur bronze champagne enveloppe les sous-faces et les extrémités arrondies. Les photos suivent les panneaux de l’essai en atelier à la pose dans l’atrium.",
      "Habillages cannelés bronze champagne des deux côtés d’un atrium commercial.",
    ],
    es: [
      "Revestimientos metálicos acanalados de doble curvatura para escaleras mecánicas de un atrio",
      "El metal acanalado en tono bronce champán cubre las caras inferiores y los extremos redondeados. Las fotos muestran los paneles desde el montaje de prueba hasta la instalación.",
      "Revestimientos acanalados en bronce champán a ambos lados de un atrio comercial.",
    ],
    ar: [
      "كسوة معدنية مخددة مزدوجة الانحناء لسلالم متحركة في بهو متعدد الطوابق",
      "يلتف المعدن المخدد بلون البرونز الشامباني حول الأسطح السفلية والأطراف المستديرة. توثّق الصور المراحل من الألواح الخام والتجميع التجريبي إلى التركيب في البهو.",
      "كسوة مخددة بلون البرونز الشامباني على جانبي بهو تجاري.",
    ],
    pt: [
      "Revestimentos metálicos canelados de dupla curvatura para escadas rolantes de um átrio",
      "O metal canelado em tom bronze champanhe reveste as faces inferiores e as pontas arredondadas. As fotos acompanham os painéis do teste na oficina à instalação.",
      "Revestimentos canelados em bronze champanhe dos dois lados de um átrio comercial.",
    ],
  },
  "helical-metal-feature-staircase": {
    en: [
      "Sculptural Helical Metal Staircase & Curved Balustrade Fabrication",
      "A commercial feature stair documented from curved steel erection to near-complete fit-out, with dark profiled handrails, mirror-finished stainless steel balusters and black stone treads.",
      "Near-complete helical staircase with dark handrails and polished balusters across two levels",
    ],
    fr: [
      "Fabrication d’un escalier hélicoïdal sculptural et de son garde-corps cintré",
      "De la pose de la structure en acier courbe aux dernières finitions, découvrez les mains courantes foncées, les balustres en inox miroir et les marches en pierre noire.",
      "Escalier hélicoïdal presque terminé sur deux niveaux avec mains courantes foncées et balustres polis.",
    ],
    es: [
      "Fabricación de una escalera helicoidal escultórica con barandilla curva",
      "Desde el montaje de la estructura de acero curvo hasta los acabados finales, con pasamanos oscuros, balaustres de acero inoxidable espejo y peldaños de piedra negra.",
      "Escalera helicoidal casi terminada en dos niveles con pasamanos oscuros y balaustres pulidos.",
    ],
    ar: [
      "تصنيع سلم معدني حلزوني بطابع نحتي ودرابزين منحني",
      "توثيق المراحل من نصب الهيكل الفولاذي المنحني إلى قرب اكتمال التشطيبات، مع مساند يد داكنة وقوائم فولاذية عاكسة ودرجات حجرية سوداء.",
      "سلم حلزوني شبه مكتمل من مستويين بمساند يد داكنة وقوائم مصقولة.",
    ],
    pt: [
      "Fabricação de escada helicoidal escultural com guarda-corpo curvo",
      "Da montagem da estrutura de aço curvo aos acabamentos finais, com corrimãos escuros, balaústres de aço inox espelhado e degraus de pedra preta.",
      "Escada helicoidal quase pronta em dois níveis com corrimãos escuros e balaústres polidos.",
    ],
  },
  "luxury-hotel-lobby-brass-vitrines-ffe": {
    en: [
      "Bespoke Hammered Brass Display Vitrines & Hotel Lobby FF&E Metalwork",
      "Workshop fabrication, dry-fit and lighting checks for hammered brass display vitrines, lacquered back-bar joinery and coordinating marble-topped lobby furniture.",
      "Hammered-brass and glass display vitrine during a workshop lighting check",
    ],
    fr: [
      "Vitrines sur mesure en laiton martelé et mobilier de hall d’hôtel",
      "Fabrication en atelier, montage à blanc et essais d’éclairage des vitrines en laiton martelé, de l’arrière-bar laqué et du mobilier assorti à dessus en marbre.",
      "Essai d’éclairage en atelier d’une vitrine en laiton martelé et en verre.",
    ],
    es: [
      "Vitrinas de latón martillado a medida y mobiliario para vestíbulo de hotel",
      "Fabricación, montaje en seco y pruebas de iluminación en taller para vitrinas de latón martillado, carpintería lacada de la contrabarra y muebles con encimeras de mármol.",
      "Prueba de iluminación de una vitrina de latón martillado y vidrio en taller.",
    ],
    ar: [
      "خزائن عرض حسب الطلب من النحاس الأصفر المطروق وأثاث بهو فندق",
      "التصنيع والتجميع التجريبي واختبارات الإضاءة في الورشة لخزائن العرض النحاسية وأعمال النجارة المطلية خلف المنضدة وأثاث البهو ذي الأسطح الرخامية.",
      "اختبار إضاءة في الورشة لخزانة عرض من النحاس الأصفر المطروق والزجاج.",
    ],
    pt: [
      "Vitrines sob medida em latão martelado e mobiliário para saguão de hotel",
      "Fabricação, montagem a seco e testes de iluminação na oficina para vitrines de latão martelado, marcenaria laqueada atrás do bar e móveis com tampo de mármore.",
      "Teste de iluminação de uma vitrine de latão martelado e vidro na oficina.",
    ],
  },
  "backlit-fluted-metal-boutique-facade": {
    en: [
      "Backlit Fluted Metal Storefront Facade & Integrated Lighting System",
      "Folded silver metal, a steel subframe, prismatic facing and integrated lighting form an illuminated retail facade documented through workshop trials and installed views.",
      "Illuminated two-story retail facade with fluted sections seen around a corner",
    ],
    fr: [
      "Devanture en métal cannelé rétroéclairé avec éclairage intégré",
      "Du montage en atelier à la façade installée, découvrez le métal argenté plié, l’ossature en acier, le parement prismatique et l’éclairage intégré.",
      "Façade commerciale éclairée sur deux niveaux avec des sections cannelées à l’angle.",
    ],
    es: [
      "Fachada comercial de metal acanalado retroiluminado con iluminación integrada",
      "Las pruebas en taller y las vistas finales muestran el metal plateado plegado, la subestructura de acero, el revestimiento prismático y la iluminación integrada.",
      "Fachada comercial iluminada de dos plantas con tramos acanalados en la esquina.",
    ],
    ar: [
      "واجهة متجر معدنية مخددة بإضاءة خلفية ونظام إنارة مدمج",
      "تعرض صور تجارب الورشة والتركيب النهائي المعدن الفضي المطوي والهيكل الفولاذي والكسوة المنشورية والإضاءة المدمجة.",
      "واجهة متجر مضاءة من طابقين تضم أجزاء مخددة حول الزاوية.",
    ],
    pt: [
      "Fachada de loja em metal canelado retroiluminado com iluminação integrada",
      "Os testes na oficina e as fotos da instalação mostram o metal prateado dobrado, a subestrutura de aço, o revestimento prismático e a iluminação integrada.",
      "Fachada comercial iluminada de dois andares com trechos canelados na esquina.",
    ],
  },
  "elliptical-curved-metal-entrance-pavilion": {
    en: [
      "Elliptical Curved Metal Entrance Pavilion — 1:1 Factory Pre-Assembly",
      "A full-size workshop dry fit of a curved metal retail pavilion, documenting the oval ring beams, steel ties, paired uprights, fascia joints and curved base.",
      "Front view of an elliptical entrance pavilion standing in the workshop",
    ],
    fr: [
      "Prémontage à l’échelle 1:1 d’un pavillon d’entrée métallique elliptique",
      "Le montage à blanc grandeur nature permet d’examiner les poutres annulaires ovales, les tirants en acier, les montants jumelés, les joints de bandeau et la base courbe.",
      "Vue de face d’un pavillon d’entrée elliptique en atelier.",
    ],
    es: [
      "Premontaje a escala real de un pabellón de entrada metálico elíptico",
      "El montaje en seco permite examinar las vigas anulares ovaladas, los tirantes de acero, los montantes dobles, las juntas del frente y la base curva.",
      "Vista frontal de un pabellón de entrada elíptico en taller.",
    ],
    ar: [
      "تجميع أولي بالحجم الطبيعي لجناح مدخل معدني بيضاوي",
      "يوثّق التجميع التجريبي في الورشة الكمرات الحلقية البيضاوية والشدادات الفولاذية والقوائم المزدوجة وفواصل الشريط الأمامي والقاعدة المنحنية.",
      "منظر أمامي لجناح مدخل بيضاوي في الورشة.",
    ],
    pt: [
      "Pré-montagem em escala real de pavilhão metálico de entrada elíptica",
      "A montagem a seco mostra as vigas anulares ovais, os tirantes de aço, os montantes duplos, as juntas da testeira e a base curva.",
      "Vista frontal de um pavilhão de entrada elíptico na oficina.",
    ],
  },
};

type EditorialSource = { slug: string; title: string; excerpt: string; coverImageAlt?: string };

export function localizeEditorial<T extends EditorialSource>(locale: Locale, source: T): T {
  if (locale === "en" || !Object.hasOwn(summaries, source.slug)) return source;
  const translations = summaries[source.slug];
  const [originalTitle, originalExcerpt, originalAlt] = translations.en;
  // A CMS revision must never be hidden by a translation of the previous version.
  if (source.title !== originalTitle || source.excerpt !== originalExcerpt) return source;
  const [title, excerpt, coverImageAlt] = translations[locale];
  return {
    ...source,
    title,
    excerpt,
    ...(source.coverImageAlt === originalAlt && { coverImageAlt }),
  };
}
