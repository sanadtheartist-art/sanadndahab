import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { siteSettings } from '../config/siteSettings';

const AdminContent = () => {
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
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    const loadContent = async () => {
      try {
        const snapshot = await getDoc(doc(db, 'settings', 'global'));
        const saved = snapshot.exists() ? snapshot.data() : {};
        setSocialLinks(Array.isArray(saved.socialLinks) ? saved.socialLinks : siteSettings.socialLinks);
        setSupportArtistUrl(saved.supportArtistUrl || siteSettings.supportArtistUrl);
        setSupportArtistLabel(saved.supportArtistLabel || siteSettings.supportArtistLabel);
        setSupportArtistLabelAr(saved.supportArtistLabelAr || siteSettings.supportArtistLabelAr);
        setGreetingBarEnabled(saved.greetingBarEnabled ?? siteSettings.greetingBarEnabled);
        setGreetingBarText(saved.greetingBarText ?? siteSettings.greetingBarText);
        setGreetingBarTextAr(saved.greetingBarTextAr ?? siteSettings.greetingBarTextAr);
      } catch (loadError) {
        console.error('Failed to load site links:', loadError);
        setError(`Could not load links: ${loadError.message}`);
        setLoadFailed(true);
      } finally {
        setLoading(false);
      }
    };
    loadContent();
  }, []);

  const changeLink = (index, field, value) => {
    setSocialLinks(items => items.map((item, idx) => idx === index ? { ...item, [field]: value } : item));
    setNotice('');
    setError('');
  };

  const handleSave = async event => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      await setDoc(doc(db, 'settings', 'global'), {
        socialLinks,
        supportArtistUrl: supportArtistUrl.trim(),
        supportArtistLabel: supportArtistLabel.trim(),
        supportArtistLabelAr: supportArtistLabelAr.trim(),
        greetingBarEnabled,
        greetingBarText: greetingBarText.trim(),
        greetingBarTextAr: greetingBarTextAr.trim(),
      }, { merge: true });
      setNotice('Saved! Links & greeting bar updated.');
    } catch (saveError) {
      console.error('Failed to save site links:', saveError);
      setError(`Save failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const field = (label, value, onChange, options = {}) => (
    <label className="field">
      <span>{label}</span>
      {options.multiline ? (
        <textarea value={value ?? ''} onChange={event => onChange(event.target.value)} rows={options.rows || 2} required={options.required} placeholder={options.placeholder || ''} />
      ) : (
        <input type={options.type || 'text'} value={value ?? ''} onChange={event => onChange(event.target.value)} required={options.required} placeholder={options.placeholder || ''} />
      )}
    </label>
  );

  if (loading) return <p className="panel-desc">Loading links & greeting…</p>;
  if (loadFailed) return <p className="auth-error show" role="alert">{error}. Reload this page to try again.</p>;

  return (
    <div className="content-manager">
      <div className="studio-page-head">
        <div>
          <h2 className="studio-page-title">Links & Greeting Bar</h2>
          <p className="studio-page-desc">Paintings and Meetups now live on their own dedicated pages above for faster editing.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <section className="card">
          <div className="card-title">Visitor greeting bar</div>
          <p className="panel-desc">Leave custom messages blank to show automatic Egypt holiday greetings. A custom message stays visible until cleared.</p>
          <label className="content-check">
            <input type="checkbox" checked={greetingBarEnabled} onChange={event => setGreetingBarEnabled(event.target.checked)} />
            Show the greeting bar
          </label>
          <div className="content-fields" style={{ marginTop: 16 }}>
            {field('Custom message (English, optional)', greetingBarText, setGreetingBarText, { multiline: true, rows: 2 })}
            {field('Custom message (Arabic, optional)', greetingBarTextAr, setGreetingBarTextAr, { multiline: true, rows: 2 })}
          </div>
        </section>

        <section className="card">
          <div className="card-title">Artist social & contact links</div>
          <p className="panel-desc">Add a WhatsApp link here so visitors can message you from paintings, meetups, and the contact section.</p>
          {socialLinks.map((link, index) => (
            <div className="content-fields content-social-row" key={`${link.label}-${index}`}>
              {field('Platform / label', link.label, value => changeLink(index, 'label', value), { required: true })}
              {field('URL', link.url, value => changeLink(index, 'url', value), { type: 'url', required: true })}
              <button type="button" className="btn btn-danger btn-sm" onClick={() => setSocialLinks(socialLinks.filter((_, idx) => idx !== index))}>Remove</button>
            </div>
          ))}
          <button type="button" className="btn-add" onClick={() => setSocialLinks([...socialLinks, { label: '', url: '' }])}>+ Add link</button>

          <div className="content-fields" style={{ marginTop: 22 }}>
            {field('Support artist URL (optional)', supportArtistUrl, setSupportArtistUrl, { type: 'url', placeholder: 'https://…' })}
            {field('Support button label (English)', supportArtistLabel, setSupportArtistLabel)}
            {field('Support button label (Arabic)', supportArtistLabelAr, setSupportArtistLabelAr)}
          </div>
        </section>

        {error && <p className="auth-error show" role="alert">{error}</p>}
        {notice && <p className="studio-toast" role="status">{notice}</p>}
        <div className="content-save-row admin-floating-save">
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save Links & Greeting'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default AdminContent;
