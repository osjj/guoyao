import { inquiryMessage, type InquiryContext } from "@/lib/inquiries";
import { translatedLocales, type Locale } from "./routing";

type Translation = [fr: string, es: string, ar: string, pt: string];
const messages = {
  "Choose a WhatsApp number": ["Choisir un numéro WhatsApp", "Elegir un número de WhatsApp", "اختر رقم واتساب", "Escolher um número de WhatsApp"],
  "Chat on WhatsApp": ["Discuter sur WhatsApp", "Hablar por WhatsApp", "تحدث عبر واتساب", "Conversar pelo WhatsApp"],
  "Direct contact": ["Contact direct", "Contacto directo", "تواصل مباشر", "Contato direto"],
  "Email": ["E-mail", "Correo", "البريد الإلكتروني", "E-mail"],
  "Close inquiry": ["Fermer le formulaire", "Cerrar la consulta", "إغلاق الاستفسار", "Fechar a consulta"],
  "A CONVERSATION BEGINS": ["PREMIER CONTACT", "INICIAMOS EL DIÁLOGO", "بداية الحوار", "INÍCIO DA CONVERSA"],
  "Your project enquiry": ["Votre demande", "Hemos recibido", "تلقّينا استفسارك", "Recebemos sua consulta"],
  "has been received.": ["a bien été reçue.", "su consulta.", "حول المشروع.", "sobre o projeto."],
  "Thank you for sharing the details. Your message and contact information have been saved for our team to review.": [
    "Merci pour ces précisions. Votre message et vos coordonnées ont été enregistrés pour notre équipe.",
    "Gracias por compartir los detalles. Hemos guardado su mensaje y sus datos de contacto para que nuestro equipo los revise.",
    "شكرًا لمشاركة التفاصيل. حفظنا رسالتك ومعلومات التواصل ليراجعها فريقنا.",
    "Agradecemos pelos detalhes. Salvamos sua mensagem e seus dados de contato para análise da nossa equipe.",
  ],
  "Continue exploring": ["Poursuivre la visite", "Seguir explorando", "متابعة التصفح", "Continuar explorando"],
  "LET’S TALK MATERIALS": ["PARLONS MATÉRIAUX", "HABLEMOS DE MATERIALES", "لنتحدث عن المواد", "VAMOS FALAR DE MATERIAIS"],
  "Start with": ["Tout part", "Todo empieza", "كل شيء يبدأ", "Tudo começa"],
  "an idea.": ["d’une idée.", "con una idea.", "بفكرة.", "com uma ideia."],
  "Tell us about the space, the material, and the detail you have in mind.": [
    "Décrivez l’espace, le matériau et les détails que vous envisagez.",
    "Cuéntenos cómo imagina el espacio, el material y los detalles.",
    "أخبرنا عن المساحة والمواد والتفاصيل التي تتصورها.",
    "Conte como imagina o espaço, o material e os detalhes.",
  ],
  "Prefer a direct conversation?": ["Vous préférez un contact direct ?", "¿Prefiere hablar directamente?", "هل تفضّل التواصل مباشرةً؟", "Prefere falar diretamente?"],
  "Project context is a good place to begin. Drawings, dimensions and finish references can follow in the conversation.": [
    "Commencez par présenter le projet. Vous pourrez ensuite nous envoyer les plans, les dimensions et les références de finition.",
    "Empiece por describir su proyecto. Podrá enviar planos, medidas y referencias de acabado más adelante.",
    "ابدأ بوصف المشروع. يمكنك إرسال الرسومات والأبعاد ومراجع التشطيب لاحقًا.",
    "Comece descrevendo o projeto. Você pode enviar desenhos, dimensões e referências de acabamento depois.",
  ],
  "Name": ["Nom", "Nombre", "الاسم", "Nome"],
  "Your name": ["Votre nom", "Su nombre", "اسمك", "Seu nome"],
  "Company": ["Entreprise", "Empresa", "الشركة", "Empresa"],
  "(optional)": ["(facultatif)", "(opcional)", "(اختياري)", "(opcional)"],
  "Company or studio": ["Entreprise ou agence", "Empresa o estudio", "الشركة أو الاستوديو", "Empresa ou estúdio"],
  "Mobile / WhatsApp": ["Mobile / WhatsApp", "Móvil / WhatsApp", "الجوال / واتساب", "Celular / WhatsApp"],
  "Country calling code": ["Indicatif du pays", "Prefijo internacional", "مفتاح الدولة", "Código do país"],
  "Code": ["Code", "Código", "الرمز", "Código"],
  "Mobile number": ["Numéro de mobile", "Número de móvil", "رقم الجوال", "Número de celular"],
  "Select or enter your country code, e.g. +86.": ["Choisissez ou saisissez votre indicatif, par ex. +86.", "Elija o escriba el prefijo de su país, p. ej. +86.", "اختر مفتاح دولتك أو أدخله، مثل ‎+86.", "Selecione ou digite o código do país, por exemplo +86."],
  "Project details": ["Détails du projet", "Detalles del proyecto", "تفاصيل المشروع", "Detalhes do projeto"],
  "Share your project context, materials, approximate dimensions, and the finish you have in mind.": [
    "Décrivez le projet, les matériaux, les dimensions approximatives et la finition souhaitée.",
    "Describa su proyecto, los materiales, las dimensiones aproximadas y el acabado deseado.",
    "صف مشروعك والمواد والأبعاد التقريبية والتشطيب المطلوب.",
    "Descreva seu projeto, os materiais, as dimensões aproximadas e o acabamento desejado.",
  ],
  "Sending your enquiry…": ["Envoi en cours…", "Enviando su consulta…", "جارٍ الإرسال…", "Enviando sua consulta…"],
  "Send project enquiry": ["Envoyer ma demande", "Enviar consulta", "إرسال الاستفسار", "Enviar consulta"],
  "We use your contact details to respond to this inquiry.": ["Vos coordonnées nous permettent de répondre à cette demande.", "Usamos sus datos de contacto para responder a esta consulta.", "نستخدم بيانات الاتصال للرد على هذا الاستفسار.", "Usamos seus dados de contato para responder a esta consulta."],
} satisfies Record<string, Translation>;

