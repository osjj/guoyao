import type { Locale } from "./routing";

type Note = {
  href: string;
  text: Record<Locale, [before: string, link: string, after: string]>;
};

export const caseNotes: Record<string, Note> = {
  "curved-fluted-escalator-atrium-cladding/workshop-trial-assembly": {
    href: "/blog/escalator-cladding-soffit-metal-panels-design-fabrication-guide#set-out-the-side-soffit-and-end-pod-as-adjoining-surfaces",
    text: {
      en: ["Follow one flute from the inclined underside into the rounded nose. Our ", "escalator cladding guide", " shows where the soffit, side fascia and end pod meet and which drawings to compare before fixing the panel splits."],
      fr: ["Suivez une cannelure depuis la sous-face inclinée jusqu’au nez arrondi. Notre ", "guide de l’habillage des escaliers mécaniques", " montre où se rejoignent la sous-face, le bandeau latéral et le capot d’extrémité, ainsi que les plans à comparer avant de fixer le découpage des panneaux."],
      es: ["Siga una acanaladura desde el intradós inclinado hasta el extremo redondeado. Nuestra ", "guía de revestimiento de escaleras mecánicas", " muestra dónde se unen el intradós, el faldón lateral y el remate, y qué planos comparar antes de definir la división de los paneles."],
      ar: ["تتبّع أحد الأخاديد من السطح السفلي المائل إلى الطرف المستدير. يبيّن ", "دليل كسوة السلالم المتحركة", " موضع التقاء السطح السفلي بالشريط الجانبي وغطاء الطرف، والرسومات التي تجب مقارنتها قبل تحديد تقسيم الألواح."],
      pt: ["Acompanhe uma canelura desde a face inferior inclinada até a ponta arredondada. Nosso ", "guia de revestimento de escadas rolantes", " mostra onde a face inferior, a faixa lateral e a extremidade se encontram e quais desenhos comparar antes de definir a divisão dos painéis."],
    },
  },
  "backlit-fluted-metal-boutique-facade/forming-and-substructure": {
    href: "/blog/architectural-storefront-subframes-datums-glazing-tolerances",
    text: {
      en: ["Look at the bolted corner where the head meets the jamb. Before releasing the frame, mark the glass line and the finished metal edge on the same section. See ", "how to coordinate storefront datums and glazing interfaces", "."],
      fr: ["Observez l’angle boulonné entre la traverse haute et le montant. Avant de valider le cadre, repérez la ligne du vitrage et le bord fini du métal sur la même coupe. Découvrez ", "comment coordonner les repères de la devanture et les interfaces avec le vitrage", "."],
      es: ["Observe la esquina atornillada donde el dintel se une a la jamba. Antes de aprobar el marco, marque la línea del vidrio y el borde metálico acabado en la misma sección. Consulte ", "cómo coordinar las referencias de la fachada comercial y los encuentros con el vidrio", "."],
      ar: ["انظر إلى الزاوية المثبتة بالبراغي عند التقاء العتب بالقائم. قبل اعتماد الإطار، حدّد خط الزجاج وحافة المعدن النهائية في المقطع نفسه. اطّلع على ", "كيفية تنسيق مراجع واجهة المتجر ومواضع التقاء الزجاج", "."],
      pt: ["Observe o canto aparafusado onde a travessa superior encontra a ombreira. Antes de liberar a estrutura, marque a linha do vidro e a borda acabada do metal no mesmo corte. Veja ", "como compatibilizar as referências da fachada e os encontros com o vidro", "."],
    },
  },
  "backlit-fluted-metal-boutique-facade/workshop-trial-assembly": {
    href: "/blog/backlit-metal-storefront-facades-diffuser-depth-led-uniformity-access",
    text: {
      en: ["Compare the same fold in the white and warm light trials. Follow the bright edge from top to bottom, then check the shadow beside it. The photographs show the pattern. For a measured comparison, see ", "how to review diffuser depth and light uniformity on a lit facade mock-up", "."],
      fr: ["Comparez le même pli lors des essais en lumière blanche et chaude. Suivez l’arête lumineuse de haut en bas, puis examinez l’ombre voisine. Les photos montrent le motif. Pour une comparaison chiffrée, voyez ", "comment évaluer la profondeur du diffuseur et l’uniformité de l’éclairage sur un prototype de façade éclairée", "."],
      es: ["Compare el mismo pliegue en las pruebas con luz blanca y cálida. Siga el borde luminoso de arriba abajo y examine la sombra contigua. Las fotos muestran el patrón. Para comparar las mediciones, consulte ", "cómo evaluar la profundidad del difusor y la uniformidad de la luz en un prototipo de fachada iluminada", "."],
      ar: ["قارن الطيّة نفسها في اختباري الضوء الأبيض والدافئ. تتبّع الحافة المضيئة من أعلى إلى أسفل، ثم افحص الظل المجاور. تُظهر الصور النمط. وللمقارنة بالقياس، راجع ", "كيفية تقييم عمق ناشر الضوء وتجانس الإضاءة في نموذج واجهة مضاءة", "."],
      pt: ["Compare a mesma dobra nos ensaios com luz branca e quente. Acompanhe a borda luminosa de cima a baixo e confira a sombra ao lado. As fotos mostram o padrão. Para comparar medições, veja ", "como avaliar a profundidade do difusor e a uniformidade da luz num protótipo de fachada iluminada", "."],
    },
  },
};
