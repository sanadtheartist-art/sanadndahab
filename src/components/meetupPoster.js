const INK = '#171717';
const PAPER = '#f3e5cf';
const ORANGE = '#ff6038';
const PINK = '#ed79a7';
const TEAL = '#54c8c0';
const YELLOW = '#ffd34e';

const loadImage = url => new Promise(resolve => {
  if (!url) return resolve(null);
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = url;
});

const drawWrapped = (context, value, x, y, width, lineHeight, maxLines = 2) => {
  const words = String(value || '').trim().split(/\s+/).filter(Boolean);
  let line = '';
  let count = 0;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > width) {
      context.fillText(line, x, y + count * lineHeight);
      count += 1;
      if (count >= maxLines) return count;
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line && count < maxLines) context.fillText(line, x, y + count * lineHeight);
  return count + (line ? 1 : 0);
};

const fitText = (context, value, x, y, maxWidth, size = 26) => {
  let fontSize = size;
  context.font = `800 ${fontSize}px Arial, sans-serif`;
  while (fontSize > 15 && context.measureText(String(value || '')).width > maxWidth) {
    fontSize -= 1;
    context.font = `800 ${fontSize}px Arial, sans-serif`;
  }
  context.fillText(value, x, y);
};

const drawInfo = (context, x, y, label, value, color, tilt) => {
  const width = 466;
  const height = 82;
  context.save();
  context.translate(x + width / 2, y + height / 2);
  context.rotate(tilt * Math.PI / 180);
  context.fillStyle = INK;
  context.fillRect(-width / 2 + 5, -height / 2 + 5, width, height);
  context.fillStyle = color;
  context.fillRect(-width / 2, -height / 2, width, height);
  context.strokeStyle = INK;
  context.lineWidth = 4;
  context.strokeRect(-width / 2, -height / 2, width, height);
  context.fillStyle = INK;
  context.font = '800 14px Arial, sans-serif';
  context.fillText(label.toUpperCase(), -width / 2 + 20, -height / 2 + 25);
  fitText(context, value || 'Details coming soon', -width / 2 + 20, -height / 2 + 60, width - 40, 24);
  context.restore();
};

