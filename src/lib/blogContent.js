export const getBlogSlug = post => {
  if (post?.slug) return String(post.slug);
  const title = String(post?.title || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const slug = title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return slug || String(post?.id || 'story');
};
