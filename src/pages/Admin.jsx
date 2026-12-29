import React, { useState, useEffect } from 'react';
import { collection, getDocs, doc, deleteDoc, updateDoc, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { auth } from '../lib/firebase-auth';
import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from 'firebase/auth';
import AdminProjectModal from './AdminProjectModal';
import AdminMessages from '../components/AdminMessages';
import MediaLibrary from '../components/MediaLibrary';
import AdminSettings from '../components/AdminSettings';
import AdminContent from '../components/AdminContent';
import AdminArtworks from '../components/AdminArtworks';
import AdminMeetups from '../components/AdminMeetups';
import AdminFaq from '../components/AdminFaq';
import AdminBlog from '../components/AdminBlog';
import { uploadToCloudinary } from '../lib/cloudinary';
import { siteSettings } from '../config/siteSettings';
import '../admin.css';
import '../admin-studio.css';

const isUpcomingMeetup = item => {
  if (!item?.date) return true;
  const end = new Date(`${item.date}T23:59:59`);
  return !Number.isNaN(end.getTime()) && end >= new Date();
};

const Admin = () => {
  const [user, setUser] = useState(null);
  const [loadingAuth, setLoadingAuth] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const [projects, setProjects] = useState([]);
  const [loadingData, setLoadingData] = useState(false);
  const [projectSearch, setProjectSearch] = useState('');

  const [messages, setMessages] = useState([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [syncingProjects, setSyncingProjects] = useState({});
  const [rebuilding, setRebuilding] = useState(false);

  const [globalSettings, setGlobalSettings] = useState({ artworks: [], meetups: [], blogPosts: [] });

  const [currentTab, setCurrentTab] = useState('dashboard');
  const [editingProject, setEditingProject] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [newArtSignal, setNewArtSignal] = useState(0);
  const [newMeetupSignal, setNewMeetupSignal] = useState(0);

  useEffect(() => {
    let robotsMeta = document.querySelector('meta[name="robots"]');
    const createdMeta = !robotsMeta;
    const prevContent = robotsMeta?.content || '';
    if (!robotsMeta) {
      robotsMeta = document.createElement('meta');
      robotsMeta.name = 'robots';
      document.head.appendChild(robotsMeta);
    }
    robotsMeta.content = 'noindex, nofollow';

    return () => {
      if (createdMeta) {
        robotsMeta?.remove();
      } else if (robotsMeta) {
        robotsMeta.content = prevContent || 'index, follow, max-image-preview:large';
      }
    };
  }, []);

  useEffect(() => {
    let unsubscribeMessages = () => {};
    let unsubscribeSettings = () => {};
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoadingAuth(false);
      if (currentUser) {
        fetchData();

        setLoadingMessages(true);
        const q = query(collection(db, 'messages'), orderBy('createdAt', 'desc'));
        unsubscribeMessages = onSnapshot(q, (snapshot) => {
          const items = [];
          snapshot.forEach(itemDoc => items.push({ id: itemDoc.id, ...itemDoc.data() }));
          setMessages(items);
          setLoadingMessages(false);
        }, (err) => {
          console.error('Failed to sync messages:', err);
          setLoadingMessages(false);
        });

        unsubscribeSettings = onSnapshot(doc(db, 'settings', 'global'), (snap) => {
          const data = snap.exists() ? snap.data() : {};
          setGlobalSettings({
            artworks: Array.isArray(data.artworks) ? data.artworks : (siteSettings.artworks || []),
            meetups: Array.isArray(data.meetups) ? data.meetups : (siteSettings.meetups || []),
          blogPosts: Array.isArray(data.blogPosts) ? data.blogPosts : (siteSettings.blogPosts || []),
          });
        }, (err) => {
          console.error('Failed to sync settings:', err);
        });
      } else {
        setMessages([]);
        unsubscribeMessages();
        unsubscribeSettings();
      }
    });
    return () => {
      unsubscribe();
      unsubscribeMessages();
      unsubscribeSettings();
    };
  }, []);

  const fetchData = async () => {
    setLoadingData(true);
    try {
      const snapshot = await getDocs(collection(db, 'projects'));
      const items = [];
      snapshot.forEach(itemDoc => items.push({ id: itemDoc.id, ...itemDoc.data() }));

      items.sort((a, b) => {
        const orderA = a.sortOrder !== undefined ? a.sortOrder : 9999;
        const orderB = b.sortOrder !== undefined ? b.sortOrder : 9999;
        if (orderA !== orderB) return orderA - orderB;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setProjects(items);
    } catch (err) {
      console.error(err);
    } finally {
      setLoadingData(false);
    }
  };

  const moveProject = async (index, direction) => {
    if (direction === -1 && index === 0) return;
    if (direction === 1 && index === projects.length - 1) return;

    const newProjects = [...projects];
    const targetIndex = index + direction;
    const temp = newProjects[index];
    newProjects[index] = newProjects[targetIndex];
    newProjects[targetIndex] = temp;

    setProjects(newProjects);

    try {
      await Promise.all(newProjects.map((p, i) => updateDoc(doc(db, 'projects', p.id), { sortOrder: i })));
    } catch (err) {
      console.error(err);
      alert('Failed to reorder projects');
      fetchData();
    }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Invalid email or password.');
    }
  };

  const handleLogout = () => signOut(auth);

  const handleRebuild = async () => {
    if (!auth.currentUser) return;
    setRebuilding(true);
    try {
      const idToken = await auth.currentUser.getIdToken();
      const res = await fetch('/api/rebuild', {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.error || res.statusText);
      alert('Site rebuild triggered! Your updated static HTML pages will be live in about a minute.');
    } catch (err) {
      alert(`Could not trigger rebuild: ${err.message}`);
    } finally {
      setRebuilding(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this project? This cannot be undone.')) return;
    try {
      await deleteDoc(doc(db, 'projects', id));
      fetchData();
    } catch (err) {
      console.error(err);
      alert('Failed to delete project');
    }
  };

  const openNewProject = () => {
    setEditingProject(null);
    setIsModalOpen(true);
  };

  const openEditProject = (p) => {
    setEditingProject(p);
    setIsModalOpen(true);
  };

  const handleModalSave = () => {
    setIsModalOpen(false);
    fetchData();
  };

  const quickSyncProject = async (p) => {
    setSyncingProjects(prev => ({ ...prev, [p.id]: true }));
    try {
      const updates = {};
      let needsUpdate = false;

      const checkAndUpload = async (url) => {
        if (!url || typeof url !== 'string') return url;
        if (url.includes('cloudinary.com') || url.includes('youtube.com') || url.includes('youtu.be')) return url;
        try {
          return await uploadToCloudinary(url);
        } catch (e) {
          console.error('Failed to sync:', url, e);
          return url;
        }
      };

      if (p.thumbnailUrl) {
        const newThumb = await checkAndUpload(p.thumbnailUrl);
        if (newThumb !== p.thumbnailUrl) {
          updates.thumbnailUrl = newThumb;
          needsUpdate = true;
        }
      }

      if (p.mediaUrls && p.mediaUrls.length > 0) {
        const newMediaUrls = [];
        for (const block of p.mediaUrls) {
          if (block.type === 'media' && block.content) {
            const newUrl = await checkAndUpload(block.content);
            if (newUrl !== block.content) needsUpdate = true;
            newMediaUrls.push({ ...block, content: newUrl });
          } else {
            newMediaUrls.push(block);
          }
        }
        if (updates.mediaUrls || newMediaUrls.some((b, i) => b.content !== p.mediaUrls[i].content)) {
          updates.mediaUrls = newMediaUrls;
          needsUpdate = true;
        }
      }

      if (needsUpdate) {
        await updateDoc(doc(db, 'projects', p.id), updates);
        fetchData();
      }
    } catch (err) {
      console.error(err);
      alert('Sync failed. See console.');
    } finally {
      setSyncingProjects(prev => ({ ...prev, [p.id]: false }));
    }
  };

  const isProjectSynced = (p) => {
    const isUrlSynced = (url) => {
      if (!url || typeof url !== 'string') return true;
      return url.includes('cloudinary.com') || url.includes('youtube.com') || url.includes('youtu.be');
    };
    if (!isUrlSynced(p.thumbnailUrl)) return false;
    if (p.mediaUrls && Array.isArray(p.mediaUrls)) {
      for (const block of p.mediaUrls) {
        if (block.type === 'media' && !isUrlSynced(block.content)) return false;
      }
    }
    return true;
  };

  if (loadingAuth) {
    return (
      <div className="admin-theme studio-shell" dir="ltr" lang="en" style={{ display: 'grid', placeItems: 'center', minHeight: '100dvh' }}>
        Loading Studio…
      </div>
    );
  }

  if (!user) {
    return (
      <div className="admin-theme" dir="ltr" lang="en">
        <div id="auth-screen">
          <form onSubmit={handleLogin} className="auth-box">
            <h1>Portfolio Studio</h1>
            <p>Sign in with your Firebase admin account to upload photos and edit the site.</p>
            {error && <p className="auth-error show">{error}</p>}
            <div className="field">
              <label>Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@email.com" required />
            </div>
            <div className="field">
              <label>Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} placeholder="••••••••" required />
            </div>
            <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: '8px' }}>Sign In</button>
          </form>
        </div>
      </div>
    );
  }

  const unreadCount = messages.filter(m => !m.read).length;
  const availableArtCount = globalSettings.artworks.filter(a => a.visible !== false && !a.sold).length;
  const upcomingMeetupCount = globalSettings.meetups.filter(m => m.visible !== false && isUpcomingMeetup(m)).length;
  const publishedBlogCount = globalSettings.blogPosts.filter(post => post.visible !== false).length;
  const publishedProjectsCount = projects.filter(p => p.status !== 'draft').length;

  const filteredProjects = projects.filter(p => {
    if (!projectSearch.trim()) return true;
    const q = projectSearch.toLowerCase();
    return (
      (p.title || '').toLowerCase().includes(q) ||
      (p.location || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  const navTabs = [
    { id: 'dashboard', label: 'Overview', icon: '◆' },
    { id: 'portfolio', label: 'Murals', icon: '☰', badge: publishedProjectsCount || null },
    { id: 'artworks', label: 'Paintings', icon: '◈', badge: availableArtCount || null },
    { id: 'meetups', label: 'Meetups', icon: '✳', badge: upcomingMeetupCount || null },
    { id: 'blog', label: 'Blog', icon: '✎', badge: publishedBlogCount || null },
    { id: 'faq', label: 'FAQ', icon: '?', badge: null },
    { id: 'messages', label: 'Inbox', icon: '✉', badge: unreadCount || null },
    { id: 'settings', label: 'Site Images', icon: '⚙' },
    { id: 'content', label: 'Links & Greeting', icon: '↗' },
    { id: 'media', label: 'Media Library', icon: '▦' },
  ];

  const jumpAddPainting = () => {
    setCurrentTab('artworks');
    setNewArtSignal(n => n + 1);
  };

  const jumpAddMeetup = () => {
    setCurrentTab('meetups');
    setNewMeetupSignal(n => n + 1);
  };

  return (
    <div className="admin-theme studio-shell" dir="ltr" lang="en">
      <header className="studio-header">
        <div className="studio-header-top">
          <button type="button" className="studio-brand" onClick={() => setCurrentTab('dashboard')}>
            <div className="studio-brand-mark" aria-hidden="true">✳</div>
            <div>
              <strong>Portfolio Studio</strong>
              <span>Sanad · Dahab</span>
            </div>
          </button>

          <div className="studio-header-actions">
            <button type="button" className="studio-header-link" onClick={handleRebuild} disabled={rebuilding} style={{ background: 'transparent', cursor: 'pointer' }}>
              <span>{rebuilding ? 'Rebuilding…' : 'Rebuild HTML'}</span>
            </button>
            <a className="studio-header-link" href="/" target="_blank" rel="noopener noreferrer">
              <span>Live Site</span> ↗
            </a>
            <button type="button" className="btn-logout" onClick={handleLogout}>Sign Out</button>
          </div>
        </div>

        <div className="studio-nav-wrap">
          <nav className="studio-nav" aria-label="Studio navigation">
            {navTabs.map(tab => (
              <button
                key={tab.id}
                type="button"
                className={`studio-tab ${currentTab === tab.id ? 'is-active' : ''}`}
                onClick={() => setCurrentTab(tab.id)}
              >
                <span aria-hidden="true">{tab.icon}</span>
                {tab.label}
                {tab.badge != null && <span className="studio-tab-badge">{tab.badge}</span>}
              </button>
            ))}
          </nav>
        </div>
      </header>

      <main className="studio-workspace">
        {currentTab === 'dashboard' && (
          <div>
            <div className="studio-page-head">
              <div>
                <h1 className="studio-page-title">Welcome back, Sanad</h1>
                <p className="studio-page-desc">Jump straight into murals, paintings, meetups, or messages — everything is separated into clean pages.</p>
              </div>
            </div>

            <div className="studio-stats-grid">
              <button type="button" className="studio-stat-card" onClick={() => setCurrentTab('portfolio')}>
                <span className="studio-stat-num">{publishedProjectsCount}</span>
                <span className="studio-stat-label">Published Murals</span>
                <span className="studio-stat-sub">Open Murals →</span>
              </button>
              <button type="button" className="studio-stat-card" onClick={() => setCurrentTab('artworks')}>
                <span className="studio-stat-num">{availableArtCount}</span>
                <span className="studio-stat-label">Available Paintings</span>
                <span className="studio-stat-sub">Open Paintings →</span>
              </button>
              <button type="button" className="studio-stat-card" onClick={() => setCurrentTab('meetups')}>
                <span className="studio-stat-num">{upcomingMeetupCount}</span>
                <span className="studio-stat-label">Upcoming Meetups</span>
                <span className="studio-stat-sub">Open Meetups →</span>
              </button>
              <button type="button" className="studio-stat-card" onClick={() => setCurrentTab('blog')}>
                <span className="studio-stat-num">{publishedBlogCount}</span>
                <span className="studio-stat-label">Published Blog Posts</span>
                <span className="studio-stat-sub">Open Blog →</span>
              </button>
              <button type="button" className="studio-stat-card" onClick={() => setCurrentTab('messages')}>
                <span className="studio-stat-num">{unreadCount}</span>
                <span className="studio-stat-label">Unread Messages</span>
                <span className="studio-stat-sub">Open Inbox →</span>
              </button>
            </div>

            <div className="studio-quick-grid">
              <button type="button" className="studio-quick-tile is-accent" onClick={() => { setCurrentTab('portfolio'); openNewProject(); }}>
                <strong>+ New Mural Project</strong>
                <span>Upload a new wall story to the gallery</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={jumpAddPainting}>
                <strong>+ Add Painting</strong>
                <span>List an original piece in your Art Shop</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={jumpAddMeetup}>
                <strong>+ Add Meetup</strong>
                <span>Schedule a new painting gathering in Dahab</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={() => setCurrentTab('faq')}>
                <strong>FAQ</strong>
                <span>Add and edit common questions for visitors</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={() => setCurrentTab('blog')}>
                <strong>Blog</strong>
                <span>Write article pages with text, photos, and YouTube videos</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={() => setCurrentTab('settings')}>
                <strong>Site Images</strong>
                <span>Swap hero slideshow & about photos</span>
              </button>
              <button type="button" className="studio-quick-tile" onClick={() => setCurrentTab('content')}>
                <strong>Links & Greeting Bar</strong>
                <span>Update WhatsApp, socials & holiday bar</span>
              </button>
              <a className="studio-quick-tile" href="/" target="_blank" rel="noopener noreferrer">
                <strong>Open Live Site ↗</strong>
                <span>Preview your public portfolio in a new tab</span>
              </a>
            </div>
          </div>
        )}

        {currentTab === 'portfolio' && (
          <div>
            <div className="studio-page-head">
              <div>
                <h2 className="studio-page-title">Murals & Projects</h2>
                <p className="studio-page-desc">Reorder, edit, sync media, or publish new wall projects.</p>
              </div>
              <button type="button" className="btn btn-primary" onClick={openNewProject}>+ New Mural</button>
            </div>

            <div className="studio-toolbar">
              <span className="studio-meta-line" style={{ margin: 0, fontWeight: 700 }}>
                {filteredProjects.length} of {projects.length} project{projects.length === 1 ? '' : 's'}
              </span>
              <input
                type="search"
                className="studio-search"
                placeholder="Search murals by title or place..."
                value={projectSearch}
                onChange={e => setProjectSearch(e.target.value)}
              />
            </div>

            {loadingData ? (
              <p style={{ color: 'var(--dim)' }}>Loading projects...</p>
            ) : (
              <div>
                {filteredProjects.map((p) => {
                  const realIndex = projects.findIndex(item => item.id === p.id);
                  return (
                    <div className="project-card" key={p.id}>
                      {p.thumbnailUrl ? (
                        <img src={p.thumbnailUrl} alt="" />
                      ) : (
                        <div style={{ width: '100px', height: '72px', background: 'var(--bg)', borderRadius: '4px', border: '1px solid rgba(0,0,0,0.12)' }} />
                      )}
                      <div>
                        <h4>{p.title || 'Untitled'}</h4>
                        <div className="meta">{p.location || ''} {p.year ? `· ${p.year}` : ''}</div>
                        <div className="tags">
                          {p.featured && <span className="tag featured">Featured</span>}
                          {p.status === 'draft' ? (
                            <span className="tag draft">Draft</span>
                          ) : (
                            <span className="tag">Published</span>
                          )}
                          {p.category && <span className="tag">{p.category}</span>}
                          {isProjectSynced(p) ? (
                            <span className="tag" style={{ background: 'rgba(59, 130, 246, 0.15)', color: '#1d4ed8', borderColor: 'rgba(59, 130, 246, 0.3)' }}>☁ Synced</span>
                          ) : (
                            <span className="tag" style={{ background: 'rgba(245, 158, 11, 0.2)', color: '#92400e', borderColor: 'rgba(245, 158, 11, 0.4)' }}>⚠ Unsynced Media</span>
                          )}
                        </div>
                        {!projectSearch.trim() && (
                          <div className="sort-btns" style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveProject(realIndex, -1)} disabled={realIndex === 0}>↑ Up</button>
                            <button type="button" className="btn btn-ghost btn-sm" onClick={() => moveProject(realIndex, 1)} disabled={realIndex === projects.length - 1}>↓ Down</button>
                          </div>
                        )}
                      </div>
                      <div className="project-actions" style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        {!isProjectSynced(p) && (
                          <button type="button" className="btn btn-outline btn-sm" onClick={() => quickSyncProject(p)} disabled={syncingProjects[p.id]} style={{ borderColor: '#2563eb', color: '#2563eb' }}>
                            {syncingProjects[p.id] ? 'Syncing...' : 'Sync Cloudinary'}
                          </button>
                        )}
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => openEditProject(p)}>Edit</button>
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(p.id)}>Delete</button>
                      </div>
                    </div>
                  );
                })}
                {filteredProjects.length === 0 && (
                  <div className="studio-empty">
                    <div className="studio-empty-icon">☰</div>
                    <h3>No murals found</h3>
                    <p>{projects.length === 0 ? 'Add your first mural project to get started.' : 'Try clearing your search filter.'}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {currentTab === 'artworks' && <AdminArtworks openNewSignal={newArtSignal} />}

        {currentTab === 'meetups' && <AdminMeetups openNewSignal={newMeetupSignal} />}

        {currentTab === 'faq' && <AdminFaq />}

        {currentTab === 'blog' && <AdminBlog />}

        {currentTab === 'messages' && (
          <div className="workspace" style={{ padding: 0 }}>
            <div className="studio-page-head">
              <div>
                <h2 className="studio-page-title">Inbox Messages</h2>
                <p className="studio-page-desc">Replies and inquiries sent from your portfolio contact form.</p>
              </div>
            </div>
            <AdminMessages messages={messages} loading={loadingMessages} />
          </div>
        )}

        {currentTab === 'settings' && (
          <div>
            <div className="studio-page-head">
              <div>
                <h2 className="studio-page-title">Site Images</h2>
                <p className="studio-page-desc">Manage hero slideshow photos and your about section portrait.</p>
              </div>
            </div>
            <AdminSettings />
          </div>
        )}

        {currentTab === 'content' && <AdminContent />}

        {currentTab === 'media' && (
          <div>
            <div className="studio-page-head">
              <div>
                <h2 className="studio-page-title">Media Library</h2>
                <p className="studio-page-desc">Browse uploaded assets across your portfolio.</p>
              </div>
            </div>
            <MediaLibrary />
          </div>
        )}
      </main>

      {isModalOpen && (
        <AdminProjectModal
          project={editingProject}
          onClose={() => setIsModalOpen(false)}
          onSave={handleModalSave}
        />
      )}
    </div>
  );
};

export default Admin;
