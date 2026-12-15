import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calculator,
  CheckCircle2,
  Download,
  FileText,
  Film,
  Heart,
  Image as ImageIcon,
  Lock,
  MessageSquareWarning,
  Plus,
  Send,
  Share2,
  Upload,
  X,
} from 'lucide-react';
import { useGateway } from '../context/GatewayContext';
import { EBLITE_LOGO_URL } from '../data/societyData';
import { getLocalBlob, saveLocalBlob } from '../lib/localStore';
import {
  buildStudyNoteWhatsAppMessage,
  triggerExternalWhatsAppLink,
} from '../lib/whatsappShare';
import type { MemoryPost, StudyMaterial } from '../types';
import { GpaCalculatorPanel } from './GpaCalculatorPanel';

type HubSection = 'polls' | 'memories' | 'notes' | 'gpa' | 'feedback';

export const CommunityHub: React.FC<{ initialSection?: HubSection }> = ({
  initialSection = 'polls',
}) => {
  const [section, setSection] = useState<HubSection>(initialSection);

  useEffect(() => {
    setSection(initialSection);
  }, [initialSection]);

  return (
    <section className="mx-auto max-w-7xl px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E]">
            Engagement, Academics &amp; Transparency
          </p>
          <h1 className="text-2xl sm:text-3xl font-display font-bold tracking-tight text-[#050B18] dark:text-white mt-1">
            Campus Hub
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200 dark:border-white/12 overflow-x-auto max-w-full">
          {(
            [
              { id: 'polls', label: 'Live Polls', icon: BarChart3 },
              { id: 'memories', label: 'Memories', icon: ImageIcon },
              { id: 'notes', label: 'Study Notes', icon: BookOpen },
              { id: 'gpa', label: 'GPA / CGPA', icon: Calculator },
              { id: 'feedback', label: 'Feedback Box', icon: MessageSquareWarning },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = section === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSection(tab.id)}
                className={`min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white dark:bg-white/14 text-[#050B18] dark:text-white border border-slate-200/80 dark:border-[#E5C67E]/30 shadow-sm'
                    : 'text-slate-700 dark:text-[#CBD5E1] hover:text-[#050B18] dark:hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {section === 'polls' && <PollsPanel />}
      {section === 'memories' && <MemoriesPanel />}
      {section === 'notes' && <StudyMaterialsPanel />}
      {section === 'gpa' && <GpaCalculatorPanel />}
      {section === 'feedback' && <AnonymousFeedbackPanel />}
    </section>
  );
};

// =============================================================================
// 1. Admin-Only Custom Polling Engine
// =============================================================================
const PollsPanel: React.FC = () => {
  const {
    user,
    isAdmin,
    userRole,
    polls,
    votedPolls,
    createPollAdmin,
    togglePollStatusAdmin,
    voteOnPoll,
    openAuthModal,
  } = useGateway();

  const [showCreate, setShowCreate] = useState(false);
  const [question, setQuestion] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '', '']);
  const [submitting, setSubmitting] = useState(false);

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await createPollAdmin({ question, description, options });
      setQuestion('');
      setDescription('');
      setOptions(['', '', '']);
      setShowCreate(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-700 dark:text-[#CBD5E1]">
          Cast verified consensus votes on society initiatives. Only the President, Vice President, and Supervisor can publish or close polls.
        </p>
        {isAdmin && (
          <button
            type="button"
            onClick={() => setShowCreate((v) => !v)}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-semibold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            {showCreate ? 'Close Builder' : 'Publish Live Poll'}
          </button>
        )}
      </div>

      {isAdmin && showCreate && (
        <form
          onSubmit={handlePublish}
          className="glass-executive rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-sans text-lg font-bold text-[#050B18] dark:text-white">
              New Society Consensus Poll ({userRole})
            </h2>
            <button
              type="button"
              onClick={() => setShowCreate(false)}
              className="min-h-[36px] min-w-[36px] inline-flex items-center justify-center rounded-lg text-slate-600 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <input
              type="text"
              required
              maxLength={240}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Poll question (e.g., Preferred venue for Technical Visit?)"
              className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
            />
            <input
              type="text"
              maxLength={500}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief context for EE & BMET members (optional)"
              className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
            />

            <div className="space-y-2">
              <p className="text-xs font-semibold text-slate-700 dark:text-[#CBD5E1]">
                Options (2 to 6 choices)
              </p>
              {options.map((opt, idx) => (
                <div key={idx} className="flex gap-2">
                  <input
                    type="text"
                    required={idx < 2}
                    maxLength={100}
                    value={opt}
                    onChange={(e) => {
                      const next = [...options];
                      next[idx] = e.target.value;
                      setOptions(next);
                    }}
                    placeholder={`Option ${idx + 1}`}
                    className="flex-1 min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white placeholder:text-slate-400"
                  />
                  {options.length > 2 && (
                    <button
                      type="button"
                      onClick={() => setOptions(options.filter((_, i) => i !== idx))}
                      className="min-h-[42px] min-w-[42px] inline-flex items-center justify-center rounded-xl border border-slate-300 dark:border-white/15 text-slate-600 dark:text-[#CBD5E1] hover:text-[#E11D48]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                </div>
              ))}
              {options.length < 6 && (
                <button
                  type="button"
                  onClick={() => setOptions([...options, ''])}
                  className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E] hover:underline"
                >
                  + Add Another Option
                </button>
              )}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Publishing...' : 'Publish Poll Now'}
          </button>
        </form>
      )}

      {polls.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
          <BarChart3 className="w-8 h-8 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
          <p className="text-sm font-bold text-[#050B18] dark:text-white">
            No live polls published yet
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
            Official consensus polls created by the President, Vice President, or Supervisor will appear here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {polls.map((poll) => {
            const userChoice = votedPolls[poll.id];
            const hasVoted = userChoice !== undefined;
            const total = Math.max(
              poll.totalVotes || 0,
              poll.voteCounts.reduce((a, b) => a + b, 0)
            );

            return (
              <article key={poll.id} className="glass-panel rounded-2xl p-5 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                      Published by {poll.createdByName} (
                      <span className="text-[#9A7426] dark:text-[#E5C67E] font-semibold">
                        {poll.createdByRole}
                      </span>
                      ) ·{' '}
                      <span
                        className={
                          poll.status === 'open'
                            ? 'text-emerald-600 dark:text-emerald-400 font-semibold'
                            : 'text-[#E11D48] dark:text-[#FB7185] font-semibold'
                        }
                      >
                        {poll.status === 'open' ? 'Voting Open' : 'Closed'}
                      </span>
                    </p>
                    <h3 className="text-lg font-bold text-[#050B18] dark:text-white mt-1">
                      {poll.question}
                    </h3>
                  </div>
                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => void togglePollStatusAdmin(poll)}
                      className="min-h-[36px] px-3 rounded-lg border border-slate-300 dark:border-[#E5C67E]/35 text-xs font-semibold text-[#050B18] dark:text-[#E5C67E] hover:bg-slate-100 dark:hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      {poll.status === 'open' ? 'Close Poll' : 'Reopen'}
                    </button>
                  )}
                </div>

                {poll.description && (
                  <p className="text-sm text-slate-700 dark:text-[#CBD5E1]">{poll.description}</p>
                )}

                <div className="space-y-2.5">
                  {poll.options.map((opt, idx) => {
                    const votes = poll.voteCounts[idx] ?? 0;
                    const pct = total > 0 ? Math.round((votes / total) * 100) : 0;
                    const isSelected = userChoice === idx;

                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={hasVoted || poll.status !== 'open'}
                        onClick={() => (user ? void voteOnPoll(poll, idx) : openAuthModal('signin'))}
                        className={`relative w-full min-h-[48px] text-left rounded-xl overflow-hidden border transition-colors px-4 py-3 ${
                          isSelected
                            ? 'border-[#9A7426] dark:border-[#E5C67E]/70 bg-[#E5C67E]/12 dark:bg-[#E5C67E]/14'
                            : 'border-slate-300 dark:border-white/15 bg-white/80 dark:bg-[#050B18]/60 hover:border-slate-400 dark:hover:border-white/30'
                        }`}
                      >
                        <div
                          style={{ width: `${pct}%` }}
                          className={`absolute inset-y-0 left-0 transition-all duration-300 ${
                            isSelected
                              ? 'bg-[#E5C67E]/25 dark:bg-[#E5C67E]/22'
                              : 'bg-slate-200/80 dark:bg-white/10'
                          }`}
                        />
                        <div className="relative z-10 flex items-center justify-between gap-3 text-sm">
                          <span className="font-semibold text-[#050B18] dark:text-white inline-flex items-center gap-2">
                            {isSelected && (
                              <CheckCircle2 className="w-4 h-4 text-[#9A7426] dark:text-[#E5C67E] shrink-0" />
                            )}
                            {opt}
                          </span>
                          <span className="font-mono text-xs font-bold tabular-nums text-[#050B18] dark:text-white shrink-0">
                            {pct}% ({votes})
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#CBD5E1] pt-1">
                  <span className="font-mono font-semibold tabular-nums">{total} total votes</span>
                  <span>
                    {hasVoted
                      ? 'Your ballot is recorded'
                      : poll.status === 'open'
                        ? 'Tap an option to vote'
                        : 'Final tally locked'}
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// 2. Interactive Memories Feed (Upload, View, Like, Direct Download)
// =============================================================================
const MemoriesPanel: React.FC = () => {
  const { user, events, memories, likedMemoryIds, createMemoryPost, toggleLikeMemory, openAuthModal, showToast } =
    useGateway();

  const [showUpload, setShowUpload] = useState(false);
  const [eventId, setEventId] = useState(events[0]?.id ?? 'evt-seminar-society');
  const [caption, setCaption] = useState('');
  const [mediaType, setMediaType] = useState<'photo' | 'video'>('photo');
  const [mediaUrl, setMediaUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});

  useEffect(() => {
    let cancelled = false;
    const loadBlobs = async () => {
      const next: Record<string, string> = {};
      for (const m of memories) {
        if (m.localBlobId && !blobUrls[m.localBlobId]) {
          const blob = await getLocalBlob(m.localBlobId);
          if (blob && !cancelled) {
            next[m.localBlobId] = URL.createObjectURL(blob);
          }
        }
      }
      if (!cancelled && Object.keys(next).length > 0) {
        setBlobUrls((prev) => ({ ...prev, ...next }));
      }
    };
    void loadBlobs();
    return () => {
      cancelled = true;
    };
  }, [memories]);

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setUploading(true);
    try {
      let localBlobId = '';
      if (selectedFile) {
        localBlobId = `blob-mem-${Date.now()}`;
        await saveLocalBlob(localBlobId, selectedFile);
        const url = URL.createObjectURL(selectedFile);
        setBlobUrls((prev) => ({ ...prev, [localBlobId]: url }));
      }
      const chosenEvent = events.find((ev) => ev.id === eventId);
      await createMemoryPost({
        eventId,
        eventTitle: chosenEvent?.title ?? 'EBLITE Society Event',
        caption,
        mediaType,
        mediaUrl: mediaUrl.trim() || (!selectedFile ? EBLITE_LOGO_URL : ''),
        localBlobId,
      });
      setCaption('');
      setMediaUrl('');
      setSelectedFile(null);
      setShowUpload(false);
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadMemory = async (mem: MemoryPost) => {
    try {
      const localBlob = mem.localBlobId ? await getLocalBlob(mem.localBlobId) : null;
      if (localBlob) {
        const url = URL.createObjectURL(localBlob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `EBLITE-${mem.id}.${mem.mediaType === 'video' ? 'mp4' : 'jpg'}`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Memory downloaded to your device.', 'success');
        return;
      }

      if (mem.mediaUrl) {
        const res = await fetch(mem.mediaUrl);
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `EBLITE-${mem.id}.${mem.mediaType === 'video' ? 'mp4' : 'jpg'}`;
        a.click();
        URL.revokeObjectURL(url);
        showToast('Memory downloaded to your device.', 'success');
      }
    } catch {
      showToast('Direct download blocked by remote host; try a local uploaded file.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-slate-700 dark:text-[#CBD5E1]">
          Share, like, and download photos and video reels from EBLITE campus events.
        </p>
        <button
          type="button"
          onClick={() => (user ? setShowUpload((v) => !v) : openAuthModal('signin'))}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-semibold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          {showUpload ? 'Close Uploader' : 'Share Photo / Video'}
        </button>
      </div>

      {showUpload && (
        <form onSubmit={handleUpload} className="glass-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-sans text-lg font-bold text-[#050B18] dark:text-white">
            Upload Event Memory
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Associated Event
              </label>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              >
                {events.map((ev) => (
                  <option key={ev.id} value={ev.id}>
                    {ev.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Media Type
              </label>
              <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 dark:bg-[#050B18]/80 border border-slate-200 dark:border-white/15">
                {(['photo', 'video'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setMediaType(t)}
                    className={`min-h-[36px] rounded-lg text-xs font-semibold capitalize ${
                      mediaType === t
                        ? 'bg-[#050B18] dark:bg-white text-white dark:text-[#050B18]'
                        : 'text-slate-700 dark:text-[#CBD5E1]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Choose Photo or Video from Phone / Device (Saved Offline)
              </label>
              <input
                type="file"
                accept={mediaType === 'video' ? 'video/*' : 'image/*'}
                onChange={(e) => {
                  const file = e.target.files?.[0] ?? null;
                  setSelectedFile(file);
                  if (file?.type.startsWith('video/')) setMediaType('video');
                  if (file?.type.startsWith('image/')) setMediaType('photo');
                }}
                className="block w-full text-xs text-slate-700 dark:text-[#CBD5E1] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#E5C67E]/20 file:text-[#9A7426] dark:file:text-[#E5C67E] hover:file:bg-[#E5C67E]/30"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Or Direct Image / Video URL (Optional)
              </label>
              <input
                type="url"
                maxLength={1000}
                value={mediaUrl}
                onChange={(e) => setMediaUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Caption
              </label>
              <textarea
                rows={2}
                required
                maxLength={400}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                placeholder="Describe this campus moment..."
                className="w-full rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 p-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={uploading}
            className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {uploading ? 'Publishing...' : 'Publish to Memories Feed'}
          </button>
        </form>
      )}

      {memories.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
          <ImageIcon className="w-8 h-8 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
          <p className="text-sm font-bold text-[#050B18] dark:text-white">
            No event memories shared yet
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
            Be the first EE or BMET student to upload a photo or video highlight from an EBLITE event.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {memories.map((mem) => {
            const liked = likedMemoryIds.includes(mem.id);
            const resolvedSrc = (mem.localBlobId && blobUrls[mem.localBlobId]) || mem.mediaUrl;

            return (
              <article key={mem.id} className="glass-panel rounded-2xl overflow-hidden flex flex-col">
                <div className="relative aspect-[4/3] bg-[#050B18] overflow-hidden flex items-center justify-center">
                  {mem.mediaType === 'video' && resolvedSrc ? (
                    <video
                      src={resolvedSrc}
                      controls
                      className="w-full h-full object-cover"
                    />
                  ) : resolvedSrc ? (
                    <img
                      src={resolvedSrc}
                      alt={mem.caption}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="flex flex-col items-center gap-2 text-[#CBD5E1] p-4 text-center">
                      <Film className="w-8 h-8 opacity-75" />
                      <span className="text-xs">{mem.eventTitle}</span>
                    </div>
                  )}
                </div>

                <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                  <div>
                    <p className="text-xs font-semibold text-[#9A7426] dark:text-[#E5C67E] truncate">
                      {mem.eventTitle}
                    </p>
                    <p className="text-sm text-[#050B18] dark:text-white mt-1 leading-relaxed">
                      {mem.caption}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-[#CBD5E1] mt-2">
                      Shared by {mem.authorName} · <span className="font-mono">{mem.authorRoll}</span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-white/10">
                    <button
                      type="button"
                      onClick={() => void toggleLikeMemory(mem)}
                      className={`min-h-[40px] inline-flex items-center gap-1.5 px-3 rounded-xl text-xs font-semibold transition-colors ${
                        liked
                          ? 'bg-[#E11D48]/15 text-[#E11D48] dark:text-[#FB7185]'
                          : 'text-slate-700 dark:text-[#CBD5E1] hover:bg-slate-100 dark:hover:bg-white/10'
                      }`}
                    >
                      <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                      <span className="font-mono tabular-nums">{mem.likesCount}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadMemory(mem)}
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-slate-100 dark:bg-white/10 border border-slate-200 dark:border-white/15 text-xs font-semibold text-[#050B18] dark:text-white hover:bg-slate-200 dark:hover:bg-white/15 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// 3. Academic Resource Repository (Upload & Offline Phone Download)
// =============================================================================
const StudyMaterialsPanel: React.FC = () => {
  const {
    user,
    studyMaterials,
    offlineNoteIds,
    uploadStudyMaterial,
    recordMaterialDownload,
    openAuthModal,
    showToast,
  } = useGateway();

  const [deptFilter, setDeptFilter] = useState<'All' | 'EE' | 'BMET' | 'Common'>('All');
  const [showUpload, setShowUpload] = useState(false);
  const [title, setTitle] = useState('');
  const [courseCode, setCourseCode] = useState('EE-201');
  const [department, setDepartment] = useState<'EE' | 'BMET' | 'Common'>('EE');
  const [semester, setSemester] = useState('Semester 3');
  const [uploaderRole, setUploaderRole] = useState('Senior Mentor');
  const [fileType, setFileType] = useState<'PDF' | 'Notes' | 'Slides' | 'Past Paper' | 'Lab Manual'>('PDF');
  const [summary, setSummary] = useState('');
  const [resourceUrl, setResourceUrl] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const filtered = studyMaterials.filter(
    (m) => deptFilter === 'All' || m.department === deptFilter
  );

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSubmitting(true);
    try {
      let localBlobId = '';
      let fileName = `${courseCode.toUpperCase()}-${title.slice(0, 24).replace(/\s+/g, '-')}.txt`;
      let fileSizeLabel = 'Offline Pack';
      if (file) {
        localBlobId = `blob-note-${Date.now()}`;
        await saveLocalBlob(localBlobId, file);
        fileName = file.name.slice(0, 160);
        const kb = Math.max(1, Math.round(file.size / 1024));
        fileSizeLabel = kb >= 1024 ? `${(kb / 1024).toFixed(1)} MB` : `${kb} KB`;
      }
      await uploadStudyMaterial({
        title,
        courseCode,
        department,
        semester,
        uploaderRole,
        summary,
        fileName,
        fileType,
        fileSizeLabel,
        resourceUrl,
        localBlobId,
      });
      setTitle('');
      setSummary('');
      setResourceUrl('');
      setFile(null);
      setShowUpload(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadNote = async (mat: StudyMaterial) => {
    await recordMaterialDownload(mat);

    const localBlob = mat.localBlobId ? await getLocalBlob(mat.localBlobId) : null;
    if (localBlob) {
      const url = URL.createObjectURL(localBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = mat.fileName || `${mat.courseCode}-notes`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Downloaded "${mat.fileName}" and cached offline.`, 'success');
      return;
    }

    if (mat.resourceUrl) {
      const a = document.createElement('a');
      a.href = mat.resourceUrl;
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.click();
      showToast('Opening linked study material...', 'info');
      return;
    }

    // Generate clean downloadable offline study pack document
    const content = [
      `EBLITE SOCIETY — UNIVERSITY OF AZAD JAMMU & KASHMIR (UAJK)`,
      `ACADEMIC RESOURCE REPOSITORY`,
      `====================================================================`,
      `Title:       ${mat.title}`,
      `Course Code: ${mat.courseCode}`,
      `Department:  ${mat.department}`,
      `Semester:    ${mat.semester}`,
      `Type:        ${mat.fileType}`,
      `Uploaded By: ${mat.uploaderName} (${mat.uploaderRole})`,
      `--------------------------------------------------------------------`,
      `STUDY SUMMARY & KEY CONCEPTS:`,
      mat.summary,
      ``,
      `Saved via EBLITE Society Gateway PWA for offline study.`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = mat.fileName || `${mat.courseCode}-EBLITE-Notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Saved "${mat.title}" to your device for offline study.`, 'success');
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100/90 dark:bg-white/5 border border-slate-200 dark:border-white/12">
          {(['All', 'EE', 'BMET', 'Common'] as const).map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDeptFilter(d)}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                deptFilter === d
                  ? 'bg-white dark:bg-white/14 text-[#050B18] dark:text-white border border-slate-200/80 dark:border-[#E5C67E]/30 shadow-sm'
                  : 'text-slate-700 dark:text-[#CBD5E1]'
              }`}
            >
              {d}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => (user ? setShowUpload((v) => !v) : openAuthModal('signin'))}
          className="min-h-[44px] inline-flex items-center gap-2 rounded-xl bg-[#050B18] dark:bg-white px-4 text-sm font-semibold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity shadow-sm whitespace-nowrap shrink-0"
        >
          <Upload className="w-4 h-4" />
          {showUpload ? 'Close Uploader' : 'Upload Study Notes'}
        </button>
      </div>

      {showUpload && (
        <form onSubmit={handleUpload} className="glass-panel rounded-2xl p-5 space-y-4">
          <h2 className="font-sans text-lg font-bold text-[#050B18] dark:text-white">
            Share Academic Resource for Juniors
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Resource Title
              </label>
              <input
                type="text"
                required
                maxLength={160}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Signals & Systems Midterm Notes"
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Course Code
              </label>
              <input
                type="text"
                required
                maxLength={32}
                value={courseCode}
                onChange={(e) => setCourseCode(e.target.value.toUpperCase())}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 font-mono text-sm text-[#050B18] dark:text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as 'EE' | 'BMET' | 'Common')}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              >
                <option value="EE">EE (Electrical)</option>
                <option value="BMET">BMET (Biomedical)</option>
                <option value="Common">Common Engineering</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Semester
              </label>
              <input
                type="text"
                required
                maxLength={24}
                value={semester}
                onChange={(e) => setSemester(e.target.value)}
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Format
              </label>
              <select
                value={fileType}
                onChange={(e) =>
                  setFileType(
                    e.target.value as 'PDF' | 'Notes' | 'Slides' | 'Past Paper' | 'Lab Manual'
                  )
                }
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              >
                {(['PDF', 'Notes', 'Slides', 'Past Paper', 'Lab Manual'] as const).map((ft) => (
                  <option key={ft} value={ft}>
                    {ft}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Contributor Role
              </label>
              <input
                type="text"
                maxLength={60}
                value={uploaderRole}
                onChange={(e) => setUploaderRole(e.target.value)}
                placeholder="Senior Mentor / Faculty"
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Attach PDF / Doc File (Optional)
              </label>
              <input
                type="file"
                accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.md"
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                className="block w-full text-xs text-slate-700 dark:text-[#CBD5E1] file:mr-3 file:py-2 file:px-3.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[#E5C67E]/20 file:text-[#9A7426] dark:file:text-[#E5C67E]"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Or External Drive / PDF Link (Optional)
              </label>
              <input
                type="url"
                maxLength={1000}
                value={resourceUrl}
                onChange={(e) => setResourceUrl(e.target.value)}
                placeholder="https://..."
                className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
                Study Guide Notes &amp; Topics Covered
              </label>
              <textarea
                rows={3}
                required
                maxLength={1500}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Include key chapters, solved problem highlights, or study tips..."
                className="w-full rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 p-3 text-sm text-[#050B18] dark:text-white"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[44px] px-5 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-semibold hover:opacity-90 disabled:opacity-50"
          >
            {submitting ? 'Uploading...' : 'Publish to Repository'}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="glass-panel rounded-2xl p-8 text-center space-y-2">
          <BookOpen className="w-8 h-8 mx-auto text-[#9A7426] dark:text-[#E5C67E]" />
          <p className="text-sm font-bold text-[#050B18] dark:text-white">
            No study notes uploaded in this category yet
          </p>
          <p className="text-xs text-slate-600 dark:text-[#CBD5E1]">
            Seniors and faculty can upload notes, lab manuals, and past papers for juniors to download offline.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((mat) => {
            const isSavedOffline = offlineNoteIds.includes(mat.id);
            return (
              <article
                key={mat.id}
                className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-600 dark:text-[#CBD5E1]">
                    <span className="font-mono font-bold text-[#9A7426] dark:text-[#E5C67E]">
                      {mat.courseCode} · {mat.department} · {mat.semester}
                    </span>
                    <span className="font-mono">
                      {mat.fileType} · {mat.fileSizeLabel}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#050B18] dark:text-white leading-snug">
                    {mat.title}
                  </h3>
                  <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                    {mat.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200 dark:border-white/10">
                  <div className="text-xs text-slate-600 dark:text-[#CBD5E1]">
                    <p className="font-semibold text-[#050B18] dark:text-white">
                      {mat.uploaderName}
                    </p>
                    <p>
                      {mat.uploaderRole} ·{' '}
                      <span className="font-mono tabular-nums">{mat.downloadsCount} downloads</span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        triggerExternalWhatsAppLink(buildStudyNoteWhatsAppMessage(mat))
                      }
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#15803D] hover:bg-[#166534] px-3.5 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      Share on WhatsApp
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleDownloadNote(mat)}
                      className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl bg-[#050B18] dark:bg-white px-4 text-xs font-semibold text-white dark:text-[#050B18] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
                    >
                      {isSavedOffline ? (
                        <FileText className="w-4 h-4" />
                      ) : (
                        <Download className="w-4 h-4" />
                      )}
                      {isSavedOffline ? 'Download Again (Cached)' : 'Download to Phone'}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};

// =============================================================================
// 4. Anonymous Suggestion & Grievance Box
// =============================================================================
const AnonymousFeedbackPanel: React.FC = () => {
  const {
    user,
    isAdmin,
    feedbackList,
    submitAnonymousFeedback,
    updateFeedbackAdmin,
    openAuthModal,
  } = useGateway();

  const [category, setCategory] = useState<
    'Suggestion' | 'Academic' | 'Event Idea' | 'Facility' | 'Grievance'
  >('Suggestion');
  const [department, setDepartment] = useState<'EE' | 'BMET' | 'General'>('General');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      openAuthModal('signin');
      return;
    }
    setSending(true);
    try {
      await submitAnonymousFeedback({ category, subject, message, department });
      setSubject('');
      setMessage('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      <form
        onSubmit={handleSubmit}
        className="lg:col-span-6 glass-panel rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#E5C67E]/15 text-[#9A7426] dark:text-[#E5C67E] border border-[#E5C67E]/35 flex items-center justify-center shrink-0">
            <Lock className="w-5 h-5" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#050B18] dark:text-white">
              Anonymous Suggestion &amp; Grievance Box
            </h2>
            <p className="text-xs text-slate-700 dark:text-[#CBD5E1] mt-0.5">
              Zero identity metadata (no name, email, roll number, or UID) is stored on your submission. Readable strictly by Executive Admins.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Category
            </label>
            <select
              value={category}
              onChange={(e) =>
                setCategory(
                  e.target.value as
                    | 'Suggestion'
                    | 'Academic'
                    | 'Event Idea'
                    | 'Facility'
                    | 'Grievance'
                )
              }
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            >
              {(['Suggestion', 'Academic', 'Event Idea', 'Facility', 'Grievance'] as const).map(
                (c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                )
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
              Department Scope
            </label>
            <select
              value={department}
              onChange={(e) => setDepartment(e.target.value as 'EE' | 'BMET' | 'General')}
              className="w-full min-h-[42px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3 text-sm text-[#050B18] dark:text-white"
            >
              <option value="General">General Society</option>
              <option value="EE">Electrical Engineering (EE)</option>
              <option value="BMET">Biomedical Engineering (BMET)</option>
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
            Subject
          </label>
          <input
            type="text"
            required
            minLength={2}
            maxLength={140}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Brief title of your suggestion or concern"
            className="w-full min-h-[44px] rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 px-3.5 text-sm text-[#050B18] dark:text-white"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-[#CBD5E1] mb-1">
            Detailed Message
          </label>
          <textarea
            rows={4}
            required
            minLength={5}
            maxLength={2000}
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Share constructive ideas, lab equipment issues, or campus grievances safely..."
            className="w-full rounded-xl bg-white dark:bg-[#050B18]/80 border border-slate-300 dark:border-white/15 p-3.5 text-sm text-[#050B18] dark:text-white"
          />
        </div>

        <button
          type="submit"
          disabled={sending}
          className="w-full min-h-[46px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#050B18] dark:bg-white text-white dark:text-[#050B18] text-sm font-semibold hover:opacity-90 disabled:opacity-50 shadow-sm"
        >
          <Send className="w-4 h-4" />
          {sending ? 'Encrypting & Sending...' : 'Submit Anonymously'}
        </button>
      </form>

      <div className="lg:col-span-6 space-y-4">
        {isAdmin ? (
          <div className="glass-executive rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-[#050B18] dark:text-white">
                Executive Grievance Triage ({feedbackList.length})
              </h3>
              <span className="text-xs text-[#9A7426] dark:text-[#E5C67E] font-semibold">
                Admin Eyes Only
              </span>
            </div>

            {feedbackList.length === 0 ? (
              <p className="text-sm text-slate-600 dark:text-[#CBD5E1]">
                No anonymous submissions in the queue yet.
              </p>
            ) : (
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1">
                {feedbackList.map((fb) => (
                  <div
                    key={fb.id}
                    className="rounded-xl bg-slate-50 dark:bg-[#050B18]/65 border border-slate-200 dark:border-white/12 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 dark:text-[#CBD5E1]">
                        {fb.category} · {fb.department}
                      </span>
                      <span className="capitalize font-semibold text-[#9A7426] dark:text-[#E5C67E]">
                        Status: {fb.status}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-[#050B18] dark:text-white">
                      {fb.subject}
                    </p>
                    <p className="text-xs text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
                      {fb.message}
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {(['new', 'reviewed', 'resolved'] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() =>
                            void updateFeedbackAdmin(fb.id, st, fb.adminNote || `Marked ${st}`)
                          }
                          className={`min-h-[34px] px-3 rounded-lg text-xs font-semibold capitalize ${
                            fb.status === st
                              ? 'bg-[#050B18] dark:bg-white text-white dark:text-[#050B18]'
                              : 'bg-white dark:bg-white/5 border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#CBD5E1]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="glass-executive rounded-2xl p-6 space-y-3">
            <h3 className="text-lg font-bold text-[#050B18] dark:text-white">
              Privacy &amp; Fair Review Guarantee
            </h3>
            <p className="text-sm text-slate-700 dark:text-[#CBD5E1] leading-relaxed">
              Every submission placed in this box is routed exclusively to the President, Vice President, and Faculty Supervisor. Your identity is never attached to the record, ensuring safe academic feedback and constructive departmental growth aligned with UAJK campus discipline.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