export function inquiryText(locale: Locale, source: keyof typeof messages) {
  return locale === "en" ? source : messages[source][translatedLocales.indexOf(locale)];
}

const errors: Record<string, Translation> = {
  "Enter a valid email address.": ["Saisissez une adresse e-mail valide.", "Introduzca un correo válido.", "أدخل بريدًا إلكترونيًا صحيحًا.", "Insira um e-mail válido."],
  "Enter your name.": ["Indiquez votre nom.", "Introduzca su nombre.", "أدخل اسمك.", "Digite seu nome."],
  "Enter a valid country code, e.g. +86.": ["Saisissez un indicatif valide, par ex. +86.", "Introduzca un prefijo válido, p. ej. +86.", "أدخل مفتاح دولة صحيحًا، مثل ‎+86.", "Insira um código de país válido, como +86."],
  "Choose a country code for your mobile number.": ["Sélectionnez votre indicatif téléphonique.", "Seleccione el prefijo de su móvil.", "اختر مفتاح الدولة لرقم جوالك.", "Escolha o código do país do seu celular."],
  "Enter a valid mobile number.": ["Saisissez un numéro de mobile valide.", "Introduzca un número de móvil válido.", "أدخل رقم جوال صحيحًا.", "Insira um número de celular válido."],
  "Tell us which products and quantity you need.": ["Précisez les détails de votre projet.", "Describa su proyecto.", "أدخل تفاصيل مشروعك.", "Descreva seu projeto."],
  "Too many requests. Please try again in an hour or contact us directly.": ["Trop de demandes. Réessayez dans une heure ou contactez-nous directement.", "Demasiadas solicitudes. Vuelva a intentarlo en una hora o contáctenos directamente.", "طلبات كثيرة. حاول بعد ساعة أو تواصل معنا مباشرةً.", "Muitas solicitações. Tente novamente em uma hora ou fale conosco diretamente."],
  "This request has already been submitted. Close and reopen the form to send a new inquiry.": ["Demande déjà envoyée. Fermez puis rouvrez le formulaire pour en envoyer une autre.", "Consulta ya enviada. Cierre y vuelva a abrir el formulario para enviar otra.", "أُرسل هذا الطلب مسبقًا. أغلق النموذج وافتحه لإرسال طلب جديد.", "Consulta já enviada. Feche e reabra o formulário para enviar outra."],
  "The request timed out. Please retry; your inquiry will not be saved twice.": ["Délai dépassé. Réessayez, votre demande ne sera pas enregistrée deux fois.", "Tiempo de espera agotado. Vuelva a intentarlo. Su consulta no se duplicará.", "انتهت مهلة الطلب. حاول مجددًا ولن يُحفظ طلبك مرتين.", "Tempo esgotado. Tente novamente. Sua consulta não será duplicada."],
};
const fallback: Translation = [
  "Envoi impossible. Réessayez ou contactez-nous par e-mail ou WhatsApp.",
  "No se pudo enviar la consulta. Inténtelo de nuevo o contáctenos por correo o WhatsApp.",
  "تعذّر إرسال الاستفسار. حاول مجددًا أو تواصل معنا عبر البريد الإلكتروني أو واتساب.",
  "Não foi possível enviar a consulta. Tente de novo ou fale conosco por e-mail ou WhatsApp.",
];

export function inquiryError(locale: Locale, message: string) {
  if (locale === "en") return message;
  return (Object.hasOwn(errors, message) ? errors[message] : fallback)[translatedLocales.indexOf(locale)];
}

