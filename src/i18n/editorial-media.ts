import type { TranslatedLocale } from "./routing";

export const editorialMedia = {
  fr: {
    gallery: (title: string) => `Images de la section « ${title} »`,
    preview: {
      title: "Aperçu de l’image",
      close: "Fermer l’aperçu de l’image",
      failed: "Impossible de charger l’image. Fermez l’aperçu et réessayez.",
      enlarge: "Agrandir",
      enlargeLabel: "Agrandir l’image ·",
    },
    video: {
      unsupported: "Votre navigateur ne prend pas en charge les vidéos intégrées.",
      open: "Ouvrir la vidéo",
      failed: "Impossible de lire la vidéo. Essayez de l’ouvrir directement.",
      openInTab: "Ouvrir la vidéo dans un nouvel onglet",
    },
  },
  es: {
    gallery: (title: string) => `Imágenes de la sección «${title}»`,
    preview: {
      title: "Vista previa de la imagen",
      close: "Cerrar la vista previa de la imagen",
      failed: "No se pudo cargar la imagen. Cierre la vista previa e inténtelo de nuevo.",
      enlarge: "Ampliar",
      enlargeLabel: "Ampliar imagen ·",
    },
    video: {
      unsupported: "Su navegador no admite vídeos integrados.",
      open: "Abrir el vídeo",
      failed: "No se pudo reproducir el vídeo. Pruebe a abrirlo directamente.",
      openInTab: "Abrir el vídeo en una pestaña nueva",
    },
  },
  ar: {
    gallery: (title: string) => `صور قسم «${title}»`,
    preview: {
      title: "معاينة الصورة",
      close: "إغلاق معاينة الصورة",
      failed: "تعذّر تحميل الصورة. أغلق المعاينة وحاول مجددًا.",
      enlarge: "تكبير",
      enlargeLabel: "تكبير الصورة ·",
    },
    video: {
      unsupported: "متصفحك لا يدعم الفيديو المضمّن.",
      open: "فتح الفيديو",
      failed: "تعذّر تشغيل الفيديو. جرّب فتحه مباشرةً.",
      openInTab: "فتح الفيديو في علامة تبويب جديدة",
    },
  },
  pt: {
    gallery: (title: string) => `Imagens da seção “${title}”`,
    preview: {
      title: "Pré-visualização da imagem",
      close: "Fechar pré-visualização da imagem",
      failed: "Não foi possível carregar a imagem. Feche a pré-visualização e tente novamente.",
      enlarge: "Ampliar",
      enlargeLabel: "Ampliar imagem ·",
    },
    video: {
      unsupported: "Seu navegador não oferece suporte a vídeos incorporados.",
      open: "Abrir o vídeo",
      failed: "Não foi possível reproduzir o vídeo. Tente abri-lo diretamente.",
      openInTab: "Abrir vídeo em uma nova aba",
    },
  },
} satisfies Record<TranslatedLocale, {
  gallery: (title: string) => string;
  preview: { title: string; close: string; failed: string; enlarge: string; enlargeLabel: string };
  video: { unsupported: string; open: string; failed: string; openInTab: string };
}>;

type MediaLabels = (typeof editorialMedia)[TranslatedLocale];
export type PreviewLabels = MediaLabels["preview"];
export type VideoLabels = MediaLabels["video"];
