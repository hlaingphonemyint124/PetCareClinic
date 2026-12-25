// All photos of a post, including the single cover saved by older versions
export const photosOf = p => p.cover_images?.length ? p.cover_images
  : p.cover_url && p.cover_layout !== 'none' ? [{ url: p.cover_url, layout: p.cover_layout || 'full' }] : []
