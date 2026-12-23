export type HomeMessages = Readonly<Record<string, string>>;

export function homeTranslator(messages: HomeMessages = {}) {
  return (source: string) => Object.hasOwn(messages, source) ? messages[source] : source;
}
