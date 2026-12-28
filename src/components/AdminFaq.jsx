import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { siteSettings } from '../config/siteSettings';

const blankFaq = () => ({ id: `faq-${Date.now()}`, question: '', answer: '', questionAr: '', answerAr: '', visible: true });

const AdminFaq = () => {
  const [faqs, setFaqs] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => onSnapshot(doc(db, 'settings', 'global'), snapshot => {
    const saved = snapshot.exists() ? snapshot.data() : {};
    setFaqs(Array.isArray(saved.faqs) ? saved.faqs : (siteSettings.faqs || []));
    setEnabled(saved.faqEnabled ?? siteSettings.faqEnabled ?? true);
    setLoading(false);
  }, loadError => {
    console.error('Failed to load FAQs:', loadError);
    setError(`Could not load FAQs: ${loadError.message}`);
    setLoading(false);
  }), []);

  const updateFaq = (index, key, value) => {
    setFaqs(items => items.map((item, itemIndex) => itemIndex === index ? { ...item, [key]: value } : item));
    setNotice('');
  };

  const moveFaq = (index, direction) => {
    const target = index + direction;
    if (target < 0 || target >= faqs.length) return;
    const next = [...faqs];
    [next[index], next[target]] = [next[target], next[index]];
    setFaqs(next);
  };

  const save = async event => {
    event.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');
    try {
      const cleanedFaqs = faqs.map(item => ({
        id: item.id || `faq-${Date.now()}`,
        question: (item.question || '').trim(),
        answer: (item.answer || '').trim(),
        questionAr: (item.questionAr || '').trim(),
        answerAr: (item.answerAr || '').trim(),
        visible: item.visible !== false,
      })).filter(item => item.question || item.questionAr || item.answer || item.answerAr);
      await setDoc(doc(db, 'settings', 'global'), { faqs: cleanedFaqs, faqEnabled: enabled }, { merge: true });
      setFaqs(cleanedFaqs);
      setNotice('FAQ settings saved.');
    } catch (saveError) {
      console.error('Failed to save FAQs:', saveError);
      setError(`Save failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p className="panel-desc">Loading FAQs…</p>;

  const field = (label, value, onChange, multiline = false) => (
    <label className="field">
      <span>{label}</span>
      {multiline
        ? <textarea rows={3} value={value || ''} onChange={event => onChange(event.target.value)} />
        : <input value={value || ''} onChange={event => onChange(event.target.value)} />}
    </label>
  );

  return (
    <div className="studio-section admin-faq-manager">
      <div className="studio-page-head">
        <div>
          <h2 className="studio-page-title">Frequently Asked Questions</h2>
          <p className="studio-page-desc">Add answers for mural commissions, original art, and meetups. English and Arabic fields are optional.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setFaqs(items => [...items, blankFaq()])}>+ Add question</button>
      </div>

      <form onSubmit={save}>
        <section className="card faq-admin-card">
          <label className="content-check">
            <input type="checkbox" checked={enabled} onChange={event => setEnabled(event.target.checked)} />
            Show FAQ section on the site
          </label>
        </section>

        {faqs.map((item, index) => (
          <section className="card faq-admin-card" key={item.id || index}>
            <div className="faq-admin-head">
              <strong>Question {index + 1}</strong>
              <div className="faq-admin-actions">
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveFaq(index, -1)} disabled={index === 0} aria-label={`Move question ${index + 1} up`}>↑</button>
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveFaq(index, 1)} disabled={index === faqs.length - 1} aria-label={`Move question ${index + 1} down`}>↓</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={() => setFaqs(items => items.filter((_, itemIndex) => itemIndex !== index))}>Remove</button>
              </div>
            </div>
            <div className="content-fields">
              {field('Question (English)', item.question, value => updateFaq(index, 'question', value))}
              {field('Answer (English)', item.answer, value => updateFaq(index, 'answer', value), true)}
              {field('Question (Arabic)', item.questionAr, value => updateFaq(index, 'questionAr', value))}
              {field('Answer (Arabic)', item.answerAr, value => updateFaq(index, 'answerAr', value), true)}
            </div>
            <label className="content-check faq-item-visibility">
              <input type="checkbox" checked={item.visible !== false} onChange={event => updateFaq(index, 'visible', event.target.checked)} />
              Show this question
            </label>
          </section>
        ))}

        {!faqs.length && <div className="studio-empty"><h3>No FAQ questions yet</h3><p>Add a question to start building the FAQ section.</p></div>}
        {error && <p className="auth-error show" role="alert">{error}</p>}
        {notice && <p className="studio-toast" role="status">{notice}</p>}
        <div className="content-save-row admin-floating-save">
          <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save FAQ'}</button>
        </div>
      </form>
    </div>
  );
};

export default AdminFaq;
