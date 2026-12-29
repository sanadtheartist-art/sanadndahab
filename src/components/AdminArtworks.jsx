import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';

const createEmptyArtwork = () => ({
  id: `art-${Date.now()}`,
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  price: '',
  originalPrice: '',
  onSale: false,
  currency: 'EGP',
  size: '',
  medium: '',
  imageUrl: '',
  whatsappUrl: '',
  visible: true,
  sold: false,
});

const AdminArtworks = ({ openNewSignal = 0 }) => {
  const [artworks, setArtworks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'available' | 'sold' | 'hidden'
  const [search, setSearch] = useState('');
  const [editor, setEditor] = useState(null); // { index: number | null, data: object }
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState(null); // { type: 'ok' | 'err', text: string }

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
        setArtworks(Array.isArray(saved.artworks) ? saved.artworks : (siteSettings.artworks || []));
        setLoading(false);
      },
      err => {
        console.error('Failed to load artworks:', err);
        showToast(`Could not load paintings: ${err.message}`, 'err');
        setLoading(false);
      }
    );
    return unsub;
  }, []);

  useEffect(() => {
    if (openNewSignal > 0) {
      setEditor({ index: null, data: createEmptyArtwork() });
    }
  }, [openNewSignal]);

  const persistArtworks = async (nextList, message) => {
    await setDoc(doc(db, 'settings', 'global'), { artworks: nextList }, { merge: true });
    setArtworks(nextList);
    if (message) showToast(message);
  };

  const handleToggleField = async (index, field, label) => {
    const item = artworks[index];
    if (!item) return;
    setBusyId(item.id || index);
    try {
      const next = artworks.map((entry, idx) =>
        idx === index ? { ...entry, [field]: field === 'visible' ? entry.visible === false : !entry[field] } : entry
      );
      await persistArtworks(next, label);
    } catch (err) {
      console.error(err);
      showToast(`Update failed: ${err.message}`, 'err');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (index) => {
    const item = artworks[index];
    if (!item) return;
    if (!window.confirm(`Delete "${item.title || 'this painting'}"? This cannot be undone.`)) return;
    setBusyId(item.id || index);
    try {
      const next = artworks.filter((_, idx) => idx !== index);
      await persistArtworks(next, 'Painting deleted.');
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
      showToast('Image uploaded! Click Save Painting to publish.');
    } catch (err) {
      console.error(err);
      showToast(`Upload failed: ${err.message}`, 'err');
    } finally {
      setUploading(false);
    }
  };

  const handleSaveEditor = async event => {
    event.preventDefault();
    if (!editor) return;
    if (editor.data.onSale && (editor.data.originalPrice === '' || Number(editor.data.originalPrice) <= Number(editor.data.price))) {
      showToast('For a sale, the original price must be higher than the current price.', 'err');
      return;
    }
    setSaving(true);
    try {
      const cleaned = {
        ...editor.data,
        id: editor.data.id || `art-${Date.now()}`,
        title: (editor.data.title || '').trim(),
        titleAr: (editor.data.titleAr || '').trim(),
        description: (editor.data.description || '').trim(),
        descriptionAr: (editor.data.descriptionAr || '').trim(),
        size: (editor.data.size || '').trim(),
        medium: (editor.data.medium || '').trim(),
        imageUrl: (editor.data.imageUrl || '').trim(),
        whatsappUrl: (editor.data.whatsappUrl || '').trim(),
        price: editor.data.price === '' ? '' : Number(editor.data.price),
        originalPrice: editor.data.originalPrice === '' ? '' : Number(editor.data.originalPrice),
        onSale: Boolean(editor.data.onSale),
        visible: editor.data.visible !== false,
        sold: Boolean(editor.data.sold),
      };
      const next = editor.index === null
        ? [cleaned, ...artworks]
        : artworks.map((entry, idx) => (idx === editor.index ? cleaned : entry));
      await persistArtworks(next, editor.index === null ? 'Painting added!' : 'Painting updated!');
      setEditor(null);
    } catch (err) {
      console.error(err);
      showToast(`Save failed: ${err.message}`, 'err');
    } finally {
      setSaving(false);
    }
  };

  const counts = {
    all: artworks.length,
    available: artworks.filter(a => a.visible !== false && !a.sold).length,
    sold: artworks.filter(a => a.sold).length,
    hidden: artworks.filter(a => a.visible === false).length,
  };

  const filtered = artworks
    .map((item, index) => ({ item, index }))
    .filter(({ item }) => {
      if (filter === 'available' && (item.visible === false || item.sold)) return false;
      if (filter === 'sold' && !item.sold) return false;
      if (filter === 'hidden' && item.visible !== false) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        (item.title || '').toLowerCase().includes(q) ||
        (item.titleAr || '').toLowerCase().includes(q) ||
        (item.size || '').toLowerCase().includes(q)
      );
    });

  return (
    <div className="studio-section">
      {toast && (
        <div className={`studio-toast ${toast.type === 'err' ? 'is-error' : ''}`} role="status">
          {toast.text}
        </div>
      )}

      <div className="studio-page-head">
        <div>
          <h2 className="studio-page-title">Paintings & Art Shop</h2>
          <p className="studio-page-desc">Every change saves straight to your live shop. Click any card action for instant updates.</p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => setEditor({ index: null, data: createEmptyArtwork() })}
        >
          + Add Painting
        </button>
      </div>

      <div className="studio-toolbar">
        <div className="studio-chips" role="tablist" aria-label="Filter paintings">
          {[
            ['all', `All (${counts.all})`],
            ['available', `Available (${counts.available})`],
            ['sold', `Sold (${counts.sold})`],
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
        <input
          type="search"
          className="studio-search"
          placeholder="Search paintings..."
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {loading ? (
        <p className="panel-desc">Loading paintings…</p>
      ) : filtered.length === 0 ? (
        <div className="studio-empty">
          <div className="studio-empty-icon">◈</div>
          <h3>No paintings here yet</h3>
          <p>{artworks.length === 0 ? 'Add your first original painting to start selling from the Art Shop.' : 'Try switching filters or clearing your search.'}</p>
          {artworks.length === 0 && (
            <button type="button" className="btn btn-primary" onClick={() => setEditor({ index: null, data: createEmptyArtwork() })}>
              + Add Your First Painting
            </button>
          )}
        </div>
      ) : (
        <div className="studio-art-grid">
          {filtered.map(({ item, index }) => {
            const isHidden = item.visible === false;
            const isSold = Boolean(item.sold);
            const isOnSale = Boolean(item.onSale && Number(item.originalPrice) > Number(item.price));
            const busy = busyId === (item.id || index);
            return (
              <article className={`studio-art-card ${isHidden ? 'is-hidden' : ''}`} key={item.id || index}>
                <div className="studio-art-media">
                  {item.imageUrl ? (
                    <img src={item.imageUrl} alt={item.title || ''} loading="lazy" />
                  ) : (
                    <div className="studio-media-placeholder">No photo</div>
                  )}
                  <div className="studio-badges">
                    {isSold ? (
                      <span className="studio-badge is-sold">Sold</span>
                    ) : isHidden ? (
                      <span className="studio-badge is-hidden">Hidden</span>
                    ) : (
                      <span className="studio-badge is-live">Available</span>
                    )}
                    {isOnSale && <span className="studio-badge is-sale">On sale</span>}
                  </div>
                </div>

                <div className="studio-art-body">
                  <div className="studio-art-row">
                    <h3>{item.title || 'Untitled painting'}</h3>
                    <span className="studio-price-wrap">
                      {isOnSale && <s className="studio-price-original">{item.originalPrice} {item.currency || 'EGP'}</s>}
                      <span className={isOnSale ? 'studio-price is-sale' : 'studio-price'}>
                        {item.price !== '' && item.price != null ? `${item.price} ${item.currency || 'EGP'}` : '—'}
                      </span>
                    </span>
                  </div>
                  {item.titleAr && <p className="studio-ar-sub" dir="rtl">{item.titleAr}</p>}
                  {item.size && <p className="studio-meta-line">Size: {item.size}</p>}
                </div>

                <div className="studio-card-actions">
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => handleToggleField(index, 'sold', isSold ? 'Marked as available.' : 'Marked as sold.')}
                  >
                    {isSold ? 'Set Available' : 'Mark Sold'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={busy}
                    onClick={() => handleToggleField(index, 'visible', isHidden ? 'Painting is now visible.' : 'Painting hidden.')}
                  >
                    {isHidden ? 'Show' : 'Hide'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={busy}
                    onClick={() => setEditor({ index, data: { ...createEmptyArtwork(), ...item } })}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={busy}
                    onClick={() => handleDelete(index)}
                  >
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
          <div className="studio-modal" onClick={e => e.stopPropagation()} role="dialog" aria-modal="true" aria-labelledby="art-modal-title">
            <div className="studio-modal-head">
              <h3 id="art-modal-title">{editor.index === null ? 'Add Painting' : 'Edit Painting'}</h3>
              <button type="button" className="studio-icon-btn" onClick={() => setEditor(null)} aria-label="Close">✕</button>
            </div>

            <form className="studio-modal-form" onSubmit={handleSaveEditor}>
              <div className="studio-upload-row">
                <div className="studio-upload-preview">
                  {editor.data.imageUrl ? (
                    <img src={editor.data.imageUrl} alt="" />
                  ) : (
                    <span>Preview</span>
                  )}
                </div>
                <div className="studio-upload-controls">
                  <label className="btn btn-ghost">
                    {uploading ? 'Uploading…' : '↑ Upload Photo'}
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
                    placeholder="Or paste image URL (https://...)"
                    value={editor.data.imageUrl || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, imageUrl: e.target.value } }))}
                    required={editor.data.visible !== false}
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
                    placeholder="Blue Hole Sunrise"
                  />
                </label>
                <label className="field">
                  <span>Title (Arabic)</span>
                  <input
                    type="text"
                    dir="rtl"
                    value={editor.data.titleAr || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, titleAr: e.target.value } }))}
                    placeholder="شروق البلو هول"
                  />
                </label>
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Price (EGP) *</span>
                  <input
                    type="number"
                    min="0"
                    required={editor.data.visible !== false}
                    value={editor.data.price ?? ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, price: e.target.value } }))}
                    placeholder="1500"
                  />
                </label>
                <label className="field">
                  <span>Size (optional)</span>
                  <input
                    type="text"
                    value={editor.data.size || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, size: e.target.value } }))}
                    placeholder="30 × 40 cm"
                  />
                </label>
                <label className="field">
                  <span>Medium (optional)</span>
                  <input
                    type="text"
                    value={editor.data.medium || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, medium: e.target.value } }))}
                    placeholder="Acrylic on canvas"
                  />
                </label>
              </div>

              <div className="studio-grid-2">
                <label className="content-check">
                  <input
                    type="checkbox"
                    checked={Boolean(editor.data.onSale)}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, onSale: e.target.checked } }))}
                  />
                  Show an “On sale” label
                </label>
                {editor.data.onSale && (
                  <label className="field">
                    <span>Original price (EGP) *</span>
                    <input
                      type="number"
                      min={Number(editor.data.price || 0) + 1}
                      required
                      value={editor.data.originalPrice ?? ''}
                      onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, originalPrice: e.target.value } }))}
                      placeholder="Original price before the sale"
                    />
                  </label>
                )}
              </div>

              <div className="studio-grid-2">
                <label className="field">
                  <span>Description (English)</span>
                  <textarea
                    rows={3}
                    value={editor.data.description || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, description: e.target.value } }))}
                    placeholder="Acrylic on canvas, inspired by Dahab reefs."
                  />
                </label>
                <label className="field">
                  <span>Description (Arabic)</span>
                  <textarea
                    rows={3}
                    dir="rtl"
                    value={editor.data.descriptionAr || ''}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, descriptionAr: e.target.value } }))}
                    placeholder="أكريليك على قماش، مستوحى من بحر دهب."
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
                <label className="content-check">
                  <input
                    type="checkbox"
                    checked={Boolean(editor.data.sold)}
                    onChange={e => setEditor(prev => ({ ...prev, data: { ...prev.data, sold: e.target.checked } }))}
                  />
                  Mark as Sold
                </label>
              </div>

              <div className="studio-modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setEditor(null)} disabled={saving}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving || uploading}>
                  {saving ? 'Saving…' : editor.index === null ? 'Add Painting' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminArtworks;