const drawDateSticker = (context, meetup) => {
  const date = meetup.date
    ? new Date(`${meetup.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase()
    : 'DATE TBA';
  context.save();
  context.translate(891, 424);
  context.rotate(3 * Math.PI / 180);
  context.fillStyle = INK;
  context.fillRect(-118 + 5, -44 + 5, 236, 88);
  context.fillStyle = YELLOW;
  context.fillRect(-118, -44, 236, 88);
  context.strokeStyle = INK;
  context.lineWidth = 4;
  context.strokeRect(-118, -44, 236, 88);
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.font = '800 14px Arial, sans-serif';
  context.fillText('DATE / TIME', 0, -13);
  context.font = '900 24px Arial, sans-serif';
  context.fillText([date, meetup.time].filter(Boolean).join(' · '), 0, 20);
  context.restore();
};

export const downloadMeetupPoster = async meetup => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Poster canvas is unavailable.');

  context.fillStyle = PAPER;
  context.fillRect(0, 0, 1080, 1350);
  context.strokeStyle = INK;
  context.lineWidth = 8;
  context.strokeRect(22, 22, 1036, 1306);

  context.fillStyle = INK;
  context.font = '900 28px Arial, sans-serif';
  context.fillText('SANADNDAHAB', 62, 82);
  context.fillStyle = TEAL;
  context.fillRect(688, 48, 330, 48);
  context.strokeStyle = INK;
  context.lineWidth = 3;
  context.strokeRect(688, 48, 330, 48);
  context.fillStyle = INK;
  context.textAlign = 'center';
  context.font = '800 17px Arial, sans-serif';
  context.fillText('ART  /  PEOPLE  /  DAHAB', 853, 78);
  context.textAlign = 'left';
  context.fillStyle = ORANGE;
  context.fillRect(62, 112, 956, 8);

  context.fillStyle = INK;
  context.font = '900 76px Arial, sans-serif';
  const title = meetup.title || 'Art meetup in Dahab';
  drawWrapped(context, title.toUpperCase(), 62, 205, 956, 82, 2);
  let subtitleY = title.length > 22 ? 307 : 280;
  if (meetup.titleAr) {
    context.direction = 'rtl';
    context.textAlign = 'right';
    context.fillStyle = '#27766f';
    context.font = '800 31px Arial, sans-serif';
    drawWrapped(context, meetup.titleAr, 1018, subtitleY, 956, 38, 1);
    context.textAlign = 'left';
    context.direction = 'ltr';
    subtitleY += 40;
  }
  const description = meetup.description || meetup.descriptionAr;
  if (description) {
    context.fillStyle = '#51483e';
    context.font = '500 19px Arial, sans-serif';
    drawWrapped(context, description, 62, subtitleY + 24, 900, 24, 1);
  }

  const photo = await loadImage(meetup.imageUrl);
  const imageBox = { x: 62, y: 380, width: 956, height: 454 };
  context.fillStyle = PINK;
  context.fillRect(imageBox.x + 12, imageBox.y - 12, imageBox.width, imageBox.height);
  context.fillStyle = INK;
  context.fillRect(imageBox.x, imageBox.y, imageBox.width, imageBox.height);
  if (photo) {
    const scale = Math.max((imageBox.width - 12) / photo.width, (imageBox.height - 12) / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    context.save();
    context.beginPath();
    context.rect(imageBox.x + 6, imageBox.y + 6, imageBox.width - 12, imageBox.height - 12);
    context.clip();
    context.filter = 'saturate(1.12) contrast(1.04)';
    context.drawImage(photo, imageBox.x + 6 + ((imageBox.width - 12) - width) / 2, imageBox.y + 6 + ((imageBox.height - 12) - height) / 2, width, height);
    context.restore();
    const fade = context.createLinearGradient(0, 634, 0, 834);
    fade.addColorStop(0, 'rgba(23,23,23,0)');
    fade.addColorStop(1, 'rgba(23,23,23,.72)');
    context.fillStyle = fade;
    context.fillRect(imageBox.x + 6, 634, imageBox.width - 12, 200);
  } else {
    context.fillStyle = TEAL;
    context.fillRect(imageBox.x + 6, imageBox.y + 6, imageBox.width - 12, imageBox.height - 12);
    context.fillStyle = ORANGE;
    context.beginPath();
    context.arc(840, 545, 175, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = YELLOW;
    context.beginPath();
    context.arc(252, 726, 132, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PINK;
    context.fillRect(393, 460, 320, 182);
    context.fillStyle = INK;
    context.font = '900 74px Arial, sans-serif';
    context.fillText('MAKE ART', 444, 546);
    context.font = '900 42px Arial, sans-serif';
    context.fillText('IN DAHAB', 466, 600);
  }
  context.fillStyle = ORANGE;
  context.fillRect(82, 389, 176, 42);
  context.strokeStyle = INK;
  context.lineWidth = 3;
  context.strokeRect(82, 389, 176, 42);
  context.fillStyle = INK;
  context.font = '900 16px Arial, sans-serif';
  context.fillText('ART MEETUP', 98, 416);
  drawDateSticker(context, meetup);

  const shortDate = meetup.date
    ? new Date(`${meetup.date}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' })
    : 'Date to be announced';
  const price = meetup.price === '' || meetup.price == null
    ? 'Ask for details'
    : Number(meetup.price) === 0
      ? 'Free to join'
      : `${meetup.price} ${meetup.currency || 'EGP'}`;
  drawInfo(context, 62, 858, 'Date & time', [shortDate, meetup.time].filter(Boolean).join(' · '), ORANGE, -0.5);
  drawInfo(context, 552, 858, 'Meet us at', meetup.location || meetup.locationAr || 'Dahab, South Sinai', TEAL, 0.7);
  drawInfo(context, 62, 956, 'Price', price, YELLOW, 0.6);
  drawInfo(context, 552, 956, 'Spots', meetup.spots !== '' && meetup.spots != null ? `${meetup.spots} places` : 'Message to reserve', PINK, -0.5);

  context.fillStyle = ORANGE;
  context.fillRect(62, 1078, 956, 174);
  context.strokeStyle = INK;
  context.lineWidth = 5;
  context.strokeRect(62, 1078, 956, 174);
  context.fillStyle = INK;
  context.font = '900 33px Arial, sans-serif';
  context.fillText(meetup.bookingUrl ? 'BOOK YOUR SPOT' : 'COME MAKE SOMETHING', 88, 1130);
  context.fillStyle = PAPER;
  context.font = '700 19px Arial, sans-serif';
  const bookingText = meetup.bookingUrl
    ? meetup.bookingUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : 'Follow SANADNDAHAB for the next meetup';
  drawWrapped(context, bookingText, 88, 1172, 900, 25, 2);
  context.fillStyle = TEAL;
  context.fillRect(88, 1210, 235, 24);
  context.fillStyle = INK;
  context.font = '900 12px Arial, sans-serif';
  context.fillText('PAINT  ·  MEET  ·  DAHAB', 99, 1227);
  context.textAlign = 'right';
  context.fillStyle = INK;
  context.font = '800 15px Arial, sans-serif';
  context.fillText('SOUTH SINAI, EGYPT', 1018, 1290);
  context.textAlign = 'left';

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the poster image.');
  const safeTitle = title.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const link = document.createElement('a');
  link.download = `${safeTitle || 'dahab-meetup'}-social.png`;
  link.href = URL.createObjectURL(blob);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
