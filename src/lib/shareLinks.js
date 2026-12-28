export const getShareCardId = (type, itemId) => `${type}-${encodeURIComponent(String(itemId || ''))}`;

export const getShareUrl = (type, itemId, sectionId) => {
  const url = new URL('/', window.location.origin);
  url.searchParams.set(type, String(itemId || ''));
  url.hash = sectionId;
  return url.toString();
};

export const copyText = async value => {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(value);
    return;
  }

  const input = document.createElement('textarea');
  input.value = value;
  input.setAttribute('readonly', '');
  input.style.position = 'fixed';
  input.style.opacity = '0';
  document.body.appendChild(input);
  input.select();
  const copied = document.execCommand('copy');
  input.remove();
  if (!copied) throw new Error('Clipboard access is unavailable.');
};
