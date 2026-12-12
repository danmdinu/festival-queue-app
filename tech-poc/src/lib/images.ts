export function sceneUrl(file: string): string {
  const base = import.meta.env.BASE_URL;
  return `${base}scenes/${file}.jpg`;
}
