// Shared helpers: load sites.yaml, slugify page paths, build S3 keys/URLs.
import fs from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';

export function loadConfig(root = process.cwd()) {
  const file = path.join(root, 'config', 'sites.yaml');
  const doc = yaml.load(fs.readFileSync(file, 'utf8'));
  if (!doc || !Array.isArray(doc.sites)) {
    throw new Error('Invalid config/sites.yaml: expected top-level `sites:` list');
  }
  for (const s of doc.sites) {
    if (!s.name || !s.url || !s.slug) {
      throw new Error(`Invalid site entry (needs name, url, slug): ${JSON.stringify(s)}`);
    }
    if (!s.pages || s.pages.length === 0) s.pages = ['/'];
    if (!Array.isArray(s.tags)) s.tags = [];
    if (!Array.isArray(s.categories)) s.categories = [];
  }
  return doc.sites;
}

// Site-level info (issue #46): header/footer/metadata from config/site.yaml.
export function loadSiteConfig(root = process.cwd()) {
  const file = path.join(root, 'config', 'site.yaml');
  const doc = yaml.load(fs.readFileSync(file, 'utf8'));
  const s = doc && doc.site;
  if (!s || !s.name || !s.title || !s.description) {
    throw new Error('Invalid config/site.yaml: expected `site:` with name, title, description');
  }
  if (!s.intro || !s.intro.heading || !s.intro.text) {
    throw new Error('Invalid config/site.yaml: expected site.intro.heading and site.intro.text');
  }
  const f = s.footer || {};
  if (!f.copyright || !f.source || !f.source.label || !f.source.url) {
    throw new Error('Invalid config/site.yaml: expected site.footer.copyright and site.footer.source {label,url}');
  }
  return doc;
}

// "about/team" -> "about-team"
export function pageSlug(pagePath) {
  const clean = pagePath.replace(/^\/+|\/+$/g, '');
  return clean === '' ? 'index' : clean.replace(/\//g, '-');
}

// Deterministic preview-height variant (issue #43): stable per page slug so the
// masonry-inspired grid gets controlled variation without arbitrary random
// heights. Exactly three intentional buckets.
export function sizeVariant(slug) {
  const s = String(slug || '');
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return ['sm', 'md', 'lg'][h % 3];
}

export function screenshotKeys(site) {
  return site.pages.map((p) => ({
    page: p,
    pngKey: `screenshots/${site.slug}/${pageSlug(p)}.png`,
    gifKey: `screenshots/${site.slug}/${pageSlug(p)}.gif`,
  }));
}

export function publicUrl(site, pagePath) {
  const base = (process.env.S3_PUBLIC_URL || '').replace(/\/+$/, '');
  return `${base}/screenshots/${site.slug}/${pageSlug(pagePath)}.png`;
}
