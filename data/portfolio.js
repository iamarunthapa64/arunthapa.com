export const commercialWork = [];

export const projects = [];

export function getProjectBySlug(slug) {
  return projects.find((p) => p.slug === slug) || null;
}
