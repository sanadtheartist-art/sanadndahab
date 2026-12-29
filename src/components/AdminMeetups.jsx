import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';
import { downloadMeetupPoster } from './meetupPoster';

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
                    <img src={editor.data.imageUrl} alt={editor.data.title || 'Meetup preview'} loading="lazy" />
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
