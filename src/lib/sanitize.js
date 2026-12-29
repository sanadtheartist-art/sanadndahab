import DOMPurify from 'dompurify';

export const sanitizeHtml = (html = '') => DOMPurify.sanitize(html, {
  USE_PROFILES: { html: true },
});

export const sanitizeEmbedHtml = (html = '') => DOMPurify.sanitize(html, {
  ADD_TAGS: ['iframe'],
  ADD_ATTR: ['allow', 'allowfullscreen', 'frameborder', 'loading', 'referrerpolicy', 'src', 'title'],
  ALLOWED_URI_REGEXP: /^(?:(?:https?:)?\/\/(?:www\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be|player\.vimeo\.com|vimeo\.com)\/)/i,
});
