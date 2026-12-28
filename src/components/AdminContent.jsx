import React, { useEffect, useState } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { siteSettings } from '../config/siteSettings';

const AdminContent = () => {
  const [socialLinks, setSocialLinks] = useState([]);
  const [supportArtistUrl, setSupportArtistUrl] = useState('');
  const [supportArtistLabel, setSupportArtistLabel] = useState('');
  const [supportArtistLabelAr, setSupportArtistLabelAr] = useState('');
  const [supportMethods, setSupportMethods] = useState([]);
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
        setSupportMethods(Array.isArray(saved.supportMethods) ? saved.supportMethods : (siteSettings.supportMethods || []));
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

  const changeSupportMethod = (index, key, value) => {
    setSupportMethods(items => items.map((item, idx) => idx === index ? { ...item, [key]: value } : item));
    setNotice('');
    setError('');
  };

  const changeSupportKind = (index, kind) => {
    const defaultLabels = {
      paypal: 'PayPal',
      buymeacoffee: 'Buy Me a Coffee',
      patreon: 'Patreon',
      instapay: 'InstaPay',
      bank: 'Bank transfer',
      crypto: 'Crypto',
      other: 'Other',
    };
    setSupportMethods(items => items.map((item, idx) => {
      if (idx !== index) return item;
      const wasDefaultLabel = !item.label || Object.values(defaultLabels).includes(item.label);
      return { ...item, kind, label: wasDefaultLabel ? defaultLabels[kind] : item.label };
    }));
    setNotice('');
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
        supportMethods: supportMethods.map(method => ({
          ...method,
          label: (method.label || '').trim(),
          destination: (method.destination || '').trim(),
          network: (method.network || '').trim(),
          note: (method.note || '').trim(),
        })),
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

        <section className="card support-method-manager">
          <div className="card-title">Support the artist</div>
          <p className="panel-desc">Add payment links or account details. Link destinations open normally; handles, InstaPay IDs, and crypto addresses can be copied on the public site.</p>
          {supportMethods.map((method, index) => (
            <div className="support-method-editor" key={method.id || index}>
              <div className="content-fields">
                {field('Button label', method.label, value => changeSupportMethod(index, 'label', value), { required: true, placeholder: 'PayPal, InstaPay, Bitcoin…' })}
                <label className="field">
                  <span>Method</span>
                  <select value={method.kind || 'other'} onChange={event => changeSupportKind(index, event.target.value)}>
                    <option value="paypal">PayPal</option>
                    <option value="buymeacoffee">Buy Me a Coffee</option>
                    <option value="patreon">Patreon</option>
                    <option value="instapay">InstaPay</option>
                    <option value="bank">Bank transfer</option>
                    <option value="crypto">Crypto</option>
                    <option value="other">Other</option>
                  </select>
                </label>
                {field('Payment link, handle, or address', method.destination, value => changeSupportMethod(index, 'destination', value), { required: true, placeholder: 'https://… or account / wallet address' })}
                {field('Network / extra detail (optional)', method.network, value => changeSupportMethod(index, 'network', value), { placeholder: 'USDT · TRC20, account name…' })}
                {field('Short note (optional)', method.note, value => changeSupportMethod(index, 'note', value), { placeholder: 'Any useful payment instructions' })}
              </div>
              <div className="support-method-actions">
                <label className="content-check">
                  <input type="checkbox" checked={method.enabled !== false} onChange={event => changeSupportMethod(index, 'enabled', event.target.checked)} />
                  Show on site
                </label>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setSupportMethods(items => items.filter((_, idx) => idx !== index))}>Remove method</button>
              </div>
            </div>
          ))}
          <button
            type="button"
            className="btn-add"
            onClick={() => setSupportMethods(items => [...items, { id: `support-${Date.now()}`, kind: 'paypal', label: 'PayPal', destination: '', network: '', note: '', enabled: true }])}
          >
            + Add support method
          </button>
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