export function localizedInquiryMessage(locale: Locale, product?: InquiryContext) {
  if (locale === "en" || !product) return inquiryMessage(product);
  if (product.brief === "dfm-review") {
    return {
      fr: [
        `Demande de revue DFM et plans gratuite — ${product.name}`,
        "Périmètre (habillage escalator / façade rétroéclairée / colonnes / escalier / vitrines) :",
        "Alliage et finition visée (inox 304 / 316L / laiton / PVD) :",
        "Avancement des plans (esquisse / appel d’offres / plans d’exécution) :",
        "Lieu du projet et délai souhaité :",
      ].join("\n"),
      es: [
        `Solicitud de revisión DFM y planos gratuita — ${product.name}`,
        "Alcance (revestimiento de escalera mecánica / fachada retroiluminada / columnas / vitrinas):",
        "Aleación y acabado (acero inox 304 / 316L / latón / PVD):",
        "Estado de los planos (concepto / licitación / planos de taller):",
        "Ubicación del proyecto y plazo objetivo:",
      ].join("\n"),
      ar: [
        `طلب مراجعة مجانية للرسومات وقابلية التصنيع (DFM) — ${product.name}`,
        "نطاق المشروع (كسوة سلالم متحركة / واجهة مضاءة / أعمدة / خزائن عرض):",
        "المعدن والتشطيب المطلوب (ستانلس 304 / 316L / نحاس / PVD):",
        "مرحلة الرسومات (تصميم مبدئي / مناقصة / رسومات تنفيذية):",
        "موقع المشروع وموعد التسليم المستهدف:",
      ].join("\n"),
      pt: [
        `Solicitação de revisão DFM e desenhos gratuita — ${product.name}`,
        "Escopo (escada rolante / fachada retroiluminada / colunas / vitrines):",
        "Liga e acabamento (inox 304 / 316L / latão / PVD):",
        "Estágio dos desenhos (conceito / orçamento / projeto executivo):",
        "Local do projeto e prazo previsto:",
      ].join("\n"),
    }[locale];
  }
  if (product.brief === "finish-samples") {
    return {
      fr: [
        `Demande de coffret d’échantillons de finitions métalliques — ${product.name}`,
        product.finishes?.length ? `Finitions souhaitées : ${product.finishes.join(", ")}`
          : "Finitions souhaitées (brossé / miroir / laiton martelé / cannelé / PVD champagne) :",
        "Application (façade / escalator / colonnes / encadrement d’ascenseur / vitrines) :",
        "Lieu du projet et calendrier estimé :",
        "Entreprise et adresse d’expédition :",
      ].join("\n"),
      es: [
        `Solicitud de caja de muestras de acabados metálicos — ${product.name}`,
        product.finishes?.length ? `Acabados solicitados: ${product.finishes.join(", ")}`
          : "Acabados solicitados (cepillado / espejo / latón martillado / acanalado / PVD champán):",
        "Aplicación (fachada / escalera mecánica / columnas / portal de ascensor / vitrinas):",
        "Ubicación del proyecto y calendario estimado:",
        "Empresa y dirección de envío:",
      ].join("\n"),
      ar: [
        `طلب صندوق عينات التشطيبات المعدنية المعمارية — ${product.name}`,
        product.finishes?.length ? `التشطيبات المطلوبة: ${product.finishes.join("، ")}`
          : "التشطيبات المطلوبة (مصقول بالفرشاة / مرآة / نحاس مطروق / مخدد / PVD شامبانيا):",
        "الاستخدام (واجهة / سلم متحرك / أعمدة / إطار مصعد / خزائن عرض):",
        "موقع المشروع والجدول الزمني المتوقع:",
        "اسم الشركة وعنوان الشحن:",
      ].join("\n"),
      pt: [
        `Solicitação de caixa de amostras de acabamentos metálicos — ${product.name}`,
        product.finishes?.length ? `Acabamentos desejados: ${product.finishes.join(", ")}`
          : "Acabamentos desejados (escovado / espelhado / latão martelado / canelado / PVD champanhe):",
        "Aplicação (fachada / escada rolante / colunas / pórtico de elevador / vitrines):",
        "Local do projeto e cronograma estimado:",
        "Empresa e endereço de envio:",
      ].join("\n"),
    }[locale];
  }
  if (product.brief) return inquiryMessage(product);
  const name = product.sku ? `${product.name} (${product.sku})` : product.name;
  return {
    fr: `Je souhaite des informations sur « ${name} ». Quantité : `,
    es: `Me interesa «${name}». Cantidad: `,
    ar: `أود الاستفسار عن «${name}». الكمية: `,
    pt: `Tenho interesse em “${name}”. Quantidade: `,
  }[locale];
}
