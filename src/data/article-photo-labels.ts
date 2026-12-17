// Coordinates are relative to the uncropped frame. A replacement photo gets no labels by default.
type PhotoLabel = { text: string; x: number; y: number; alignLeft?: boolean };
type AnnotatedPhoto = { width: number; height: number; labels: PhotoLabel[] };

export const articlePhotoLabels = new Map<string, AnnotatedPhoto>([
  ["/images/capabilities/curved-architectural-cladding/atrium-escalator-cladding.webp", {
    width: 853,
    height: 1280,
    labels: [
      { text: "Soffit", x: 28, y: 20 },
      { text: "Side fascia", x: 66, y: 39, alignLeft: true },
      { text: "Joint line", x: 56, y: 65.9 },
      { text: "End pod", x: 15, y: 71.5 },
    ],
  }],
]);
