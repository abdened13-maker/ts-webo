import React, {useState} from 'react';
import {Plus, Pencil, Trash2, ExternalLink, X, Loader2} from 'lucide-react';
import type {Announcement, Profile} from '../../types';
import type {TranslationDict} from '../../i18n/translations';
import {supabase, uploadToStorageWithProgress} from '../../lib/supabase';
import {sanitizeHttpUrl, sanitizeText} from '../../lib/sanitize';
import {EmptyState, SafeCoverImage} from '../ui/EmptyState';

interface AnnouncementsManagerViewProps {
  currentUser: Profile;
  announcements: Announcement[];
  onRefresh: () => Promise<void>;
  t: TranslationDict;
  onNotify: (type: 'success' | 'error' | 'info', msg: string) => void;
}

export const AnnouncementsManagerView: React.FC<AnnouncementsManagerViewProps> = ({
  currentUser,
  announcements,
  onRefresh,
  t,
  onNotify,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Announcement | null>(null);
  const [name, setName] = useState('');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState('Software');
  const [description, setDescription] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const openNew = () => {
    setEditing(null);
    setName('');
    setVersion('');
    setCategory('Software');
    setDescription('');
    setDownloadUrl('');
    setImageFile(null);
    setModalOpen(true);
  };

  const openEdit = (item: Announcement) => {
    setEditing(item);
    setName(item.name);
    setVersion(item.version);
    setCategory(item.category);
    setDescription(item.description);
    setDownloadUrl(item.download_url);
    setImageFile(null);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = sanitizeText(name, 120);
    const safeUrl = sanitizeHttpUrl(downloadUrl);
    if (!cleanName || !safeUrl) {
      onNotify('error', 'Please enter a valid software name and http/https download link.');
      return;
    }

    setSaving(true);
    try {
      let imageUrl = editing?.image_url || '';
      if (imageFile) {
        imageUrl = await uploadToStorageWithProgress({
          bucket: 'covers',
          folderPrefix: currentUser.id,
          file: imageFile,
          fallbackExt: 'png',
        });
      }

      if (editing) {
        const {error} = await supabase
          .from('announcements')
          .update({
            name: cleanName,
            version: sanitizeText(version, 40),
            category: sanitizeText(category, 40) || 'Software',
            description: sanitizeText(description, 600),
            download_url: safeUrl,
            image_url: imageUrl,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editing.id);
        if (error) throw error;
      } else {
        const {error} = await supabase.from('announcements').insert({
          name: cleanName,
          version: sanitizeText(version, 40),
          category: sanitizeText(category, 40) || 'Software',
          description: sanitizeText(description, 600),
          download_url: safeUrl,
          image_url: imageUrl,
          created_by: currentUser.id,
        });
        if (error) throw error;
      }

      await onRefresh();
      setModalOpen(false);
      onNotify('success', t.save);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to save announcement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      const {error} = await supabase.from('announcements').delete().eq('id', id);
      if (error) throw error;
      await onRefresh();
      onNotify('success', t.delete);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to delete');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold text-slate-900 dark:text-white">
            {t.tabAnnouncementsManager}
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            {t.announcementsSubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-bold"
        >
          <Plus className="h-4 w-4" />
          <span>{t.addSoftware}</span>
        </button>
      </div>

      {announcements.length === 0 ? (
        <EmptyState
          title={t.noAnnouncementsTitle}
          description={t.noAnnouncementsDesc}
          action={
            <button
              type="button"
              onClick={openNew}
              className="liquid-btn liquid-btn-primary min-h-[44px] inline-flex items-center gap-2 rounded-xl px-5 py-2 text-sm font-bold"
            >
              <Plus className="h-4 w-4" />
              <span>{t.addSoftware}</span>
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {announcements.map((item, idx) => {
            const safeUrl = sanitizeHttpUrl(item.download_url);
            return (
              <div
                key={item.id}
                className="glass-surface rounded-3xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-[4/3] overflow-hidden bg-slate-200 dark:bg-[#090a0c]">
                    <SafeCoverImage
                      src={item.image_url}
                      alt={item.name}
                      fallbackIndex={idx + 1}
                    />
                  </div>
                  <div className="p-5 space-y-1.5">
                    <div className="text-xs font-mono font-semibold text-lime-700 dark:text-[#d1fe17]">
                      {item.category} {item.version ? `· ${item.version}` : ''}
                    </div>
                    <h3 className="text-lg font-bold text-[#111315] dark:text-white">{item.name}</h3>
                    <p className="text-sm text-slate-600 dark:text-zinc-400 line-clamp-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                <div className="px-5 pb-4 pt-2 border-t border-slate-200/70 dark:border-white/10 flex items-center justify-between">
                  {safeUrl ? (
                    <a
                      href={safeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-lime-700 dark:text-[#d1fe17] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>{t.downloadNow}</span>
                    </a>
                  ) : (
                    <span />
                  )}
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-lime-700 dark:hover:text-[#d1fe17]"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(item.id)}
                      className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-slate-500 hover:text-rose-500"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleSave}
            className="liquid-glass-panel w-full max-w-md rounded-3xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#111315] dark:text-white">
                {editing ? t.editSoftware : t.addSoftware}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[36px] min-w-[36px] flex items-center justify-center rounded-xl"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.softwareName}
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  {t.softwareCategory}
                </label>
                <input
                  type="text"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                  {t.softwareVersion}
                </label>
                <input
                  type="text"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.softwareDownloadUrl}
              </label>
              <input
                type="url"
                dir="ltr"
                required
                placeholder="https://..."
                value={downloadUrl}
                onChange={(e) => setDownloadUrl(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 px-3.5 text-sm font-mono text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.softwareDesc}
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl bg-white dark:bg-[#0b0d10] border border-slate-200 dark:border-white/10 p-3 text-sm text-[#111315] dark:text-white focus:border-[#d1fe17] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 dark:text-zinc-300 mb-1">
                {t.softwareImage}
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-500 file:me-3 file:rounded-lg file:border-0 file:bg-[#d1fe17]/20 file:px-3 file:py-2 file:text-xs file:font-bold file:text-lime-800 dark:file:text-[#d1fe17]"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="liquid-btn liquid-btn-glass min-h-[42px] rounded-xl px-4 text-xs font-semibold"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="liquid-btn liquid-btn-primary min-h-[42px] inline-flex items-center gap-2 rounded-xl px-5 text-xs font-bold disabled:opacity-60"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                <span>{t.save}</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
