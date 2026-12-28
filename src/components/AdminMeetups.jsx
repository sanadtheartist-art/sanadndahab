import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';

const createEmptyMeetup = () => ({
  id: `meetup-${Date.now()}`,
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  date: '',
  time: '',
  location: '',
  locationAr: '',
  price: '0',
  currency: 'EGP',
  spots: '',
  bookingUrl: '',
  imageUrl: '',
  visible: true,
});

const isUpcomingEvent = item => {
  if (!item.date) return true;
  const end = new Date(`${item.date}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end >= new Date();
};

const formatDateLabel = dateStr => {
  if (!dateStr) return 'Date TBA';
  const parsed = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
};

const loadPosterPhoto = url => new Promise(resolve => {
  if (!url) return resolve(null);
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.onload = () => resolve(image);
  image.onerror = () => resolve(null);
  image.src = url;
});

const wrapPosterText = (context, text, x, y, maxWidth, lineHeight, maxLines = 2) => {
  const words = String(text || '').split(/\s+/).filter(Boolean);
  let line = '';
  let lineIndex = 0;
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (line && context.measureText(candidate).width > maxWidth) {
      context.fillText(line, x, y + lineIndex * lineHeight);
      lineIndex += 1;
      if (lineIndex >= maxLines) return lineIndex;
      line = word;
    } else {
      line = candidate;
    }
  }
  if (line && lineIndex < maxLines) context.fillText(line, x, y + lineIndex * lineHeight);
  return lineIndex + (line ? 1 : 0);
};

const fitPosterText = (context, text, x, y, maxWidth, startSize = 24, minSize = 15) => {
  let size = startSize;
  context.font = `700 ${size}px Arial, sans-serif`;
  while (size > minSize && context.measureText(String(text || '')).width > maxWidth) {
    size -= 1;
    context.font = `700 ${size}px Arial, sans-serif`;
  }
  context.fillText(text, x, y);
};

const drawPosterCard = (context, x, y, width, label, value, color, tilt = 0) => {
  context.save();
  context.translate(x + width / 2, y + 43);
  context.rotate(tilt * Math.PI / 180);
  x = -width / 2;
  y = -43;
  context.fillStyle = '#f5efdf';
  context.fillRect(x, y, width, 86);
  context.fillStyle = color;
  context.fillRect(x, y, 8, 86);
  context.fillStyle = '#45454d';
  context.font = '700 15px Arial, sans-serif';
  context.fillText(label.toUpperCase(), x + 22, y + 27);
  context.fillStyle = '#171718';
  fitPosterText(context, value || 'Details coming soon', x + 22, y + 61, width - 42);
  context.restore();
};

const downloadMeetupPoster = async meetup => {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Poster canvas is unavailable.');

  context.fillStyle = '#171718';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = '#ffd400';
  context.fillRect(0, 0, canvas.width, 18);
  context.fillStyle = '#f6f5f2';
  context.font = '700 30px Arial, sans-serif';
  context.fillText('SANAD  /  DAHAB', 62, 78);
  context.textAlign = 'right';
  context.fillStyle = '#3278ff';
  context.font = '700 21px Arial, sans-serif';
  context.fillText('ART · PEOPLE · SINAI', 1018, 77);
  context.textAlign = 'left';
  context.fillStyle = '#ff5a1f';
  context.fillRect(62, 104, 956, 4);

  const photo = await loadPosterPhoto(meetup.imageUrl);
  const photoBox = { x: 62, y: 132, width: 956, height: 472 };
  if (photo) {
    const scale = Math.max(photoBox.width / photo.width, photoBox.height / photo.height);
    const width = photo.width * scale;
    const height = photo.height * scale;
    context.save();
    context.filter = 'saturate(1.16) contrast(1.04)';
    context.beginPath();
    context.rect(photoBox.x, photoBox.y, photoBox.width, photoBox.height);
    context.clip();
    context.drawImage(photo, photoBox.x + (photoBox.width - width) / 2, photoBox.y + (photoBox.height - height) / 2, width, height);
    context.restore();
    const shade = context.createLinearGradient(0, 450, 0, 604);
    shade.addColorStop(0, 'rgba(16,16,18,0)');
    shade.addColorStop(1, 'rgba(16,16,18,.78)');
    context.fillStyle = shade;
    context.fillRect(photoBox.x, photoBox.y + 318, photoBox.width, 154);
  } else {
    context.fillStyle = '#3278ff';
    context.fillRect(photoBox.x, photoBox.y, photoBox.width, photoBox.height);
    // Original dancing figures give the no-photo poster a lively event feel.
    const drawDancer = (x, y, scale, color, armLift) => {
      context.save();
      context.translate(x, y);
      context.scale(scale, scale);
      context.strokeStyle = color;
      context.fillStyle = color;
      context.lineWidth = 18;
      context.lineCap = 'round';
      context.beginPath();
      context.arc(0, -88, 28, 0, Math.PI * 2);
      context.fill();
      context.beginPath();
      context.moveTo(0, -52);
      context.lineTo(0, 42);
      context.moveTo(0, -28);
      context.lineTo(-48, -58 - armLift);
      context.moveTo(0, -28);
      context.lineTo(48, -66 + armLift);
      context.moveTo(0, 42);
      context.lineTo(-42, 106);
      context.moveTo(0, 42);
      context.lineTo(54, 94);
      context.stroke();
      context.restore();
    };
    context.fillStyle = '#ffd400';
    context.beginPath();
    context.arc(830, 285, 210, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ff5a1f';
    context.beginPath();
    context.arc(280, 515, 180, 0, Math.PI * 2);
    context.fill();
    drawDancer(166, 392, 0.8, '#ff5a1f', 18);
    drawDancer(884, 382, 0.92, '#f5efdf', 12);
    drawDancer(758, 526, 0.54, '#ffd400', 14);
    context.fillStyle = '#171718';
    context.font = '700 116px Arial, sans-serif';
    context.fillText('DAHAB', 324, 400);
    context.font = '700 46px Arial, sans-serif';
    context.fillText('MAKE SOMETHING TOGETHER', 324, 463);
  }
  const posterDate = meetup.date
    ? new Date(`${meetup.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }).toUpperCase()
    : 'DATE TBA';
  context.save();
  context.translate(900, 184);
  context.rotate(3 * Math.PI / 180);
  context.fillStyle = '#ff5a1f';
  context.fillRect(-118, -36, 236, 72);
  context.fillStyle = '#f5efdf';
  context.font = '700 14px Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText('SAVE THE DATE', 0, -10);
  context.fillStyle = '#171718';
  context.font = '700 22px Arial, sans-serif';
  context.fillText(posterDate, 0, 18);
  context.restore();
  context.textAlign = 'left';
  context.save();
  context.translate(151, 609);
  context.rotate(-3 * Math.PI / 180);
  context.fillStyle = '#ffd400';
  context.fillRect(-89, -21, 178, 42);
  context.fillStyle = '#171718';
  context.font = '700 17px Arial, sans-serif';
  context.textAlign = 'center';
  context.fillText('COME MAKE ART', 0, 6);
  context.restore();
  context.textAlign = 'left';

  context.fillStyle = '#3278ff';
  context.font = '700 18px Arial, sans-serif';
  context.save();
  context.translate(62, 681);
  context.rotate(-1.5 * Math.PI / 180);
  context.fillText('DAHAB · SOUTH SINAI', 0, 0);
  context.restore();
  context.fillStyle = '#f5efdf';
  context.font = '700 57px Arial, sans-serif';
  context.save();
  context.translate(62, 750);
  context.rotate(0.6 * Math.PI / 180);
  const titleLines = wrapPosterText(context, meetup.title || 'Art meetup in Dahab', 0, 0, 956, 64, 2);
  context.restore();

  let detailTop = 750 + titleLines * 64 + 10;
  if (meetup.titleAr) {
    context.direction = 'rtl';
    context.textAlign = 'right';
    context.fillStyle = '#ffd400';
    context.font = '700 36px Arial, sans-serif';
    wrapPosterText(context, meetup.titleAr, 1018, detailTop, 956, 44, 1);
    context.textAlign = 'left';
    context.direction = 'ltr';
    detailTop += 44;
  }
  const description = meetup.description || meetup.descriptionAr;
  if (description) {
    context.fillStyle = 'rgba(246,245,242,.76)';
    context.font = '500 20px Arial, sans-serif';
    wrapPosterText(context, description, 62, detailTop, 956, 26, 1);
  }

  const infoY = Math.min(Math.max(detailTop + (description ? 38 : 22), 900), 955);
  const price = meetup.price === '' || meetup.price == null
    ? 'Ask for pricing'
    : Number(meetup.price) === 0
      ? 'Free to join'
      : `${meetup.price} ${meetup.currency || 'EGP'}`;
  const dateLabel = meetup.date
    ? new Date(`${meetup.date}T12:00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
    : 'Date TBA';
  drawPosterCard(context, 62, infoY, 466, 'Date & time', [dateLabel, meetup.time].filter(Boolean).join(' · '), '#ff5a1f', -0.8);
  drawPosterCard(context, 552, infoY, 466, 'Location', meetup.location || meetup.locationAr || 'Dahab, South Sinai', '#3278ff', 0.8);
  drawPosterCard(context, 62, infoY + 98, 466, 'Price', price, '#ffd400', 0.6);
  drawPosterCard(context, 552, infoY + 98, 466, 'Spots', meetup.spots !== '' && meetup.spots != null ? `${meetup.spots} spots` : 'Message to reserve', '#ff5a1f', -0.6);

  context.fillStyle = '#ffd400';
  context.fillRect(62, 1149, 956, 4);
  context.fillStyle = '#f5efdf';
  context.font = '700 24px Arial, sans-serif';
  context.fillText(meetup.bookingUrl ? 'BOOK YOUR SPOT' : 'COME PAINT WITH US', 62, 1200);
  context.fillStyle = '#3278ff';
  context.font = '500 17px Arial, sans-serif';
  const bookingLabel = meetup.bookingUrl
    ? meetup.bookingUrl.replace(/^https?:\/\//, '').replace(/\/$/, '')
    : 'Follow SANADNDAHAB for details';
  wrapPosterText(context, bookingLabel, 62, 1231, 956, 22, 2);
  context.fillStyle = '#ff5a1f';
  context.fillRect(62, 1281, 956, 3);
  context.fillStyle = 'rgba(246,245,242,.7)';
  context.font = '500 17px Arial, sans-serif';
  context.fillText('PAINT  ·  MEET  ·  MAKE SOMETHING', 62, 1316);
  context.textAlign = 'right';
  context.fillText('DAHAB, SINAI', 1018, 1316);
  context.textAlign = 'left';

  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Could not create the poster image.');
  const link = document.createElement('a');
  const safeTitle = (meetup.title || 'dahab-meetup').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  link.download = `${safeTitle || 'dahab-meetup'}-social.png`;
  link.href = URL.createObjectURL(blob);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};

const AdminMeetups = ({ openNewSignal = 0 }) => {
  const [meetups, setMeetups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('upcoming'); // 'upcoming' | 'past' | 'hidden' | 'all'
  const [editor, setEditor] = useState(null); // { index: number | null, data: object }
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [posterBusyId, setPosterBusyId] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (text, type = 'ok') => {
    setToast({ text, type });
    window.clearTimeout(showToast._timer);
    showToast._timer = window.setTimeout(() => setToast(null), 3200);
  };

  useEffect(() => {
    const unsub = onSnapshot(
      doc(db, 'settings', 'global'),
      snapshot => {
        const saved = snapshot.exists() ? snapshot.data() : {};
        setMeetups(Array.isArray(saved.meetups) ? saved.meetups : (siteSettings.meetups || []));
        setLoading(false);
      },
      err => {
        console.error('Failed to load meetups:', err);
        showToast(`Could not load meetups: ${err.message}`, 'err');
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (openNewSignal > 0) {
      setEditor({ index: null, data: createEmptyMeetup() });
    }
  }, [openNewSignal]);

  const persistMeetups = async (nextList, message) => {
    await setDoc(doc(db, 'settings', 'global'), { meetups: nextList }, { merge: true });
    setMeetups(nextList);
    if (message) showToast(message);
  };

  const handleToggleVisible = async index => {
    const item = meetups[index];
    if (!item) return;
    setBusyId(item.id || index);
    try {
      const next = meetups.map((entry, idx) =>
        idx === index ? { ...entry, visible: entry.visible === false } : entry
      );
      await persistMeetups(next, item.visible === false ? 'Meetup is now visible.' : 'Meetup hidden.');
    } catch (err) {
      console.error(err);
      showToast(`Update failed: ${err.message}`, 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleDuplicate = item => {
    setEditor({
      index: null,
      data: {
        ...createEmptyMeetup(),
        ...item,
        id: `meetup-${Date.now()}`,
        title: `${item.title || 'Meetup'} (Copy)`,
        date: '',
      },
    });
  };

  const handleDelete = async index => {
    const item = meetups[index];
    if (!item) return;
    if (!window.confirm(`Delete meetup "${item.title || 'Untitled'}"? This cannot be undone.`)) return;
    setBusyId(item.id || index);
    try {
      const next = meetups.filter((_, idx) => idx !== index);
      await persistMeetups(next, 'Meetup deleted.');
    } catch (err) {
      console.error(err);
      showToast(`Delete failed: ${err.message}`, 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleUpload = async file => {
    if (!file || !editor) return;
    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);
      setEditor(prev => prev ? { ...prev, data: { ...prev.data, imageUrl: url } } : prev);
      showToast('Photo uploaded! Click Save Meetup to publish.');
    } catch (err) {
      console.error(err);
      showToast(`Upload failed: ${err.message}`, 'err');
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadPoster = async item => {
    const id = item.id || item.title;
    setPosterBusyId(id);
    try {
      await downloadMeetupPoster(item);
      showToast('Social poster downloaded.');
    } catch (error) {
      console.error('Could not create meetup poster:', error);
      showToast(`Poster export failed: ${error.message}`, 'err');
    } finally {
      setPosterBusyId(null);
    }
  };

  const handleSaveEditor = async event => {
    event.preventDefault();
    if (!editor) return;
    setSaving(true);
    try {
      const cleaned = {
        ...editor.data,
        id: editor.data.id || `meetup-${Date.now()}`,
        title: (editor.data.title || '').trim(),
        titleAr: (editor.data.titleAr || '').trim(),
        description: (editor.data.description || '').trim(),
        descriptionAr: (editor.data.descriptionAr || '').trim(),
        location: (editor.data.location || '').trim(),
        locationAr: (editor.data.locationAr || '').trim(),
        time: (editor.data.time || '').trim(),
        bookingUrl: (editor.data.bookingUrl || '').trim(),
        imageUrl: (editor.data.imageUrl || '').trim(),
        price: editor.data.price === '' ? 0 : Number(editor.data.price),
        spots: editor.data.spots === '' ? '' : Number(editor.data.spots),
        visible: editor.data.visible !== false,
      };
      const next = editor.index === null
        ? [cleaned, ...meetups]
        : meetups.map((entry, idx) => (idx === editor.index ? cleaned : entry));
      await persistMeetups(next, editor.index === null ? 'Meetup added!' : 'Meetup updated!');
      setEditor(null);
    } catch (err) {
      console.error(err);
      showToast(`Save failed: ${err.message}`, 'err');
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    upcoming: meetups.filter(m => m.visible !== false && isUpcomingEvent(m)).length,
    past: meetups.filter(m => !isUpcomingEvent(m)).length,
    hidden: meetups.filter(m => m.visible === false).length,
    all: meetups.length,
  };

  const filtered = meetups
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filter === 'upcoming') return item.visible !== false && isUpcomingEvent(item);
      if (filter === 'past') return !isUpcomingEvent(item);
      if (filter === 'hidden') return item.visible === false;
      return true;
    })
    .sort((a, b) => (a.item.date || '').localeCompare(b.item.date || ''));

  return (
    <div className="studio-section">
      {toast && (
        <div className={`studio-toast ${toast.type === 'err' ? 'is-error' : ''}`} role="status">
          {toast.text}
        </div>
      )}

      <div className="studio-page-head">
        <div>
          <h2 className="studio-page-title">Art Meetups</h2>
          <p className="studio-page-desc">Past events hide automatically on the public site. Duplicate an old meetup to create the next one fast.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setEditor({ index: null, data: createEmptyMeetup() })}
        >
          + Add Meetup
        </button>
      </div>

      <div className="studio-toolbar">
        <div className="studio-chips" role="tablist" aria-label="Filter meetups">
          {[
            ['upcoming', `Upcoming (${counts.upcoming})`],
            ['all', `All (${counts.all})`],
            ['past', `Past (${counts.past})`],
            ['hidden', `Hidden (${counts.hidden})`],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`studio-chip ${filter === key ? 'is-active' : ''}`}
              onClick={() => setFilter(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <p className="panel-desc">Loading meetups…</p>
      ) : filtered.length === 0 ? (
        <div className="studio-empty">
          <div className="studio-empty-icon">✳</div>
          <h3>No {filter === 'all' ? '' : `${filter} `}meetups</h3>
          <p>{meetups.length === 0 ? 'Schedule your first creative gathering in Dahab.' : 'Switch tabs above or add a new meetup.'}</p>
          <button type="button" className="btn btn-primary" onClick={() => setEditor({ index: null, data: createEmptyMeetup() })}>
            + Add Meetup
          </button>
        </div>
      ) : (
        <div className="studio-meetup-list">
          {filtered.map(({ item, index }) => {
            const upcoming = isUpcomingEvent(item);
            const isHidden = item.visible === false;
            const busy = busyId === (item.id || index);
            return (
              <article className={`studio-meetup-card ${isHidden || !upcoming ? 'is-muted' : ''}`} key={item.id || index}>
                <div className="studio-meetup-media">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title || ''} loading="lazy" />
                  ) : (
                    <div className="studio-media-placeholder">✳</div>
                  )}
                </div>

                <div className="studio-meetup-info">
                  <div className="studio-badges" style={{ position: 'static', marginBottom: 8 }}>
                    {isHidden ? (
                      <span className="studio-badge is-hidden">Hidden</span>
                    ) : upcoming ? (
                      <span className="studio-badge is-live">Upcoming</span>
                    ) : (
                      <span className="studio-badge is-sold">Past</span>
                    )}
                    <span className="studio-badge is-date">{formatDateLabel(item.date)}</span>
                  </div>
                  <h3>{item.title || 'Untitled meetup'}</h3>
                  {item.titleAr && <p className="studio-ar-sub" dir="rtl">{item.titleAr}</p>}
                  <div className="studio-meetup-meta">
                    {item.time && <span>Time: <strong>{item.time}</strong></span>}
                    {item.location && <span>Place: <strong>{item.location}</strong></span>}
                    <span>Price: <strong>{Number(item.price) === 0 ? 'Free' : `${item.price} ${item.currency || 'EGP'}`}</strong></span>
                    {item.spots !== '' && item.spots != null && <span>Spots: <strong>{item.spots}</strong></span>}
                  </div>
                </div>

                <div className="studio-meetup-actions">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={posterBusyId === (item.id || item.title)} onClick={() => handleDownloadPoster(item)}>
                    {posterBusyId === (item.id || item.title) ? 'Making poster…' : 'Download Poster'}
                  </button>
                  <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => setEditor({ index, data: { ...createEmptyMeetup(), ...item } })}>
                    Edit
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => handleDuplicate(item)}>
                    Duplicate
                  </button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => handleToggleVisible(index)}>
                    {isHidden ? 'Show' : 'Hide'}
                  </button>
                  <button type="button" className="btn btn-danger btn-sm" disabled={busy} onClick={() => handleDelete(index)}>
                    Delete
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {editor && (
        <div className="studio-modal-backdrop" onClick={() => !saving && setEditor(null)}>
          <div className="studio-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="meetup-modal-title">
            <div className="studio-modal-head">
              <h3 id="meetup-modal-title">{editor.index === null ? 'Add Meetup' : 'Edit Meetup'}</h3>
              <button type="button" className="studio-icon-btn" onClick={() => setEditor(null)} aria-label="Close">✕</button>
            </div>

            <form className="studio-modal-form" onSubmit={handleSaveEditor}>
              <div className="studio-upload-row">
                <div className="studio-upload-preview">
                  {editor.data.imageUrl ? (
                    <img src={editor.data.imageUrl} alt="" />
                  ) : (
                    <span>Optional</span>
                  )}
                </div>
                <div className="studio-upload-controls">
                  <label className="btn btn-ghost">
                    {uploading ? 'Uploading…' : '↑ Upload Cover Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      disabled={uploading}
                      style={{ display: 'none' }}
                      onChange={e => handleUpload(e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="url"
                    placeholder="Or paste photo URL (optional)"
                    value={editor.data.imageUrl || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, imageUrl: e.target.value } }))}
                  />
                </div>
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Title (English) *</span>
                  <input
                    type="text"
                    required
                    value={editor.data.title || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, title: e.target.value } }))}
                    placeholder="Sunset Sketch & Tea"
                  />
                </label>
                <label className="field">
                  <span>Title (Arabic)</span>
                  <input
                    type="text"
                    dir="rtl"
                    value={editor.data.titleAr || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, titleAr: e.target.value } }))}
                    placeholder="رسم وقت الغروب"
                  />
                </label>
              </div>

              <div className="studio-grid-3">
                <label className="field">
                  <span>Date *</span>
                  <input
                    type="date"
                    required={editor.data.visible !== false}
                    value={editor.data.date || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, date: e.target.value } }))}
                  />
                </label>
                <label className="field">
                  <span>Time</span>
                  <input
                    type="text"
                    value={editor.data.time || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, time: e.target.value } }))}
                    placeholder="4:00 PM"
                  />
                </label>
                <label className="field">
                  <span>Price (0 = Free)</span>
                  <input
                    type="number"
                    min="0"
                    value={editor.data.price ?? '0'}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, price: e.target.value } }))}
                  />
                </label>
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Location (English) *</span>
                  <input
                    type="text"
                    required={editor.data.visible !== false}
                    value={editor.data.location || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, location: e.target.value } }))}
                    placeholder="Lighthouse, Dahab"
                  />
                </label>
                <label className="field">
                  <span>Location (Arabic)</span>
                  <input
                    type="text"
                    dir="rtl"
                    value={editor.data.locationAr || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, locationAr: e.target.value } }))}
                    placeholder="اللايت هاوس، دهب"
                  />
                </label>
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Spots available (optional)</span>
                  <input
                    type="number"
                    min="0"
                    value={editor.data.spots ?? ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, spots: e.target.value } }))}
                    placeholder="12"
                  />
                </label>
                <label className="field">
                  <span>Booking link (optional)</span>
                  <input
                    type="url"
                    value={editor.data.bookingUrl || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, bookingUrl: e.target.value } }))}
                    placeholder="Defaults to WhatsApp if empty"
                  />
                </label>
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Description (English)</span>
                  <textarea
                    rows={3}
                    value={editor.data.description || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, description: e.target.value } }))}
                  />
                </label>
                <label className="field">
                  <span>Description (Arabic)</span>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={editor.data.descriptionAr || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, descriptionAr: e.target.value } }))}
                  />
                </label>
              </div>

              <div className="studio-toggle-row">
                <label className="content-check">
                  <input
                    type="checkbox"
                    checked={editor.data.visible !== false}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, visible: e.target.checked } }))}
                  />
                  Visible on site
                </label>
              </div>

              <div className="studio-modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setEditor(null)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {saving ? 'Saving…' : editor.index === null ? 'Add Meetup' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminMeetups;
