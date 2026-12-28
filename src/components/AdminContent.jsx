import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';

const newArtwork = () => ({
  id: `art-${Date.now()}`,
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  price: '',
  size: '',
  imageUrl: '',
  visible: true,
  sold: false,
});

const newMeetup = () => ({
  id: `meetup-${Date.now()}`,
  title: '',
  titleAr: '',
  description: '',
  descriptionAr: '',
  date: '',
  time: '',
  location: '',
  locationAr: '',
  price: '',
  spots: '',
  bookingUrl: '',
  imageUrl: '',
  visible: true,
});

const AdminContent = () => {
  const [artworks, setArtworks] = useState([]);
  const [meetups, setMeetups] = useState([]);
  const [socialLinks, setSocialLinks] = useState([]);
  const [supportArtistUrl, setSupportArtistUrl] = useState('');
  const [supportArtistLabel, setSupportArtistLabel] = useState('');
  const [supportArtistLabelAr, setSupportArtistLabelAr] = useState('');
  const [greetingBarEnabled, setGreetingBarEnabled] = useState(siteSettings.greetingBarEnabled);
  const [greetingBarText, setGreetingBarText] = useState('');
  const [greetingBarTextAr, setGreetingBarTextAr] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadContent = async () => {
      try {
        const snapshot = await getDoc(doc(db, 'settings', 'global'));
        const saved = snapshot.exists() ? snapshot.data() : {};
        setArtworks(Array.isArray(saved.artworks) ? saved.artworks : siteSettings.artworks);
        setMeetups(Array.isArray(saved.meetups) ? saved.meetups : siteSettings.meetups);
        setSocialLinks(Array.isArray(saved.socialLinks) ? saved.socialLinks : siteSettings.socialLinks);
        setSupportArtistUrl(saved.supportArtistUrl || siteSettings.supportArtistUrl);
        setSupportArtistLabel(saved.supportArtistLabel || siteSettings.supportArtistLabel);
        setSupportArtistLabelAr(saved.supportArtistLabelAr || siteSettings.supportArtistLabelAr);
        setGreetingBarEnabled(saved.greetingBarEnabled ?? siteSettings.greetingBarEnabled);
        setGreetingBarText(saved.greetingBarText ?? siteSettings.greetingBarText);
        setGreetingBarTextAr(saved.greetingBarTextAr ?? siteSettings.greetingBarTextAr);
      } catch (loadError) {
        console.error('Failed to load editable site content:', loadError);
        setError(`Could not load content: ${loadError.message}`);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };
    loadContent();
  }, []);

  const changeListItem = (setter, items, index, field, value) => {
    setter(items.map((item, itemIndex) => itemIndex === index ? { ...item, [field]: value } : item));
    setNotice('');
    setError('');
  };

  const uploadImage = async (setter, items, index, file) => {
    if (!file) return;
    setUploading(true);
    setNotice('');
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      changeListItem(setter, items, index, 'imageUrl', url);
      setNotice('Image uploaded. Save changes to publish it.');
    } catch (uploadError) {
      console.error('Failed to upload content image:', uploadError);
      setError(`Image upload failed: ${uploadError.message}`);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        artworks,
        meetups,
        socialLinks,
        supportArtistUrl: supportArtistUrl.trim(),
        supportArtistLabel: supportArtistLabel.trim(),
        supportArtistLabelAr: supportArtistLabelAr.trim(),
        greetingBarEnabled,
        greetingBarText: greetingBarText.trim(),
        greetingBarTextAr: greetingBarTextAr.trim(),
      }, { merge: true });
      setNotice('Saved. Your public site will update automatically.');
    } catch (saveError) {
      console.error('Failed to save editable site content:', saveError);
      setError(`Save failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const field = (label, value, onChange, options = {}) => (
    <label className="field">
      <span>{label}</span>
      {options.multiline ? (
        <textarea value={value ?? ''} onChange={event => onChange(event.target.value)} rows={options.rows || 3} required={options.required} placeholder={options.placeholder || ''} />
      ) : (
        <input type={options.type || 'text'} value={value ?? ''} onChange={event => onChange(event.target.value)} required={options.required} min={options.min} placeholder={options.placeholder || ''} />
      )}
    </label>
  );

  if (loading) return <p className="panel-desc">Loading editable content…</p>;
  if (loadFailed) return <p className="auth-error show" role="alert">{error}. No changes were saved. Reload this page to try again.</p>;

  return (
    <div className="content-manager" style={{ maxWidth: 1050 }}>
      <p className="panel-desc">Add original art, upcoming meetups, artist social profiles and an optional support link. Public fixed copy is edited in <code>src/config/siteContent.js</code>.</p>
      <form onSubmit={handleSave}>
        <section className="card">
          <div className="card-title">Visitor greeting bar</div>
          <p className="panel-desc">With custom messages left blank, the site shows an automatic Egypt holiday greeting. A custom message stays visible until you clear it.</p>
          <label className="content-check">
            <input type="checkbox" checked={greetingBarEnabled} onChange={event => setGreetingBarEnabled(event.target.checked)} />
            Show the greeting bar
          </label>
          <div className="content-fields" style={{ marginTop: 16 }}>
            {field('Custom message (English, optional)', greetingBarText, setGreetingBarText, { multiline: true, rows: 2 })}
            {field('Custom message (Egyptian Arabic, optional)', greetingBarTextAr, setGreetingBarTextAr, { multiline: true, rows: 2 })}
          </div>
        </section>

        <section className="card">
          <div className="card-title">Artwork for sale</div>
          <p className="panel-desc">Add title and description in English and Egyptian Arabic. Upload a photo, enter an EGP price, and turn off visibility to hide a listing.</p>
          {artworks.map((artwork, index) => (
            <fieldset key={artwork.id || index} className="content-entry">
              <legend>Artwork {index + 1}</legend>
              <div className="content-fields">
                {field('Title (English)', artwork.title, value => changeListItem(setArtworks, artworks, index, 'title', value), { required: artwork.visible !== false })}
                {field('Title (Egyptian Arabic)', artwork.titleAr, value => changeListItem(setArtworks, artworks, index, 'titleAr', value))}
                {field('Description (English)', artwork.description, value => changeListItem(setArtworks, artworks, index, 'description', value), { multiline: true })}
                {field('Description (Egyptian Arabic)', artwork.descriptionAr, value => changeListItem(setArtworks, artworks, index, 'descriptionAr', value), { multiline: true })}
                {field('Price (EGP)', artwork.price, value => changeListItem(setArtworks, artworks, index, 'price', value), { type: 'number', min: '0', required: artwork.visible !== false })}
                {field('Size (optional)', artwork.size, value => changeListItem(setArtworks, artworks, index, 'size', value), { placeholder: 'For example: 30 × 40 cm' })}
                {field('Artwork image URL', artwork.imageUrl, value => changeListItem(setArtworks, artworks, index, 'imageUrl', value), { type: 'url', required: artwork.visible !== false })}
              </div>
              <div className="content-entry-actions">
                <label className="btn btn-ghost">
                  {uploading ? 'Uploading…' : 'Upload image'}
                  <input type="file" accept="image/*" disabled={uploading} onChange={event => uploadImage(setArtworks, artworks, index, event.target.files?.[0])} />
                </label>
                <label className="content-check"><input type="checkbox" checked={artwork.visible !== false} onChange={event => changeListItem(setArtworks, artworks, index, 'visible', event.target.checked)} /> Visible on site</label>
                <label className="content-check"><input type="checkbox" checked={Boolean(artwork.sold)} onChange={event => changeListItem(setArtworks, artworks, index, 'sold', event.target.checked)} /> Mark as sold</label>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setArtworks(artworks.filter((_, itemIndex) => itemIndex !== index))}>Remove artwork</button>
              </div>
              {artwork.imageUrl && <img className="content-image-preview" src={artwork.imageUrl} alt="" />}
            </fieldset>
          ))}
          <button type="button" className="btn-add" onClick={() => setArtworks([...artworks, newArtwork()])}>+ Add artwork</button>
        </section>

        <section className="card">
          <div className="card-title">Upcoming meetups</div>
          <p className="panel-desc">Past events disappear from the public list automatically. Add a booking link or use the WhatsApp link in your social profiles.</p>
          {meetups.map((meetup, index) => (
            <fieldset key={meetup.id || index} className="content-entry">
              <legend>Meetup {index + 1}</legend>
              <div className="content-fields">
                {field('Title (English)', meetup.title, value => changeListItem(setMeetups, meetups, index, 'title', value), { required: meetup.visible !== false })}
                {field('Title (Egyptian Arabic)', meetup.titleAr, value => changeListItem(setMeetups, meetups, index, 'titleAr', value))}
                {field('Description (English)', meetup.description, value => changeListItem(setMeetups, meetups, index, 'description', value), { multiline: true })}
                {field('Description (Egyptian Arabic)', meetup.descriptionAr, value => changeListItem(setMeetups, meetups, index, 'descriptionAr', value), { multiline: true })}
                {field('Date', meetup.date, value => changeListItem(setMeetups, meetups, index, 'date', value), { type: 'date', required: meetup.visible !== false })}
                {field('Time', meetup.time, value => changeListItem(setMeetups, meetups, index, 'time', value), { placeholder: '4:00 PM' })}
                {field('Place (English)', meetup.location, value => changeListItem(setMeetups, meetups, index, 'location', value), { required: meetup.visible !== false })}
                {field('Place (Egyptian Arabic)', meetup.locationAr, value => changeListItem(setMeetups, meetups, index, 'locationAr', value))}
                {field('Price (EGP; enter 0 if free)', meetup.price, value => changeListItem(setMeetups, meetups, index, 'price', value), { type: 'number', min: '0', required: meetup.visible !== false })}
                {field('Number of places', meetup.spots, value => changeListItem(setMeetups, meetups, index, 'spots', value), { type: 'number', min: '0' })}
                {field('Booking URL (optional)', meetup.bookingUrl, value => changeListItem(setMeetups, meetups, index, 'bookingUrl', value), { type: 'url' })}
                {field('Photo URL (optional)', meetup.imageUrl, value => changeListItem(setMeetups, meetups, index, 'imageUrl', value), { type: 'url' })}
              </div>
              <div className="content-entry-actions">
                <label className="btn btn-ghost">
                  {uploading ? 'Uploading…' : 'Upload meetup photo'}
                  <input type="file" accept="image/*" disabled={uploading} onChange={event => uploadImage(setMeetups, meetups, index, event.target.files?.[0])} />
                </label>
                <label className="content-check"><input type="checkbox" checked={meetup.visible !== false} onChange={event => changeListItem(setMeetups, meetups, index, 'visible', event.target.checked)} /> Visible on site</label>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setMeetups(meetups.filter((_, itemIndex) => itemIndex !== index))}>Remove meetup</button>
              </div>
              {meetup.imageUrl && <img className="content-image-preview meetup-image-preview" src={meetup.imageUrl} alt="" />}
            </fieldset>
          ))}
          <button type="button" className="btn-add" onClick={() => setMeetups([...meetups, newMeetup()])}>+ Add meetup</button>
        </section>

        <section className="card">
          <div className="card-title">Artist links</div>
          <p className="panel-desc">These social and contact links appear on the public site. Add a link to support the artist to show the support button in the artwork section.</p>
          {socialLinks.map((link, index) => (
            <div className="content-fields content-social-row" key={`${link.label}-${index}`}>
              {field('Platform / label', link.label, value => changeListItem(setSocialLinks, socialLinks, index, 'label', value), { required: true })}
              {field('URL', link.url, value => changeListItem(setSocialLinks, socialLinks, index, 'url', value), { type: 'url', required: true })}
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setSocialLinks(socialLinks.filter((_, itemIndex) => itemIndex !== index))}>Remove link</button>
            </div>
          ))}
          <button type="button" className="btn-add" onClick={() => setSocialLinks([...socialLinks, { label: '', url: '' }])}>+ Add artist link</button>
          <div className="content-fields" style={{ marginTop: 18 }}>
            {field('Support artist URL (optional)', supportArtistUrl, setSupportArtistUrl, { type: 'url', placeholder: 'https://…' })}
            {field('Support button label (English)', supportArtistLabel, setSupportArtistLabel)}
            {field('Support button label (Egyptian Arabic)', supportArtistLabelAr, setSupportArtistLabelAr)}
          </div>
        </section>

        {error && <p className="auth-error show" role="alert">{error}</p>}
        {notice && <p className="panel-desc" role="status">{notice}</p>}
        <div className="content-save-row admin-floating-save">
          <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save all content'}</button>
        </div>
      </form>
    </div>
  );
};

export default AdminContent;
