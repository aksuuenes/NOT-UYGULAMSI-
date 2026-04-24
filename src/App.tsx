/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Plus, 
  Search, 
  Trash2, 
  Tag as TagIcon, 
  Sparkles, 
  Menu, 
  X, 
  Clock,
  ChevronLeft,
  BookOpen,
  Edit3
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { format } from 'date-fns';
import { tr } from 'date-fns/locale';
import { Note } from './types';
import { suggestTitle, summarizeNote } from './services/geminiService';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [notes, setNotes] = useState<Note[]>(() => {
    const saved = localStorage.getItem('zihin_notes');
    return saved ? JSON.parse(saved) : [];
  });
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isPreview, setIsPreview] = useState(false);
  const [isAiLoading, setIsAiLoading] = useState(false);

  // Sync with localStorage
  useEffect(() => {
    localStorage.setItem('zihin_notes', JSON.stringify(notes));
  }, [notes]);

  const activeNote = notes.find(n => n.id === activeNoteId);

  const filteredNotes = useMemo(() => {
    return notes
      .filter(n => 
        n.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
        n.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
        n.tags.some(t => t.toLowerCase().includes(searchQuery.toLowerCase()))
      )
      .sort((a, b) => b.updatedAt - a.updatedAt);
  }, [notes, searchQuery]);

  const createNewNote = () => {
    const newNote: Note = {
      id: crypto.randomUUID(),
      title: 'Başlıksız Not',
      content: '',
      tags: [],
      createdAt: Date.now(),
      updatedAt: Date.now(),
      color: ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'][Math.floor(Math.random() * 5)]
    };
    setNotes([newNote, ...notes]);
    setActiveNoteId(newNote.id);
    setIsPreview(false);
  };

  const updateNote = (updates: Partial<Note>) => {
    if (!activeNoteId) return;
    setNotes(notes.map(n => 
      n.id === activeNoteId 
        ? { ...n, ...updates, updatedAt: Date.now() } 
        : n
    ));
  };

  const deleteNote = (id: string) => {
    if (confirm('Bu notu silmek istediğine emin misin?')) {
      setNotes(notes.filter(n => n.id !== id));
      if (activeNoteId === id) setActiveNoteId(null);
    }
  };

  const handleAiSuggestTitle = async () => {
    if (!activeNote || isAiLoading) return;
    setIsAiLoading(true);
    const suggestion = await suggestTitle(activeNote.content);
    updateNote({ title: suggestion });
    setIsAiLoading(false);
  };

  const handleAiSummarize = async () => {
    if (!activeNote || isAiLoading) return;
    setIsAiLoading(true);
    const summary = await summarizeNote(activeNote.content);
    updateNote({ content: `${activeNote.content}\n\n---\n**Özet:**\n${summary}` });
    setIsAiLoading(false);
  };

  return (
    <div className="flex h-screen bg-surface overflow-hidden">
      {/* Mobile Menu Toggle */}
      <button 
        onClick={() => setIsSidebarOpen(!isSidebarOpen)}
        className="lg:hidden fixed bottom-6 right-6 z-50 p-4 bg-brand text-white rounded-full shadow-lg"
      >
        {isSidebarOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar */}
      <motion.aside
        initial={false}
        animate={{ width: isSidebarOpen ? 320 : 0, opacity: isSidebarOpen ? 1 : 0 }}
        className={cn(
          "bg-white border-r border-gray-200 flex flex-col relative z-40 overflow-hidden",
          !isSidebarOpen && "hidden lg:flex" // Keep it minimal on desktop
        )}
      >
        <div className="p-6 border-bottom border-gray-100 flex items-center justify-between">
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <div className="w-8 h-8 bg-brand rounded-lg flex items-center justify-center text-white">
              <BookOpen size={18} />
            </div>
            Zihin
          </h1>
          <button 
            onClick={createNewNote}
            className="p-2 hover:bg-gray-100 rounded-lg text-gray-600 transition-colors"
          >
            <Plus size={20} />
          </button>
        </div>

        <div className="px-6 mb-6">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
            <input 
              type="text"
              placeholder="Notlarda ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 border border-transparent focus:border-brand/30 focus:bg-white rounded-xl py-2.5 pl-10 pr-4 outline-none transition-all text-sm"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-3 pb-6">
          <div className="space-y-1">
            {filteredNotes.map(note => (
              <button
                key={note.id}
                onClick={() => {
                  setActiveNoteId(note.id);
                  if (window.innerWidth < 1024) setIsSidebarOpen(false);
                }}
                className={cn(
                  "w-full text-left p-3 rounded-xl transition-all group flex flex-col gap-1",
                  activeNoteId === note.id 
                    ? "bg-brand/5 border-l-4 border-brand" 
                    : "hover:bg-gray-50 bg-transparent border-l-4 border-transparent"
                )}
              >
                <div className="flex justify-between items-start">
                  <h3 className={cn(
                    "font-medium line-clamp-1 flex-1 pr-2",
                    activeNoteId === note.id ? "text-brand" : "text-gray-900"
                  )}>
                    {note.title || 'Başlıksız Not'}
                  </h3>
                  <button 
                    onClick={(e) => { e.stopPropagation(); deleteNote(note.id); }}
                    className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-500 text-gray-400 transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-xs text-gray-400 line-clamp-1">
                  {note.content.substring(0, 100) || 'Henüz içerik yok...'}
                </p>
                <div className="flex items-center gap-2 mt-1">
                  <Clock size={10} className="text-gray-300" />
                  <span className="text-[10px] text-gray-400">
                    {format(note.updatedAt, 'd MMM HH:mm', { locale: tr })}
                  </span>
                </div>
              </button>
            ))}
            {filteredNotes.length === 0 && (
              <div className="text-center py-12 px-6">
                <p className="text-gray-400 text-sm">Not bulunamadı.</p>
              </div>
            )}
          </div>
        </div>
      </motion.aside>

      {/* Main Area */}
      <main className="flex-1 flex flex-col bg-white overflow-hidden relative">
        <AnimatePresence mode="wait">
          {activeNote ? (
            <motion.div 
              key={activeNote.id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex-1 flex flex-col h-full"
            >
              {/* Header */}
              <header className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <button 
                    onClick={() => setIsSidebarOpen(true)}
                    className={cn("p-2 hover:bg-gray-100 rounded-lg text-gray-500 lg:hidden", isSidebarOpen && "hidden")}
                  >
                    <ChevronLeft size={20} />
                  </button>
                  <div className="flex items-center gap-4">
                    <button 
                      onClick={() => setIsPreview(false)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                        !isPreview ? "bg-brand/10 text-brand" : "text-gray-500 hover:bg-gray-50"
                      )}
                    >
                      <Edit3 size={16} /> Düzenle
                    </button>
                    <button 
                      onClick={() => setIsPreview(true)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all",
                        isPreview ? "bg-brand/10 text-brand" : "text-gray-500 hover:bg-gray-50"
                      )}
                    >
                      <BookOpen size={16} /> Önizle
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <motion.button 
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={handleAiSummarize}
                    disabled={isAiLoading}
                    className="flex items-center gap-2 px-3 py-1.5 bg-brand/5 text-brand rounded-lg text-sm font-medium hover:bg-brand/10 disabled:opacity-50"
                  >
                    <Sparkles size={16} className={isAiLoading ? "animate-spin" : ""} />
                    AI Özet
                  </motion.button>
                </div>
              </header>

              <div className="flex-1 overflow-y-auto scroll-smooth">
                <div className="max-w-4xl mx-auto px-6 py-10 lg:px-12">
                  {!isPreview ? (
                    <div className="space-y-6">
                      <div className="relative group">
                        <input 
                          type="text"
                          value={activeNote.title}
                          onChange={(e) => updateNote({ title: e.target.value })}
                          placeholder="Not başlığı..."
                          className="w-full text-4xl font-bold font-display outline-none placeholder:text-gray-200 text-gray-900 bg-transparent"
                        />
                        <button 
                          onClick={handleAiSuggestTitle}
                          disabled={isAiLoading}
                          className="absolute -right-10 top-2 p-2 text-brand opacity-0 group-hover:opacity-100 hover:bg-brand/5 rounded-full transition-all disabled:opacity-50"
                          title="Başlık Öner"
                        >
                          <Sparkles size={18} className={isAiLoading ? "animate-spin" : ""} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2 flex-wrap">
                        <TagIcon size={14} className="text-gray-300" />
                        {activeNote.tags.map((tag, idx) => (
                          <span key={idx} className="bg-gray-100 text-gray-600 px-2.5 py-0.5 rounded-full text-xs font-medium flex items-center gap-1">
                            {tag}
                            <button onClick={() => updateNote({ tags: activeNote.tags.filter((_, i) => i !== idx) })} className="hover:text-red-500">
                              <X size={10} />
                            </button>
                          </span>
                        ))}
                        <input 
                          type="text"
                          placeholder="Etiket ekle..."
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const value = (e.target as HTMLInputElement).value.trim();
                              if (value && !activeNote.tags.includes(value)) {
                                updateNote({ tags: [...activeNote.tags, value] });
                                (e.target as HTMLInputElement).value = '';
                              }
                            }
                          }}
                          className="text-xs outline-none bg-transparent placeholder:text-gray-300 text-gray-500 border-b border-transparent focus:border-brand/20 py-1"
                        />
                      </div>

                      <textarea 
                        value={activeNote.content}
                        onChange={(e) => updateNote({ content: e.target.value })}
                        placeholder="Düşüncelerini buraya dök... (Markdown desteklenir)"
                        className="w-full min-h-[60vh] text-lg leading-relaxed outline-none resize-none placeholder:text-gray-200 text-gray-700 bg-transparent font-sans"
                      />
                    </div>
                  ) : (
                    <div className="markdown-body">
                      <h1 className="text-4xl font-bold font-display border-b pb-6 mb-8 text-gray-900">
                        {activeNote.title || 'Başlıksız Not'}
                      </h1>
                      <ReactMarkdown>{activeNote.content || '_Henüz bir içerik yazılmadı._'}</ReactMarkdown>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-surface/50">
              <motion.div 
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="max-w-md"
              >
                <div className="w-20 h-20 bg-brand/10 text-brand rounded-3xl flex items-center justify-center mx-auto mb-6">
                  <BookOpen size={40} />
                </div>
                <h2 className="text-2xl font-bold font-display text-gray-900 mb-2">Hoş Geldin!</h2>
                <p className="text-gray-500 mb-8">
                  Düşüncelerini organize etmeye başla. Hemen yeni bir not oluşturabilir veya eskileri gözden geçirebilirsin.
                </p>
                <button 
                  onClick={createNewNote}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-brand text-white rounded-xl font-medium hover:bg-brand/90 transition-all shadow-lg shadow-brand/20 active:scale-95"
                >
                  <Plus size={20} /> Yeni Not Oluştur
                </button>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
