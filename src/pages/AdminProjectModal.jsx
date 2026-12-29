import React, { useState, useEffect } from 'react';
import { doc, addDoc, updateDoc, collection } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { uploadToCloudinary } from '../lib/cloudinary';

const AdminProjectModal = ({ project, onClose, onSave }) => {
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    titleAr: '',
    slug: '',
    serviceCategory: '',
    category: '',
    categoryAr: '',
    location: '',
    locationAr: '',
    year: '',
    client: '',
    dimensions: '',
    timeTaken: '',
    beforeImageUrl: '',
    afterImageUrl: '',
    description: '',
    descriptionAr: '',
    status: 'published',
    featured: false,
    thumbnailUrl: '',
    mediaUrls: []
  });

  useEffect(() => {
    if (project) {
      setFormData({
        title: project.title || '',
        titleAr: project.titleAr || '',
        slug: project.slug || '',
        serviceCategory: project.serviceCategory || '',
        category: project.category || '',
        categoryAr: project.categoryAr || '',
        location: project.location || '',
        locationAr: project.locationAr || '',
        year: project.year || '',
        client: project.client || '',
        dimensions: project.dimensions || '',
        timeTaken: project.timeTaken || '',
        beforeImageUrl: project.beforeImageUrl || '',
        afterImageUrl: project.afterImageUrl || '',
        description: project.description || '',
        descriptionAr: project.descriptionAr || '',
        status: project.status || 'published',
        featured: !!project.featured,
        thumbnailUrl: project.thumbnailUrl || '',
        mediaUrls: project.mediaUrls || []
      });
    }
  }, [project]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleMediaChange = (index, field, value) => {
    const newMedia = [...formData.mediaUrls];
    newMedia[index] = { ...newMedia[index], [field]: value };
    setFormData(prev => ({ ...prev, mediaUrls: newMedia }));
  };

  const addMediaBlock = () => {
    setFormData(prev => ({
      ...prev,
      mediaUrls: [...prev.mediaUrls, { type: 'media', content: '', contentAr: '' }]
    }));
  };

  const removeMediaBlock = (index) => {
    setFormData(prev => ({
      ...prev,
      mediaUrls: prev.mediaUrls.filter((_, i) => i !== index)
    }));
  };

  const handleFileUpload = async (e, field, index = null) => {
    const file = e.target.files[0];
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadToCloudinary(file);

      if (index !== null) {
        handleMediaChange(index, field, url);
      } else {
        setFormData(prev => ({ ...prev, [field]: url }));
      }
    } catch (err) {
      console.error(err);
      alert('Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleUrlUpload = async (field, index = null) => {
    const url = prompt('Enter image URL to fetch and upload to Cloudinary:');
    if (!url) return;

    if (url.includes('youtube.com') || url.includes('youtu.be')) {
      alert('Please add YouTube links as "Embed Code" or "Text" blocks, they cannot be uploaded to Cloudinary as images.');
      return;
    }

    setUploading(true);
    try {
      const cloudinaryUrl = await uploadToCloudinary(url);
      
      if (index !== null) {
        handleMediaChange(index, field, cloudinaryUrl);
      } else {
        setFormData(prev => ({ ...prev, [field]: cloudinaryUrl }));
      }
    } catch (err) {
      console.error(err);
      alert('URL Upload failed');
    } finally {
      setUploading(false);
    }
  };

  const handleSyncToCloudinary = async (field, index = null) => {
    let currentUrl;
    if (index !== null) {
      currentUrl = formData.mediaUrls[index][field];
    } else {
      currentUrl = formData[field];
    }

    if (!currentUrl) {
      alert("No URL to sync!");
      return;
    }

    if (currentUrl.includes('cloudinary.com') || currentUrl.includes('youtube.com') || currentUrl.includes('youtu.be')) {
      alert("This URL is already on Cloudinary, is a YouTube video, or is invalid.");
      return;
    }

    setUploading(true);
    try {
      const cloudinaryUrl = await uploadToCloudinary(currentUrl);
      
      if (index !== null) {
        handleMediaChange(index, field, cloudinaryUrl);
      } else {
        setFormData(prev => ({ ...prev, [field]: cloudinaryUrl }));
      }
      alert('Successfully synced to Cloudinary!');
    } catch (err) {
      console.error(err);
      alert('Sync failed. See console.');
    } finally {
      setUploading(false);
    }
  };

  const handleSyncAll = async () => {
    setUploading(true);
    try {
      const updates = {};
      let needsUpdate = false;

      const checkAndUpload = async (url) => {
        if (!url || typeof url !== 'string') return url;
        if (url.includes('cloudinary.com') || url.includes('youtube.com') || url.includes('youtu.be')) return url;
        try {
          return await uploadToCloudinary(url);
        } catch (e) {
          console.error("Failed to sync:", url, e);
          return url;
        }
      };

      if (formData.thumbnailUrl) {
        const newThumb = await checkAndUpload(formData.thumbnailUrl);
        if (newThumb !== formData.thumbnailUrl) {
          updates.thumbnailUrl = newThumb;
          needsUpdate = true;
        }
      }

      if (formData.mediaUrls && formData.mediaUrls.length > 0) {
        const newMediaUrls = [];
        for (const block of formData.mediaUrls) {
          if (block.type === 'media' && block.content) {
            const newUrl = await checkAndUpload(block.content);
            if (newUrl !== block.content) needsUpdate = true;
            newMediaUrls.push({ ...block, content: newUrl });
          } else {
            newMediaUrls.push(block);
          }
        }
        if (updates.mediaUrls || newMediaUrls.some((b, i) => b.content !== formData.mediaUrls[i].content)) {
          updates.mediaUrls = newMediaUrls;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        setFormData(prev => ({ ...prev, ...updates }));
        alert('Successfully synced all project images to Cloudinary!');
      } else {
        alert('All images are already on Cloudinary or are not syncable.');
      }
    } catch (err) {
      console.error(err);
      alert('Sync All failed. See console.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setSaveError('');
    try {
      if (project?.id) {
        await updateDoc(doc(db, "projects", project.id), formData);
      } else {
        await addDoc(collection(db, "projects"), {
          ...formData,
          createdAt: new Date()
        });
      }
      onSave();
    } catch (err) {
      console.error("Error saving project:", err);
      setSaveError(`Failed to save project: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay active">
      <div className="modal">
        <div className="modal-header">
          <h3>{project ? 'Edit Project' : 'New Project'}</h3>
          <button onClick={onClose} className="modal-close" disabled={uploading || saving}>✕</button>
        </div>

        <form className="project-editor-form" onSubmit={handleSubmit}>
          <div className="row-2">
            <div className="field">
              <label>Project title</label>
              <input type="text" name="title" value={formData.title} onChange={handleChange} required />
            </div>
            <div className="field">
              <label>Location (optional)</label>
              <input type="text" name="location" value={formData.location} onChange={handleChange} />
            </div>
          </div>

          <div className="field">
            <label>Short description (optional)</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows="3" />
          </div>

          <div className="field project-cover-field">
            <label>Cover photo</label>
            <div className="project-cover-upload">
              {formData.thumbnailUrl ? (
                <img src={formData.thumbnailUrl} alt="Project cover preview" onError={event => { event.currentTarget.style.display = 'none'; }} />
              ) : (
                <div className="project-cover-empty">Choose one photo to show this project in your gallery.</div>
              )}
              <label className={`btn btn-ghost ${uploading ? 'disabled' : ''}`}>
                {uploading ? 'Uploading…' : 'Upload cover photo'}
                <input type="file" accept="image/*" disabled={uploading} onChange={event => handleFileUpload(event, 'thumbnailUrl')} />
              </label>
            </div>
          </div>

          <details className="advanced-project-details">
            <summary>More details, Arabic text and gallery</summary>
            <div className="advanced-project-content">
              <div className="row-2">
                <div className="field">
                  <label>Title (Egyptian Arabic)</label>
                  <input type="text" name="titleAr" value={formData.titleAr} onChange={handleChange} dir="rtl" />
                </div>
                <div className="field">
                  <label>Location (Egyptian Arabic)</label>
                  <input type="text" name="locationAr" value={formData.locationAr} onChange={handleChange} dir="rtl" />
                </div>
                <div className="field">
                  <label>Category</label>
                  <input type="text" name="category" value={formData.category} onChange={handleChange} />
                </div>
                <div className="field">
                  <label>Category (Egyptian Arabic)</label>
                  <input type="text" name="categoryAr" value={formData.categoryAr} onChange={handleChange} dir="rtl" />
                </div>
                <div className="field">
                  <label>Year</label>
                  <input type="text" name="year" value={formData.year} onChange={handleChange} />
                </div>
                <div className="field">
                  <label>Client (optional)</label>
                  <input type="text" name="client" value={formData.client} onChange={handleChange} />
                </div>
                <div className="field">
                  <label>Dimensions (optional)</label>
                  <input type="text" name="dimensions" value={formData.dimensions} onChange={handleChange} />
                </div>
                <div className="field">
                  <label>Service filter</label>
                  <select name="serviceCategory" value={formData.serviceCategory} onChange={handleChange}>
                    <option value="">Auto-detect</option>
                    <option value="underwater">Underwater &amp; marine life</option>
                    <option value="bedouin">Bedouin &amp; bohemian decor</option>
                    <option value="graffiti">Graffiti &amp; calligraphy</option>
                    <option value="facade">Large facade painting</option>
                  </select>
                </div>
                <div className="field">
                  <label>URL slug (optional)</label>
                  <input type="text" name="slug" value={formData.slug} onChange={handleChange} placeholder="e.g. dolphin-girl" />
                </div>
                <div className="field">
                  <label>Time taken (optional)</label>
                  <input type="text" name="timeTaken" value={formData.timeTaken} onChange={handleChange} placeholder="e.g. 4 days" />
                </div>
                <div className="field">
                  <label>Before photo URL (optional)</label>
                  <input type="url" name="beforeImageUrl" value={formData.beforeImageUrl} onChange={handleChange} placeholder="https://…" />
                </div>
                <div className="field">
                  <label>After photo URL (optional)</label>
                  <input type="url" name="afterImageUrl" value={formData.afterImageUrl} onChange={handleChange} placeholder="https://…" />
                </div>
              </div>

              <div className="field">
                <label>Description (Egyptian Arabic)</label>
                <textarea name="descriptionAr" value={formData.descriptionAr} onChange={handleChange} rows="3" dir="rtl" />
              </div>

              <div className="field">
                <label>Cover photo URL (optional)</label>
                <div className="advanced-image-url">
                  <input type="url" name="thumbnailUrl" value={formData.thumbnailUrl} onChange={handleChange} placeholder="https://…" />
                  <button type="button" className="btn btn-outline" onClick={() => handleUrlUpload('thumbnailUrl')} disabled={uploading}>Upload URL</button>
                  <button type="button" className="btn btn-outline" onClick={() => handleSyncToCloudinary('thumbnailUrl')} disabled={uploading || !formData.thumbnailUrl}>Sync</button>
                </div>
              </div>

              <div className="row-2 project-status-fields">
                <label className="content-check">
                  Project status
                  <select name="status" value={formData.status} onChange={handleChange}>
                    <option value="published">Published</option>
                    <option value="draft">Draft</option>
                  </select>
                </label>
                <label className="content-check">
                  <input
                    type="checkbox"
                    name="featured"
                    checked={formData.featured}
                    onChange={event => setFormData(previous => ({ ...previous, featured: event.target.checked }))}
                  />
                  Feature this project
                </label>
              </div>

              <div className="project-gallery-editor">
                <div className="card-title">Extra gallery content</div>
                <p className="panel-desc">Optional photos, videos or story blocks for the project page.</p>
                <div className="project-media-list">
                  {formData.mediaUrls.map((block, index) => (
                    <div key={index} className="project-media-editor">
                      <select value={block.type} onChange={event => handleMediaChange(index, 'type', event.target.value)}>
                        <option value="media">Photo or video</option>
                        <option value="text">Story text</option>
                        <option value="embed">Embed code</option>
                      </select>
                      {block.type === 'media' ? (
                        <div className="project-media-inputs">
                          <input type="url" value={block.content} onChange={event => handleMediaChange(index, 'content', event.target.value)} placeholder="Media URL" />
                          <label className="btn btn-ghost">
                            {uploading ? 'Uploading…' : 'Upload file'}
                            <input type="file" accept="image/*,video/*" disabled={uploading} onChange={event => handleFileUpload(event, 'content', index)} />
                          </label>
                          <button type="button" className="btn btn-outline" onClick={() => handleUrlUpload('content', index)} disabled={uploading}>Upload URL</button>
                        </div>
                      ) : (
                        <div className="project-media-text">
                          <textarea value={block.content} onChange={event => handleMediaChange(index, 'content', event.target.value)} placeholder={block.type === 'text' ? 'Story text (English)' : 'Embed code'} rows={3} />
                          {block.type === 'text' && (
                            <textarea value={block.contentAr || ''} onChange={event => handleMediaChange(index, 'contentAr', event.target.value)} placeholder="Story text (Egyptian Arabic)" rows={3} dir="rtl" />
                          )}
                        </div>
                      )}
                      <button type="button" onClick={() => removeMediaBlock(index)} className="btn-icon" aria-label="Remove gallery item">✕</button>
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addMediaBlock} className="btn-add">+ Add photo, video or story</button>
                <button type="button" onClick={handleSyncAll} className="btn btn-outline project-sync-all" disabled={uploading}>
                  {uploading ? 'Syncing…' : 'Sync existing images'}
                </button>
              </div>
            </div>
          </details>

          {saveError && <p className="auth-error show" role="alert">{saveError}</p>}
          <div className="admin-modal-actions">
            <button type="button" onClick={onClose} className="btn btn-ghost" disabled={uploading || saving}>Cancel</button>
            <button type="submit" className="btn btn-primary" disabled={uploading || saving}>
              {uploading ? 'Uploading…' : saving ? 'Saving…' : 'Save Project'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AdminProjectModal;
