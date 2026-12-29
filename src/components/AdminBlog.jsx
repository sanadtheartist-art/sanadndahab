import React, { useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';

const makeId = prefix => `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
const makePost = () => ({
  id: makeId('post'),
  slug: '',
  title: '',
  titleAr: '',
  excerpt: '',
  excerptAr: '',
  coverImageUrl: '',
  visible: true,
  blocks: [],
});
const makeBlock = type => ({
  id: makeId(type),
  type,
  text: '',
  textAr: '',
  size: 'normal',
  url: '',
  alt: '',
  caption: '',
});
const makeSlug = value => String(value || '').toLowerCase().trim()
  .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

const AdminBlog = () => {
  const [posts, setPosts] = useState([]);
  const [enabled, setEnabled] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [draft, setDraft] = useState(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  useEffect(() => onSnapshot(doc(db, 'settings', 'global'), snapshot => {
    const data = snapshot.exists() ? snapshot.data() : {};
    setPosts(Array.isArray(data.blogPosts) ? data.blogPosts : (siteSettings.blogPosts || []));
    setEnabled(data.blogEnabled ?? siteSettings.blogEnabled ?? true);
    setLoading(false);
  }, loadError => {
    console.error('Failed to load blog posts:', loadError);
    setError(`Could not load blog posts: ${loadError.message}`);
    setLoading(false);
  }), []);

  const persist = async (nextPosts, nextEnabled = enabled) => {
    await setDoc(doc(db, 'settings', 'global'), {
      blogPosts: nextPosts,
      blogEnabled: nextEnabled,
    }, { merge: true });
    setPosts(nextPosts);
    setEnabled(nextEnabled);
  };

  const updateDraft = (key, value) => setDraft(current => ({ ...current, [key]: value }));
  const updateBlock = (index, key, value) => setDraft(current => ({
    ...current,
    blocks: current.blocks.map((block, blockIndex) => blockIndex === index ? { ...block, [key]: value } : block),
  }));

  const moveBlock = (index, direction) => setDraft(current => {
    const target = index + direction;
    if (target < 0 || target >= current.blocks.length) return current;
    const blocks = [...current.blocks];
    [blocks[index], blocks[target]] = [blocks[target], blocks[index]];
    return { ...current, blocks };
  });

  const uploadImage = async (file, blockIndex = null) => {
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const url = await uploadToCloudinary(file);
      if (blockIndex === null) updateDraft('coverImageUrl', url);
      else updateBlock(blockIndex, 'url', url);
      setNotice('Image uploaded. Save the post to publish it.');
    } catch (uploadError) {
      console.error('Blog image upload failed:', uploadError);
      setError(`Image upload failed: ${uploadError.message}`);
    } finally {
      setUploading(false);
    }
  };

  const saveDraft = async event => {
    event.preventDefault();
    if (!draft) return;
    const title = (draft.title || '').trim();
    if (!title && !(draft.titleAr || '').trim()) {
      setError('Add a title in English or Arabic before saving.');
      return;
    }
    const slug = makeSlug(draft.slug || title) || draft.id;
    if (posts.some(post => post.id !== draft.id && (post.slug || makeSlug(post.title)) === slug)) {
      setError('That URL already belongs to another post. Choose a different URL slug.');
      return;
    }
    const cleaned = {
      ...draft,
      slug,
      title,
      titleAr: (draft.titleAr || '').trim(),
      excerpt: (draft.excerpt || '').trim(),
      excerptAr: (draft.excerptAr || '').trim(),
      coverImageUrl: (draft.coverImageUrl || '').trim(),
      visible: draft.visible !== false,
      blocks: (draft.blocks || []).map(block => ({
        ...block,
        text: (block.text || '').trim(),
        textAr: (block.textAr || '').trim(),
        url: (block.url || '').trim(),
        alt: (block.alt || '').trim(),
        caption: (block.caption || '').trim(),
      })).filter(block => block.type === 'text' ? (block.text || block.textAr) : block.type === 'image' || block.type === 'youtube' ? Boolean(block.url) : false),
      updatedAt: Date.now(),
    };
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const next = posts.some(post => post.id === cleaned.id)
        ? posts.map(post => post.id === cleaned.id ? cleaned : post)
        : [cleaned, ...posts];
      await persist(next);
      setDraft(null);
      setNotice('Blog post saved.');
    } catch (saveError) {
      console.error('Failed to save blog post:', saveError);
      setError(`Save failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const togglePublished = async post => {
    const next = posts.map(item => item.id === post.id ? { ...item, visible: item.visible === false } : item);
    setSaving(true);
    try {
      await persist(next);
      setNotice(post.visible === false ? 'Post published.' : 'Post moved to draft.');
      setError('');
    } catch (saveError) {
      setError(`Update failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const removePost = async post => {
    if (!window.confirm(`Delete “${post.title || post.titleAr || 'Untitled post'}”? This cannot be undone.`)) return;
    const next = posts.filter(item => item.id !== post.id);
    setSaving(true);
    try {
      await persist(next);
      setNotice('Post deleted.');
      setError('');
    } catch (saveError) {
      setError(`Delete failed: ${saveError.message}`);
    } finally {
      setSaving(false);
    }
  };

  const setEnabledAndSave = async value => {
    setEnabled(value);
    try {
      await persist(posts, value);
      setNotice(value ? 'Blog is visible on the site.' : 'Blog is hidden from the site.');
    } catch (saveError) {
      setEnabled(!value);
      setError(`Update failed: ${saveError.message}`);
    }
  };

  if (loading) return <p className="panel-desc">Loading blog posts…</p>;

  if (draft) {
    return (
      <div className="studio-section admin-blog-manager">
        <div className="studio-page-head">
          <div>
            <h2 className="studio-page-title">{posts.some(post => post.id === draft.id) ? 'Edit blog post' : 'New blog post'}</h2>
            <p className="studio-page-desc">Build a post from ordered text, image, and YouTube blocks.</p>
          </div>
          <button type="button" className="btn btn-ghost" onClick={() => { setDraft(null); setError(''); }}>← All posts</button>
        </div>
        <form onSubmit={saveDraft} className="admin-blog-editor">
          <section className="card admin-blog-card">
            <div className="studio-grid-2">
              <label className="field"><span>Title (English)</span><input value={draft.title || ''} onChange={event => updateDraft('title', event.target.value)} /></label>
              <label className="field"><span>Title (Arabic)</span><input dir="rtl" value={draft.titleAr || ''} onChange={event => updateDraft('titleAr', event.target.value)} /></label>
            </div>
            <label className="field"><span>Page URL slug</span><input value={draft.slug || ''} onChange={event => updateDraft('slug', makeSlug(event.target.value))} placeholder="painting-in-dahab" /></label>
            <div className="studio-grid-2">
              <label className="field"><span>Short intro (English)</span><textarea rows={3} value={draft.excerpt || ''} onChange={event => updateDraft('excerpt', event.target.value)} /></label>
              <label className="field"><span>Short intro (Arabic)</span><textarea rows={3} dir="rtl" value={draft.excerptAr || ''} onChange={event => updateDraft('excerptAr', event.target.value)} /></label>
            </div>
            <label className="field"><span>Cover image URL</span><input type="url" value={draft.coverImageUrl || ''} onChange={event => updateDraft('coverImageUrl', event.target.value)} placeholder="https://…" /></label>
            <label className="btn btn-ghost admin-blog-upload">
              {uploading ? 'Uploading…' : '↑ Upload cover image'}
              <input type="file" accept="image/*" disabled={uploading} onChange={event => uploadImage(event.target.files?.[0])} />
            </label>
            <label className="content-check"><input type="checkbox" checked={draft.visible !== false} onChange={event => updateDraft('visible', event.target.checked)} /> Publish this post on the site</label>
          </section>

          <div className="studio-page-head admin-blog-block-heading">
            <div><h3 className="studio-page-title">Post content</h3><p className="studio-page-desc">Blocks appear in this order on the article page.</p></div>
            <div className="admin-blog-add-actions">
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateDraft('blocks', [...draft.blocks, makeBlock('text')])}>+ Text</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateDraft('blocks', [...draft.blocks, makeBlock('image')])}>+ Image</button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => updateDraft('blocks', [...draft.blocks, makeBlock('youtube')])}>+ YouTube</button>
            </div>
          </div>

          {(draft.blocks || []).map((block, index) => (
            <section className="card admin-blog-card admin-blog-block" key={block.id || index}>
              <div className="faq-admin-head">
                <strong>{block.type === 'text' ? 'Text block' : block.type === 'image' ? 'Image block' : 'YouTube block'} {index + 1}</strong>
                <div className="faq-admin-actions">
                  <button type="button" className="btn btn-ghost btn-sm" disabled={index === 0} onClick={() => moveBlock(index, -1)} aria-label={`Move block ${index + 1} up`}>↑</button>
                  <button type="button" className="btn btn-ghost btn-sm" disabled={index === draft.blocks.length - 1} onClick={() => moveBlock(index, 1)} aria-label={`Move block ${index + 1} down`}>↓</button>
                  <button type="button" className="btn btn-danger btn-sm" onClick={() => updateDraft('blocks', draft.blocks.filter((_, blockIndex) => blockIndex !== index))}>Remove</button>
                </div>
              </div>
              {block.type === 'text' && (
                <>
                  <label className="field"><span>Text size</span><select value={block.size || 'normal'} onChange={event => updateBlock(index, 'size', event.target.value)}><option value="small">Small</option><option value="normal">Normal</option><option value="large">Large</option><option value="heading">Section heading</option></select></label>
                  <div className="studio-grid-2">
                    <label className="field"><span>Text (English)</span><textarea rows={6} value={block.text || ''} onChange={event => updateBlock(index, 'text', event.target.value)} /></label>
                    <label className="field"><span>Text (Arabic)</span><textarea rows={6} dir="rtl" value={block.textAr || ''} onChange={event => updateBlock(index, 'textAr', event.target.value)} /></label>
                  </div>
                </>
              )}
              {block.type === 'image' && (
                <>
                  <label className="field"><span>Image URL</span><input type="url" value={block.url || ''} onChange={event => updateBlock(index, 'url', event.target.value)} placeholder="https://…" /></label>
                  <label className="btn btn-ghost admin-blog-upload">{uploading ? 'Uploading…' : '↑ Upload image'}<input type="file" accept="image/*" disabled={uploading} onChange={event => uploadImage(event.target.files?.[0], index)} /></label>
                  <div className="studio-grid-2">
                    <label className="field"><span>Image description (alt text)</span><input value={block.alt || ''} onChange={event => updateBlock(index, 'alt', event.target.value)} /></label>
                    <label className="field"><span>Caption (optional)</span><input value={block.caption || ''} onChange={event => updateBlock(index, 'caption', event.target.value)} /></label>
                  </div>
                </>
              )}
              {block.type === 'youtube' && (
                <>
                  <label className="field"><span>YouTube link</span><input type="url" value={block.url || ''} onChange={event => updateBlock(index, 'url', event.target.value)} placeholder="https://www.youtube.com/watch?v=…" /></label>
                  <label className="field"><span>Caption (optional)</span><input value={block.caption || ''} onChange={event => updateBlock(index, 'caption', event.target.value)} /></label>
                  <p className="panel-desc">Paste a regular YouTube video or youtu.be link. It will be embedded on the post page.</p>
                </>
              )}
            </section>
          ))}
          {!draft.blocks.length && <div className="studio-empty"><h3>No content blocks yet</h3><p>Add text, images, or YouTube videos to build this article.</p></div>}
          {error && <p className="auth-error show" role="alert">{error}</p>}
          <div className="content-save-row admin-floating-save">
            <button type="button" className="btn btn-ghost" onClick={() => setDraft(null)} disabled={saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={saving || uploading}>{saving ? 'Saving…' : 'Save post'}</button>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="studio-section admin-blog-manager">
      <div className="studio-page-head">
        <div><h2 className="studio-page-title">Blog</h2><p className="studio-page-desc">Create article pages from text, photos, and YouTube videos.</p></div>
        <button type="button" className="btn btn-primary" onClick={() => setDraft(makePost())}>+ New post</button>
      </div>
      <section className="card admin-blog-card">
        <label className="content-check"><input type="checkbox" checked={enabled} onChange={event => setEnabledAndSave(event.target.checked)} /> Show blog pages on the site</label>
      </section>
      {error && <p className="auth-error show" role="alert">{error}</p>}
      {notice && <p className="studio-toast" role="status">{notice}</p>}
      {posts.length ? <div className="admin-blog-list">{posts.map(post => (
        <article className="card admin-blog-post-row" key={post.id}>
          {post.coverImageUrl && <img src={post.coverImageUrl} alt={post.title || 'Blog cover'} loading="lazy" />}
          <div className="admin-blog-post-copy"><strong>{post.title || post.titleAr || 'Untitled post'}</strong><span>{post.slug ? `/blog/${post.slug}` : '/blog'}</span><small>{post.blocks?.length || 0} content blocks · {post.visible === false ? 'Draft' : 'Published'}</small></div>
          <div className="faq-admin-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setDraft({ ...makePost(), ...post, blocks: post.blocks || [] })}>Edit</button>
            <button type="button" className="btn btn-ghost btn-sm" disabled={saving} onClick={() => togglePublished(post)}>{post.visible === false ? 'Publish' : 'Unpublish'}</button>
            <button type="button" className="btn btn-danger btn-sm" disabled={saving} onClick={() => removePost(post)}>Delete</button>
          </div>
        </article>
      ))}</div> : <div className="studio-empty"><h3>No blog posts yet</h3><p>Add your first article to create a shareable blog page.</p></div>}
    </div>
  );
};

export default AdminBlog;
