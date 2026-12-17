import React, { useState, useEffect } from 'react';
import { Plus, Edit3, Trash2, Eye, CheckCircle2 } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  DataTable,
  PageHeader
} from '../../design-system';
import { authHeaders } from '../../utils/authService';

// ============================================================================
// PAGES VIEW (List + In-Shell 60/40 Create/Edit Form + Sticky Bottom Bar)
// ============================================================================
export const PagesContentView: React.FC<{
  pages: any[];
  onRefresh: () => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ pages, onRefresh, onToast }) => {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [confirmDiscardOpen, setConfirmDiscardOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [saving, setSaving] = useState(false);
  const [slugError, setSlugError] = useState('');

  const [form, setForm] = useState({
    title: '',
    slug: '',
    sidebarBadge: '',
    moduleIcon: 'file',
    headline: '',
    description: '',
    body: '',
    seoTitle: '',
    seoDescription: '',
    status: 'Draft' as 'Draft' | 'Published',
    showInNavbar: false,
    showInFooter: false
  });

  const openCreate = () => {
    setEditingId(null);
    setForm({
      title: '',
      slug: '',
      sidebarBadge: '',
      moduleIcon: 'file',
      headline: '',
      description: '',
      body: '',
      seoTitle: '',
      seoDescription: '',
      status: 'Draft',
      showInNavbar: false,
      showInFooter: false
    });
    setSlugError('');
    setDirty(false);
    setMode('form');
  };

  const openEdit = (p: any) => {
    setEditingId(p.id);
    setForm({
      title: p.title || '',
      slug: p.slug || '',
      sidebarBadge: p.sidebarBadge || '',
      moduleIcon: p.moduleIcon || 'file',
      headline: p.headline || '',
      description: p.description || '',
      body: p.body || '',
      seoTitle: p.seoTitle || '',
      seoDescription: p.seoDescription || '',
      status: p.status === 'Published' ? 'Published' : 'Draft',
      showInNavbar: Boolean(p.showInNavbar),
      showInFooter: Boolean(p.showInFooter)
    });
    setSlugError('');
    setDirty(false);
    setMode('form');
  };

  const handleBackToList = () => {
    if (dirty) {
      setConfirmDiscardOpen(true);
    } else {
      setMode('list');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanSlug = form.slug.trim().toLowerCase().replace(/[^a-z0-9-/]/g, '');
    if (!form.title.trim() || !cleanSlug) {
      setSlugError('Title and a valid URL slug are required.');
      return;
    }
    const duplicate = pages.some((p) => p.slug === cleanSlug && p.id !== editingId);
    if (duplicate) {
      setSlugError('This URL slug is already in use.');
      return;
    }

    setSaving(true);
    try {
      const url = editingId ? `/api/admin/custom-pages/${editingId}` : '/api/admin/custom-pages';
      const method = editingId ? 'PUT' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ ...form, slug: cleanSlug, updatedAt: new Date().toISOString() })
      });
      if (!res.ok) throw new Error('Save failed');
      onToast(editingId ? 'Page updated successfully.' : 'Custom page created.', 'success');
      setDirty(false);
      setMode('list');
      onRefresh();
    } catch {
      onToast('Could not save page.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    await fetch(`/api/admin/custom-pages/${deleteTarget.id}`, {
      method: 'DELETE',
      headers: { ...authHeaders() }
    });
    setDeleteTarget(null);
    onToast('Page deleted.', 'info');
    onRefresh();
  };

  if (mode === 'form') {
    return (
      <div className="space-y-6 pb-20">
        <PageHeader
          title={editingId ? 'Edit Custom Page' : 'Create New Custom Admin Page'}
          subtitle="Configure page content, navigation placement, and live preview"
          breadcrumbs={[
            { label: 'Admin' },
            { label: 'Content' },
            { label: 'Pages', onClick: handleBackToList },
            { label: editingId ? 'Edit Page' : 'New Page' }
          ]}
        />

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* 60% Left Form */}
          <Card className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Page Title *</label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, title: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D] focus:border-[#52268A] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Route Slug *</label>
                <input
                  type="text"
                  required
                  placeholder="/scholarships"
                  value={form.slug}
                  onChange={(e) => {
                    setDirty(true);
                    setSlugError('');
                    setForm({ ...form, slug: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D] focus:border-[#52268A] focus:outline-none"
                />
                {slugError && <p className="text-xs text-[#C0262D] mt-1">{slugError}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Sidebar Badge</label>
                <input
                  type="text"
                  value={form.sidebarBadge}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, sidebarBadge: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Status</label>
                <select
                  value={form.status}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, status: e.target.value as 'Draft' | 'Published' });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D] bg-white"
                >
                  <option value="Draft">Draft</option>
                  <option value="Published">Published</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Headline</label>
              <input
                type="text"
                value={form.headline}
                onChange={(e) => {
                  setDirty(true);
                  setForm({ ...form, headline: e.target.value });
                }}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Rich Text Body</label>
              <textarea
                rows={5}
                value={form.body}
                onChange={(e) => {
                  setDirty(true);
                  setForm({ ...form, body: e.target.value });
                }}
                placeholder="Write page content..."
                className="w-full p-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">SEO Title</label>
                <input
                  type="text"
                  value={form.seoTitle}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, seoTitle: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-[#2B1F3D] mb-1">SEO Description</label>
                <input
                  type="text"
                  value={form.seoDescription}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, seoDescription: e.target.value });
                  }}
                  className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
                />
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-1">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2B1F3D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInNavbar}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, showInNavbar: e.target.checked });
                  }}
                  className="accent-[#52268A]"
                />
                <span>Show in navbar</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#2B1F3D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.showInFooter}
                  onChange={(e) => {
                    setDirty(true);
                    setForm({ ...form, showInFooter: e.target.checked });
                  }}
                  className="accent-[#52268A]"
                />
                <span>Show in footer</span>
              </label>
            </div>

            {/* Sticky Bottom Bar */}
            <div className="sticky bottom-0 bg-white pt-4 border-t border-[#E4DAF2] flex items-center justify-end gap-2.5">
              <Button variant="secondary" onClick={handleBackToList}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" loading={saving}>
                {editingId ? 'Save Changes' : 'Create Custom Page'}
              </Button>
            </div>
          </Card>

          {/* 40% Right Sticky Live Preview */}
          <Card className="lg:col-span-5 lg:sticky lg:top-24 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Live Preview</span>
              <Badge tone={form.status === 'Published' ? 'green' : 'amber'}>{form.status}</Badge>
            </div>
            <div className="p-4 rounded-[12px] bg-[#F7F5FB] border border-[#E4DAF2] space-y-2">
              <p className="text-[11px] font-mono text-[#52268A]">{form.slug || '/new-page'}</p>
              <h3 className="text-lg font-extrabold text-[#2B1F3D]">{form.headline || form.title || 'Page Headline'}</h3>
              <p className="text-xs text-[#5B5570] whitespace-pre-wrap">{form.body || form.description || 'Page body preview appears here.'}</p>
            </div>
          </Card>
        </form>

        <ConfirmDialog
          open={confirmDiscardOpen}
          title="Discard your changes?"
          message="You have unsaved changes on this page. Leaving will discard them."
          confirmLabel="Discard"
          danger
          onConfirm={() => {
            setConfirmDiscardOpen(false);
            setDirty(false);
            setMode('list');
          }}
          onCancel={() => setConfirmDiscardOpen(false)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pages"
        subtitle="Manage custom public and portal pages"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Content' }, { label: 'Pages' }]}
        actions={
          <Button variant="primary" onClick={openCreate} icon={<Plus className="w-4 h-4" />}>
            + New Page
          </Button>
        }
      />

      <DataTable
        rows={pages}
        rowKey={(p) => p.id}
        emptyMessage="No custom pages yet. Click + New Page to create one."
        columns={[
          { key: 'title', header: 'Title', render: (p) => <span className="font-semibold">{p.title}</span> },
          { key: 'slug', header: 'Slug', render: (p) => <span className="font-mono text-xs text-[#52268A]">{p.slug}</span> },
          {
            key: 'status',
            header: 'Status',
            render: (p) => <Badge tone={p.status === 'Published' ? 'green' : 'amber'}>{p.status || 'Published'}</Badge>
          },
          {
            key: 'updated',
            header: 'Last Edited',
            render: (p) => <span className="text-xs text-[#5B5570]">{p.updatedAt ? new Date(p.updatedAt).toLocaleDateString('en-IN') : '—'}</span>
          },
          {
            key: 'actions',
            header: 'Actions',
            render: (p) => (
              <div className="flex items-center gap-1.5">
                <Button variant="ghost" className="h-8 px-2.5" onClick={() => openEdit(p)} icon={<Edit3 className="w-3.5 h-3.5" />}>
                  Edit
                </Button>
                <Button variant="ghost" className="h-8 px-2.5 text-[#C0262D]" onClick={() => setDeleteTarget(p)} icon={<Trash2 className="w-3.5 h-3.5" />}>
                  Delete
                </Button>
              </div>
            )
          }
        ]}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete custom page?"
        message={`Are you sure you want to delete "${deleteTarget?.title}"?`}
        confirmLabel="Delete"
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

// ============================================================================
// NAVIGATION BUTTONS VIEW (No Pink Animated Glowing; Primary/Secondary/Outline/Link)
// ============================================================================
export const NavButtonsView: React.FC<{
  pages: any[];
  onGoToCreatePage: () => void;
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ pages, onGoToCreatePage, onToast }) => {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [buttons, setButtons] = useState<any[]>([
    { id: 'btn-1', label: 'Explore Directory', target: '/directory', style: 'Primary', status: 'Active' }
  ]);
  const [form, setForm] = useState({ label: '', target: '/directory', style: 'Primary' });

  if (mode === 'form') {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Add New Custom Action Button"
          subtitle="Attach a navigation button to a custom page or internal route"
          breadcrumbs={[
            { label: 'Admin' },
            { label: 'Content' },
            { label: 'Navigation Buttons', onClick: () => setMode('list') },
            { label: 'New Button' }
          ]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <Card className="lg:col-span-7 space-y-4">
            {pages.length === 0 && (
              <div className="p-3 rounded-[12px] bg-[#F3EDFB] border border-[#E4DAF2] flex items-center justify-between gap-3 text-xs">
                <span className="font-semibold text-[#52268A]">No pages yet. Create a page first</span>
                <Button variant="secondary" className="h-8" onClick={onGoToCreatePage}>
                  Create Page
                </Button>
              </div>
            )}

            <div>
              <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Button Label *</label>
              <input
                type="text"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                placeholder="e.g. View Scholarships"
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Target Custom Page / Route</label>
              <select
                value={form.target}
                onChange={(e) => setForm({ ...form, target: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D] bg-white"
              >
                <option value="/directory">Directory (/directory)</option>
                <option value="/credits">Credits &amp; Wallet (/credits)</option>
                <option value="/help">Help &amp; FAQs (/help)</option>
                {pages.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title} ({p.slug})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Button Style</label>
              <select
                value={form.style}
                onChange={(e) => setForm({ ...form, style: e.target.value })}
                className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm text-[#2B1F3D] bg-white"
              >
                <option value="Primary">Primary</option>
                <option value="Secondary">Secondary</option>
                <option value="Outline">Outline</option>
                <option value="Link">Link</option>
              </select>
            </div>

            <div className="pt-4 border-t border-[#E4DAF2] flex justify-end gap-2.5">
              <Button variant="secondary" onClick={() => setMode('list')}>Cancel</Button>
              <Button
                variant="primary"
                onClick={() => {
                  if (!form.label.trim()) return;
                  setButtons((prev) => [{ id: `btn-${Date.now()}`, ...form, status: 'Active' }, ...prev]);
                  onToast('Navigation button attached.', 'success');
                  setMode('list');
                }}
              >
                Attach Button to Page
              </Button>
            </div>
          </Card>

          <Card className="lg:col-span-5 space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5B5570]">Live Preview</span>
            <div className="p-6 rounded-[12px] bg-[#F7F5FB] border border-[#E4DAF2] flex justify-center">
              <Button
                variant={
                  form.style === 'Secondary'
                    ? 'secondary'
                    : form.style === 'Outline'
                    ? 'outline'
                    : form.style === 'Link'
                    ? 'ghost'
                    : 'primary'
                }
              >
                {form.label || 'Button Label'}
              </Button>
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Navigation Buttons"
        subtitle="Manage quick action buttons across platform pages"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Content' }, { label: 'Navigation Buttons' }]}
        actions={
          <Button variant="primary" onClick={() => setMode('form')} icon={<Plus className="w-4 h-4" />}>
            + New Button
          </Button>
        }
      />

      <DataTable
        rows={buttons}
        rowKey={(b) => b.id}
        columns={[
          { key: 'label', header: 'Label', render: (b) => <span className="font-semibold">{b.label}</span> },
          { key: 'target', header: 'Target Page', render: (b) => <span className="font-mono text-xs text-[#52268A]">{b.target}</span> },
          { key: 'style', header: 'Style', render: (b) => <Badge tone="purple">{b.style}</Badge> },
          { key: 'status', header: 'Status', render: (b) => <Badge tone="green">{b.status}</Badge> }
        ]}
      />
    </div>
  );
};

// ============================================================================
// FOOTER & CONTACT + POLICIES & FAQS VIEWS
// ============================================================================
export const FooterContactView: React.FC<{
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ onToast }) => {
  const [form, setForm] = useState({
    email: 'support@profportfolio.in',
    phone: '+91 (044) 2235-7004',
    address: 'Guindy Institutional Area, Chennai, Tamil Nadu 600025',
    linkedin: '',
    instagram: '',
    youtube: ''
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch('/api/admin/footer-contact', { headers: { ...authHeaders() } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          const getSocial = (id: string) => d.socialLinks?.find((s: any) => s.id === id)?.href || '';
          setForm({
            email: d.email || '',
            phone: d.phone || '',
            address: d.address || '',
            linkedin: getSocial('linkedin'),
            instagram: getSocial('instagram'),
            youtube: getSocial('youtube')
          });
        }
      })
      .catch(() => {});
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/footer-contact', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          email: form.email,
          phone: form.phone,
          address: form.address,
          socialLinks: [
            { id: 'linkedin', label: 'Professor Portfolio on LinkedIn', href: form.linkedin },
            { id: 'instagram', label: 'Professor Portfolio on Instagram', href: form.instagram },
            { id: 'youtube', label: 'Professor Portfolio on YouTube', href: form.youtube }
          ]
        })
      });
      if (res.ok) onToast('Footer & Contact details updated.', 'success');
      else onToast('Failed to save contact details.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Footer & Contact"
        subtitle="Update official contact details and public social links"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Content' }, { label: 'Footer & Contact' }]}
      />
      <Card className="max-w-2xl space-y-4">
        <div>
          <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Official Email</label>
          <input
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Phone</label>
          <input
            type="text"
            value={form.phone}
            onChange={(e) => setForm({ ...form, phone: e.target.value })}
            className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Address</label>
          <input
            type="text"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-bold text-[#2B1F3D] mb-1">LinkedIn URL</label>
            <input
              type="url"
              value={form.linkedin}
              onChange={(e) => setForm({ ...form, linkedin: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Instagram URL</label>
            <input
              type="url"
              value={form.instagram}
              onChange={(e) => setForm({ ...form, instagram: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2B1F3D] mb-1">YouTube URL</label>
            <input
              type="url"
              value={form.youtube}
              onChange={(e) => setForm({ ...form, youtube: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-xs"
            />
          </div>
        </div>
        <div className="pt-2 flex justify-end">
          <Button variant="primary" loading={saving} onClick={save} icon={<CheckCircle2 className="w-4 h-4" />}>
            Save Contact Settings
          </Button>
        </div>
      </Card>
    </div>
  );
};

export const PoliciesFaqsView: React.FC<{
  onToast: (msg: string, tone?: 'success' | 'error' | 'info') => void;
}> = ({ onToast }) => {
  const [grievance, setGrievance] = useState({
    name: 'Dr. Anand Kumar',
    designation: 'Grievance & Compliance Officer',
    email: 'grievance@profportfolio.in',
    acknowledgeWithin: '48 hours',
    resolveWithin: '30 days'
  });
  const [lastUpdated, setLastUpdated] = useState('December 2026');
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/policies-faqs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({
          termsLastUpdated: lastUpdated,
          privacyLastUpdated: lastUpdated,
          refundLastUpdated: lastUpdated,
          grievanceOfficer: grievance
        })
      });
      if (res.ok) onToast('Policies & Grievance Officer updated.', 'success');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Policies & FAQs"
        subtitle="Manage Terms, Privacy, Refund Policy dates and Grievance Officer details"
        breadcrumbs={[{ label: 'Admin' }, { label: 'Content' }, { label: 'Policies & FAQs' }]}
      />
      <Card className="max-w-2xl space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Grievance Officer Name</label>
            <input
              type="text"
              value={grievance.name}
              onChange={(e) => setGrievance({ ...grievance, name: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Grievance Officer Email</label>
            <input
              type="email"
              value={grievance.email}
              onChange={(e) => setGrievance({ ...grievance, email: e.target.value })}
              className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-bold text-[#2B1F3D] mb-1">Last Updated Label</label>
          <input
            type="text"
            value={lastUpdated}
            onChange={(e) => setLastUpdated(e.target.value)}
            className="w-full h-10 px-3 rounded-[12px] border border-[#E4DAF2] text-sm"
          />
        </div>
        <div className="flex justify-end">
          <Button variant="primary" loading={saving} onClick={save}>
            Save Policies
          </Button>
        </div>
      </Card>
    </div>
  );
};
