import type { Locale } from "./routing";
import type { HomeMessages } from "./home-translator";

// Load only the requested locale on the server. The client receives a plain dictionary.
const dictionaries = {
  fr: () => import("./home.fr.json"),
  es: () => import("./home.es.json"),
  ar: () => import("./home.ar.json"),
  pt: () => import("./home.pt.json"),
};

export async function getHomeMessages(locale: Locale): Promise<HomeMessages> {
  if (locale === "en") return {};
  return (await dictionaries[locale]()).default;
}
