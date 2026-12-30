interface SeoOptions {
  title: string;
  description: string;
  image?: string;
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  let el = document.querySelector(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

export function updateSeo({ title, description, image }: SeoOptions): void {
  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:type', 'website');
  if (image && (image.startsWith('https://') || image.startsWith('http://'))) {
    upsertMeta('property', 'og:image', image);
  }
}
