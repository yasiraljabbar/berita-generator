// Author: Habib Ismail Al Qadri
import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useDragControls } from 'motion/react';
import { Search, Filter, Calendar, Clock, ChevronRight, FileText, Share2, MoreVertical, X, Trash2, Volume2, VolumeX, Download, Edit3, Save, BookOpen, Minimize2, Image as ImageIcon, Copy } from 'lucide-react';
import jsPDF from 'jspdf';
import { Document, Packer, Paragraph, TextRun, HeadingLevel } from 'docx';
import { saveAs } from 'file-saver';
import ReactMarkdown from 'react-markdown';
import { marked } from 'marked';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { toPng } from 'html-to-image';

export default function NewsList() {
  const { user } = useAuth();
  const dragControls = useDragControls();
  const [selectedNews, setSelectedNews] = useState<any | null>(null);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [deleteModal, setDeleteModal] = useState<string | null>(null);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'info'|'success'|'error'}>({ isOpen: false, title: '', message: '', type: 'info' });
  const [newsItems, setNewsItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isPlayingCode, setIsPlayingCode] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isFocusMode, setIsFocusMode] = useState(false);
  const [newsViewMode, setNewsViewMode] = useState<'visual' | 'raw'>('visual');
  const [editedNewsData, setEditedNewsData] = useState({ title: '', content: '', summary: '', tags: [] as string[] });

  // Removed useBackHandler - no longer needed

  const fetchNews = async () => {
    try {
      setLoading(true);
      const res = await api.news.list();
      const items: any[] = [];
      (res.data || []).forEach((item: any) => {
        let dateStr = '-';
        let timeStr = '-';
        if (item.created_at) {
          const date = new Date(item.created_at);
          dateStr = date.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' });
          timeStr = date.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
        }
        
        let publishStatus = item.publish_status;
        if (publishStatus === 'scheduled' && item.schedule_date && item.schedule_time) {
          const scheduleDateTime = new Date(`${item.schedule_date}T${item.schedule_time}`);
          if (new Date() >= scheduleDateTime) {
            publishStatus = 'published';
            api.news.update(item.id, { publishStatus: 'published' }).catch(console.error);
          }
        }

        let statusDisplay = 'Draft';
        if (publishStatus === 'published') statusDisplay = 'Terpublikasi';
        else if (publishStatus === 'scheduled') statusDisplay = 'Dijadwalkan';

        let tags: string[] = [];
        try { tags = JSON.parse(item.tags || '[]'); } catch {}

        items.push({
          ...item,
          id: String(item.id),
          title: item.title || 'Untitled News',
          category: tags[0] || 'Umum',
          status: statusDisplay,
          date: dateStr,
          time: timeStr,
          platforms: ['T', 'L'],
          content: item.content || '',
          summary: item.summary || '',
          tags,
          meta_title: item.meta_title || '',
          meta_description: item.meta_description || '',
          keywords: item.keywords || '',
          social_caption: item.social_caption || '',
        });
      });
      setNewsItems(items);
    } catch (e) {
      console.error('Error fetching news:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  const handlePublish = async () => {
    if (!selectedNews) return;
    try {
      await api.news.update(Number(selectedNews.id), { publishStatus: 'published' });
      setShowPublishModal(false);
      setSelectedNews(null);
      fetchNews();
      setAlertConfig({ isOpen: true, title: 'Berhasil', message: 'Berita berhasil dipublikasikan!', type: 'success' });
    } catch (e) {
      console.error('Error publishing:', e);
    }
  };

  const handleUpdateContent = async () => {
    if (!selectedNews) return;
    try {
      await api.news.update(Number(selectedNews.id), {
        title: editedNewsData.title,
        content: editedNewsData.content,
        summary: editedNewsData.summary,
        tags: editedNewsData.tags,
      });
      setIsEditing(false);
      setSelectedNews({ ...selectedNews, title: editedNewsData.title, content: editedNewsData.content, summary: editedNewsData.summary, tags: editedNewsData.tags });
      setNewsItems(items => items.map(item => item.id === selectedNews.id ? { ...item, title: editedNewsData.title, content: editedNewsData.content, summary: editedNewsData.summary, tags: editedNewsData.tags } : item));
      setAlertConfig({ isOpen: true, title: 'Tersimpan', message: 'Pemutakhiran berita berhasil disimpan.', type: 'success' });
    } catch (e) {
      console.error('Error updating:', e);
    }
  };

  const handleDownloadWord = async () => {
    if (!selectedNews) return;

    const docx = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: selectedNews.title,
              heading: HeadingLevel.HEADING_1,
            }),
            new Paragraph({
              text: `\n${selectedNews.date} | ${selectedNews.time} | ${selectedNews.status.toUpperCase()}\n\n`,
            }),
            ...selectedNews.content
              .replace(/\*\*(.*?)\*\*/g, '$1')
              .replace(/\*(.*?)\*/g, '$1')
              .split('\n\n')
              .map((paragraphText: string) => new Paragraph({ text: paragraphText })),
          ],
        },
      ],
    });

    const buffer = await Packer.toBlob(docx);
    saveAs(buffer, `${selectedNews.title.substring(0, 30).replace(/[^a-z0-9]/gi, '_') || 'Berita'}.docx`);
  };

  const handleDownloadPDF = () => {
    if (!selectedNews) return;
    const docPdf = new jsPDF();
    const margin = 15;
    
    // Improve PDF styling to look more professional
    docPdf.setFontSize(22);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setTextColor(20, 30, 40);
    const titleLines = docPdf.splitTextToSize(selectedNews.title, 170);
    docPdf.text(titleLines, 20, 25);
    
    // Add date/status header
    docPdf.setFontSize(10);
    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(100, 110, 120);
    docPdf.text(`${selectedNews.date} | ${selectedNews.time} | ${selectedNews.status.toUpperCase()}`, 20, 25 + (titleLines.length * 8) + 5);

    // Separator line
    docPdf.setDrawColor(220, 226, 230);
    docPdf.setLineWidth(0.5);
    docPdf.line(20, 25 + (titleLines.length * 8) + 10, 190, 25 + (titleLines.length * 8) + 10);
    
    docPdf.setFontSize(11);
    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(40, 50, 60);
    
    const plainText = selectedNews.content
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#+\s+(.*?)/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1');
      
    const contentLines = docPdf.splitTextToSize(plainText, 170);
    
    // Support multi-page if content is too long
    let pageHeight = docPdf.internal.pageSize.height;
    let yPos = 25 + (titleLines.length * 8) + 20;

    contentLines.forEach((line: string) => {
      if (yPos > pageHeight - 20) {
        docPdf.addPage();
        yPos = 20; // reset y position
      }
      docPdf.text(line, 20, yPos);
      yPos += 6; // Standard line height
    });
    
    docPdf.save(`${selectedNews.title.substring(0, 30).replace(/[^a-z0-9]/gi, '_') || 'Berita'}.pdf`);
  };

  const handleSmartShare = () => {
    if (!selectedNews) return;
    const shareTitle = `📰 ${selectedNews.title}`;
    const shareText = `${selectedNews.content}

${selectedNews.tags?.length ? `Tags: ${selectedNews.tags.map((t: string) => `#${t}`).join(' ')}` : ''}

Baca selengkapnya di Generator Berita!`;

    if (navigator.share) {
      navigator.share({ 
        title: shareTitle, 
        text: `${shareTitle}\n\n${shareText}` 
      }).catch(() => {});
    } else {
      setAlertConfig({ isOpen: true, title: 'Tidak Dukung', message: 'Fitur bagikan tidak didukung di browser ini.', type: 'info' });
    }
  };

  const handleDownloadSummaryAsImage = async () => {
    const summaryNode = document.getElementById('summary-to-share');
    if (!summaryNode) return;
    try {
      const dataUrl = await toPng(summaryNode, { backgroundColor: '#ffffff', quality: 0.95 });
      const link = document.createElement('a');
      link.download = `Ringkasan-${selectedNews.title}.png`;
      link.href = dataUrl;
      link.click();
    } catch (e) {
      setAlertConfig({ isOpen: true, type: 'error', title: 'Gagal', message: 'Gagal mengekspor gambar ringkasan.' });
    }
  };

  const handleTTS = () => {
    if (!selectedNews) return;
    
    if (isPlayingCode) {
      window.speechSynthesis.cancel();
      setIsPlayingCode(false);
      return;
    }

    const plainText = selectedNews.content
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#+\s+(.*?)/g, '$1');
      
    const utterance = new SpeechSynthesisUtterance(plainText);
    utterance.lang = 'id-ID';
    utterance.onend = () => setIsPlayingCode(false);
    window.speechSynthesis.speak(utterance);
    setIsPlayingCode(true);
  };

  useEffect(() => {
    return () => {
      window.speechSynthesis.cancel();
    };
  }, []);

  const handleDelete = async () => {
    if (!deleteModal) return;
    try {
      await api.news.delete(Number(deleteModal));
      setDeleteModal(null);
      if (selectedNews?.id === deleteModal) setSelectedNews(null);
      fetchNews();
    } catch (e) {
      console.error('Error deleting:', e);
    }
  };

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('Semua');
  const [showFilterOptions, setShowFilterOptions] = useState(false);

  const filteredNews = newsItems.filter(news => {
    const matchesSearch = news.title.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          news.category.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'Semua' || news.status === filterStatus;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <>
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="flex flex-col min-h-full bg-slate-50 relative pb-32"
    >
      {/* Header */}
      <div className="px-6 pt-6 pb-3 bg-white sticky top-0 z-10 border-b border-slate-100 flex items-center justify-between">
        <h1 className="text-[18px] font-bold text-slate-900 tracking-tight">Daftar Berita</h1>
        <div className="relative">
          <button 
            onClick={() => setShowFilterOptions(!showFilterOptions)} 
            className={`p-2 -mr-2 rounded-full transition-colors ${showFilterOptions ? 'bg-slate-100 text-[#0056FF]' : 'hover:bg-slate-100 text-slate-800'}`}
          >
            <Filter size={20} />
          </button>
          
          <AnimatePresence>
            {showFilterOptions && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 top-full mt-2 w-48 bg-white rounded-[16px] shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-slate-100 py-2 z-20"
              >
                {['Semua', 'Draft', 'Dijadwalkan', 'Terpublikasi'].map(statusOption => (
                  <button
                    key={statusOption}
                    onClick={() => { setFilterStatus(statusOption); setShowFilterOptions(false); }}
                    className={`w-full text-left px-4 py-2 text-[14px] font-medium transition-colors ${filterStatus === statusOption ? 'text-[#0056FF] bg-[#0056FF]/5' : 'text-slate-700 hover:bg-slate-50'}`}
                  >
                    {statusOption}
                  </button>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
          <input 
            type="text" 
            placeholder="Cari berita..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-slate-200 rounded-[16px] pl-11 pr-4 py-3.5 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400 shadow-sm"
          />
        </div>

        {/* List */}
        <div className="space-y-4">
          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : filteredNews.length === 0 ? (
            <div className="text-center text-slate-500 py-10">
              {searchQuery ? 'Berita tidak ditemukan.' : 'Belum ada berita yang dibuat.'}
            </div>
          ) : (
            filteredNews.map((news) => (
              <motion.div
                whileTap={{ scale: 0.98 }}
                key={news.id}
                onClick={() => { setSelectedNews(news); setNewsViewMode('visual'); }}
                className="bg-white rounded-[20px] p-5 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 transition-all cursor-pointer hover:shadow-md relative group"
              >
                <div className="flex justify-between items-start mb-3">
                  <span className="text-[11px] font-bold text-[#0056FF] bg-[#0056FF]/10 px-2.5 py-1 rounded-md uppercase tracking-wider">{news.category}</span>
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-bold px-2.5 py-1 rounded-md ${
                      news.status === 'Dijadwalkan' ? 'bg-orange-50 text-orange-600' :
                      news.status === 'Terpublikasi' ? 'bg-emerald-50 text-emerald-600' :
                      'bg-slate-100 text-slate-600'
                    }`}>
                      {news.status}
                    </span>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setDeleteModal(news.id); }}
                      className="p-1.5 bg-red-50 text-red-500 rounded-md hover:bg-red-100 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
                <h3 className="text-[16px] font-bold text-slate-900 leading-[1.3] mb-3">{news.title}</h3>
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div className="flex items-center gap-4 text-slate-500">
                    <span className="flex items-center gap-1.5 text-[12px] font-medium"><Calendar size={14} /> {news.date}</span>
                    <span className="flex items-center gap-1.5 text-[12px] font-medium"><Clock size={14} /> {news.time}</span>
                  </div>
                  {news.platforms.length > 0 && (
                    <div className="flex -space-x-1">
                       {news.platforms.map((p: string, i: number) => (
                         <div key={i} className="w-6 h-6 rounded-full bg-slate-900 flex items-center justify-center text-[10px] font-bold text-white border-2 border-white">{p}</div>
                       ))}
                    </div>
                  )}
                </div>
              </motion.div>
            ))
          )}
        </div>
      </div>
    </motion.div>

      {/* Detail Modal */}
      <AnimatePresence>
        {selectedNews && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-slate-900/60 z-[100] backdrop-blur-sm"
              onClick={() => setSelectedNews(null)}
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              drag="y"
              dragConstraints={{ top: 0, bottom: 0 }}
              dragElastic={0.2}
              dragControls={dragControls}
              dragListener={false}
              onDragEnd={(e, info) => {
                if (info.offset.y > 100) {
                  setSelectedNews(null);
                  setIsFocusMode(false);
                  setIsEditing(false);
                }
              }}
              className="fixed inset-x-0 bottom-0 bg-white rounded-t-[32px] z-[110] flex flex-col shadow-2xl pt-8 pb-0 px-6 h-[85dvh] overflow-hidden"
            >
              <div 
                className="absolute top-0 left-1/2 -translate-x-1/2 cursor-grab active:cursor-grabbing touch-none z-[120]"
                onPointerDown={(e) => dragControls.start(e)}
              >
                <svg width="140" height="32" viewBox="0 0 140 32" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_4px_10px_rgba(0,163,255,0.3)]">
                  <path d="M0 0 H140 C110 0 100 28 73 31 C71 31.2 69 31.2 67 31 C40 28 30 0 0 0 Z" fill="url(#drag_gradient)"/>
                  <path d="M62 10 L70 16 L78 10" stroke="white" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" opacity="0.9"/>
                  <path d="M64 16 L70 21 L76 16" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" opacity="0.5"/>
                  <defs>
                    <linearGradient id="drag_gradient" x1="0" y1="0" x2="140" y2="0" gradientUnits="userSpaceOnUse">
                      <stop stopColor="#0056FF" />
                      <stop offset="1" stopColor="#00A3FF" />
                    </linearGradient>
                  </defs>
                </svg>
              </div>
              
              <div className={`flex-1 overflow-y-auto scrollbar-hide ${isFocusMode || selectedNews.status === 'Terpublikasi' ? 'pb-24' : 'pb-[max(1.5rem,env(safe-area-inset-bottom))]'}`}>
                <div className="flex items-center mb-5 mt-6">
                  {!isFocusMode && <span className={`text-[12px] font-bold px-3 py-1.5 rounded-md whitespace-nowrap self-start ${
                    selectedNews.status === 'Dijadwalkan' ? 'bg-orange-50 text-orange-600' :
                    selectedNews.status === 'Terpublikasi' ? 'bg-emerald-50 text-emerald-600' :
                    'bg-slate-100 text-slate-600'
                  }`}>
                    {selectedNews.status}
                  </span>}
                </div>

                {isEditing ? (
                  <input
                    type="text"
                    value={editedNewsData.title}
                    onChange={(e) => setEditedNewsData({ ...editedNewsData, title: e.target.value })}
                    className="w-full text-[24px] font-bold text-slate-900 leading-tight mb-4 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                  />
                ) : (
                  <h2 className={`${isFocusMode ? 'text-[28px]' : 'text-[24px]'} font-bold text-slate-900 leading-tight mb-4 transition-all duration-300`}>{selectedNews.title}</h2>
                )}
                
                {!isFocusMode && (
                  <div className="flex items-center gap-4 text-slate-500 mb-6 bg-slate-50 p-4 rounded-2xl">
                    <span className="flex items-center gap-2 text-[13px] font-medium"><Calendar size={16} className="text-[#0056FF]" /> {selectedNews.date}</span>
                    <span className="flex items-center gap-2 text-[13px] font-medium"><Clock size={16} className="text-[#0056FF]" /> {selectedNews.time}</span>
                  </div>
                )}
                
                {!isFocusMode && !isEditing && (
                  <div className="flex border border-slate-100 mb-6 bg-slate-50/50 rounded-[12px] p-1 gap-1 relative z-0 mt-4">
                     <div className="absolute inset-y-1 w-[calc(50%-4px)] bg-white rounded-[10px] shadow-sm transition-transform duration-300 ease-in-out -z-10" style={{ transform: newsViewMode === 'visual' ? 'translateX(0)' : 'translateX(100%)', left: '4px' }}></div>
                     <button 
                       onClick={() => setNewsViewMode('visual')}
                       className={`flex-1 py-2.5 text-[13px] font-bold text-center rounded-[10px] transition-colors ${newsViewMode === 'visual' ? 'text-[#0056FF]' : 'text-slate-500'}`}
                     >Visual (Publikasi)</button>
                     <button 
                       onClick={() => setNewsViewMode('raw')}
                       className={`flex-1 py-2.5 text-[13px] font-bold text-center rounded-[10px] transition-colors ${newsViewMode === 'raw' ? 'text-[#0056FF]' : 'text-slate-500'}`}
                     >Mentahan (Teks)</button>
                  </div>
                )}

                {isEditing ? (
                  <textarea
                    value={editedNewsData.content}
                    onChange={(e) => setEditedNewsData({ ...editedNewsData, content: e.target.value })}
                    rows={15}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium leading-relaxed mb-6"
                  />
                ) : newsViewMode === 'raw' ? (
                  <div className="bg-slate-900 border border-slate-800 rounded-[20px] mb-6 overflow-hidden relative">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800 bg-slate-950">
                      <span className="text-[12px] font-medium text-slate-400">Teks Mentahan Berita (HTML)</span>
                      <button onClick={() => {
                        try {
                          const rawHTML = `<h1>${selectedNews.title}</h1>\n\n${selectedNews.summary ? `<p><strong>Ringkasan:</strong> ${selectedNews.summary}</p>\n\n` : ''}${marked.parse(selectedNews.content || '')}`;
                          navigator.clipboard.writeText(rawHTML);
                          setAlertConfig({ isOpen: true, title: 'Disalin', message: 'Teks HTML berhasil disalin.', type: 'success' });
                        } catch(e){}
                      }} className="text-slate-400 hover:text-white transition-colors flex items-center gap-1.5 text-[12px] font-medium bg-slate-800 hover:bg-slate-700 px-3 py-1.5 rounded-lg">
                        <Copy size={14}/> Salin Semua HTML
                      </button>
                    </div>
                    <textarea 
                      readOnly
                      value={`<h1>${selectedNews.title}</h1>\n\n${selectedNews.summary ? `<p><strong>Ringkasan:</strong> ${selectedNews.summary}</p>\n\n` : ''}${marked.parse(selectedNews.content || '')}`}
                      className="w-full bg-slate-900 text-slate-300 font-mono text-[13px] p-5 min-h-[400px] outline-none resize-y leading-relaxed"
                    />
                  </div>
                ) : (
                  <div className={`${isFocusMode ? 'text-[18px]' : 'text-[15.5px]'} text-slate-800 leading-[1.85] font-medium transition-all duration-300 [&>p]:mb-5 [&>h1]:font-bold [&>h1]:text-[24px] [&>h1]:text-slate-900 [&>h1]:mt-8 [&>h1]:mb-4 [&>h2]:font-bold [&>h2]:text-[20px] [&>h2]:text-slate-900 [&>h2]:mt-8 [&>h2]:mb-4 [&>h3]:font-bold [&>h3]:text-[18px] [&>h3]:text-slate-900 [&>h3]:mt-6 [&>h3]:mb-3 [&>ul]:list-disc [&>ul]:ml-6 [&>ul]:mb-5 [&>ul>li]:mb-2 [&>ul>li]:pl-1 [&>ol]:list-decimal [&>ol]:ml-6 [&>ol]:mb-5 [&>ol>li]:mb-2 [&>ol>li]:pl-1 [&>strong]:font-bold [&>strong]:text-slate-900 [&>blockquote]:border-l-4 [&>blockquote]:border-[#0056FF] [&>blockquote]:bg-[#0056FF]/5 [&>blockquote]:py-2 [&>blockquote]:pl-4 [&>blockquote]:pr-3 [&>blockquote]:mb-5 [&>blockquote]:italic [&>blockquote]:text-slate-700 [&>blockquote]:rounded-r-lg`}>
                    <ReactMarkdown>{selectedNews.content.replace(/\n(?![\n])/g, '\n\n')}</ReactMarkdown>
                  </div>
                )}
                
                {/* Summary Section */}
                {!isFocusMode && newsViewMode !== 'raw' && (
                  <div className="mt-8 mb-6">
                    <h4 className="text-[14px] font-bold text-slate-900 mb-3 flex items-center gap-2"><FileText size={18} className="text-[#0056FF]"/> Ringkasan Eksekutif</h4>
                    {isEditing ? (
                      <textarea
                        value={editedNewsData.summary}
                        onChange={(e) => setEditedNewsData({ ...editedNewsData, summary: e.target.value })}
                        rows={4}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium leading-relaxed"
                      />
                    ) : selectedNews.summary ? (
                      <div className="p-5 bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 rounded-2xl relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-1 h-full bg-[#0056FF]"></div>
                        <div className="text-[14px] text-slate-700 leading-relaxed m-0 [&>p]:mb-2 last:[&>p]:mb-0"><ReactMarkdown>{selectedNews.summary.replace(/\n(?![\n])/g, '\n\n')}</ReactMarkdown></div>
                      </div>
                    ) : null}
                  </div>
                )}
                
                {!isFocusMode && (selectedNews.meta_title || selectedNews.social_caption) && (
                  <div className="mt-4 mb-6 space-y-4">
                    {selectedNews.meta_title && (
                      <div className="bg-white border text-sm border-slate-200 p-4 rounded-2xl shadow-sm">
                        <h4 className="font-bold text-slate-900 mb-2">🔍 SEO Metadata</h4>
                        <div className="space-y-1">
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Title:</span> {selectedNews.meta_title}</p>
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Deskripsi:</span> {selectedNews.meta_description}</p>
                          <p className="text-slate-600"><span className="font-semibold text-slate-800">Keywords:</span> {selectedNews.keywords}</p>
                        </div>
                      </div>
                    )}
                    {selectedNews.social_caption && (
                      <div className="bg-blue-50/50 border text-sm border-blue-100 p-4 rounded-2xl">
                        <h4 className="font-bold text-slate-900 mb-2 flex items-center gap-2"><Share2 size={14}/> Caption Sosial Media</h4>
                        <p className="text-slate-700 whitespace-pre-wrap leading-relaxed">{selectedNews.social_caption}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className={`flex flex-wrap items-center gap-2.5 w-full pt-6 border-t border-slate-100 ${!isFocusMode ? 'mt-4 mb-4' : 'mt-8'}`}>
                   {isEditing ? (
                     <div className="flex flex-wrap items-center gap-2.5 w-full">
                       <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-slate-500 hover:bg-slate-100 rounded-lg text-sm font-bold transition-colors whitespace-nowrap">Batal</button>
                       <button onClick={handleUpdateContent} className="px-3 py-1.5 bg-[#0056FF] text-white hover:bg-blue-700 rounded-lg text-sm font-bold transition-colors flex items-center gap-1.5 whitespace-nowrap"><Save size={16}/> Simpan</button>
                     </div>
                   ) : (
                     <div className="flex items-center gap-2.5 overflow-x-auto pb-2 scrollbar-hide w-full">
                       <button onClick={handleDownloadPDF} title="Download PDF" className="p-2 sm:p-2.5 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors shrink-0 flex items-center gap-1"><Download size={14} className="sm:hidden" /><span className="text-[12px] font-bold">PDF</span></button>
                       <button onClick={handleDownloadWord} title="Download Word" className="p-2 sm:p-2.5 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors shrink-0 flex items-center gap-1"><Download size={14} className="sm:hidden" /><span className="text-[12px] font-bold">DOCX</span></button>
                       <button onClick={handleDownloadSummaryAsImage} title="Export Ringkasan Gambar" className="p-2 sm:p-2.5 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors shrink-0"><ImageIcon size={18}/></button>
                       <button onClick={() => setIsFocusMode(!isFocusMode)} title={isFocusMode ? "Mode Biasa" : "Mode Baca"} className={`p-2 sm:p-2.5 rounded-full transition-colors shrink-0 ${isFocusMode ? 'bg-[#0056FF] text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}><BookOpen size={18}/></button>
                       <button onClick={handleTTS} title="Dengarkan Berita" className={`p-2 sm:p-2.5 rounded-full transition-colors shrink-0 ${isPlayingCode ? 'bg-blue-50 text-[#0056FF]' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}>{isPlayingCode ? <VolumeX size={18}/> : <Volume2 size={18}/>}</button>
                       {!isFocusMode && <button onClick={() => { setEditedNewsData({ title: selectedNews.title, content: selectedNews.content, summary: selectedNews.summary || '', tags: selectedNews.tags || [] }); setIsEditing(true); }} title="Edit Berita" className="p-2 sm:p-2.5 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors shrink-0"><Edit3 size={18}/></button>}
                       {!isFocusMode && <button onClick={handleSmartShare} className="p-2 sm:p-2.5 bg-slate-100 rounded-full text-slate-600 hover:bg-slate-200 transition-colors shrink-0"><Share2 size={18} /></button>}
                       {!isFocusMode && <button onClick={() => setDeleteModal(selectedNews.id)} className="p-2 sm:p-2.5 bg-red-50 text-red-500 rounded-full hover:bg-red-100 transition-colors shrink-0"><Trash2 size={18} /></button>}
                     </div>
                   )}
                </div>
                
                {/* Hidden Export Node */}
                <div className="absolute top-[-9999px] left-[-9999px]">
                  <div id="summary-to-share" className="w-[600px] p-8 bg-white">
                    <div className="flex items-center gap-2 text-[#0056FF] mb-3 font-bold text-[14px]">
                      <FileText size={20} />
                      Ringkasan Berita
                    </div>
                    <h2 className="text-[24px] font-bold text-slate-900 mb-5 leading-[1.3]">{selectedNews.title}</h2>
                    {selectedNews.summary && (
                      <div className="p-6 bg-blue-50 rounded-2xl mb-6 text-[15px] text-slate-800 leading-[1.7] border border-blue-100/50 shadow-sm">
                        <ReactMarkdown>{selectedNews.summary.replace(/\n(?![\n])/g, '\n\n')}</ReactMarkdown>
                      </div>
                    )}
                    <div className="pt-5 border-t border-slate-100 text-[13px] text-slate-500 font-medium flex justify-between items-center">
                      <span className="font-bold text-slate-800">Generator Berita AI</span>
                      <span>{selectedNews.date}</span>
                    </div>
                  </div>
                </div>

                {/* Tags Section */}
                {!isFocusMode && (
                  <div className="mb-6">
                    {isEditing ? (
                      <>
                        <h4 className="text-[14px] font-bold text-slate-900 mb-3 flex items-center gap-2">Tags / Label</h4>
                        <input
                        type="text"
                        value={editedNewsData.tags.join(', ')}
                        onChange={(e) => setEditedNewsData({...editedNewsData, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)})}
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium"
                        placeholder="Pisahkan dengan koma (contoh: berita, teknologi, AI)"
                      />
                    </>
                  ) : selectedNews.tags && selectedNews.tags.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                      {selectedNews.tags.map((tag: string, i: number) => (
                        <span key={i} className="bg-[#0056FF]/10 text-[#0056FF] px-3 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider">
                          #{tag.replace(/\s+/g, '')}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  </div>
                )}
              </div>

              {selectedNews.status !== 'Terpublikasi' && !isFocusMode && (
                <div className="pt-4 border-t border-slate-100 bg-white pb-[max(1.5rem,env(safe-area-inset-bottom))]">
                  <button 
                    onClick={() => setShowPublishModal(true)}
                    className="w-full bg-[#0056FF] hover:bg-blue-700 text-white font-bold py-4 rounded-[16px] text-[16px] shadow-lg shadow-blue-500/20"
                  >
                    Publikasikan Sekarang
                  </button>
                </div>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <ConfirmModal
        isOpen={showPublishModal}
        title="Publikasikan Berita?"
        message="Berita ini akan segera diunggah ke semua platform media sosial yang terhubung."
        confirmText="Publikasikan"
        onConfirm={handlePublish}
        onCancel={() => setShowPublishModal(false)}
      />

      <ConfirmModal
        isOpen={!!deleteModal}
        title="Hapus Berita?"
        message="Berita ini akan dihapus permanen dan tidak dapat dikembalikan."
        confirmText="Hapus Berita"
        isDestructive={true}
        onConfirm={handleDelete}
        onCancel={() => setDeleteModal(null)}
      />

      <AlertModal
        isOpen={alertConfig.isOpen}
        title={alertConfig.title}
        message={alertConfig.message}
        type={alertConfig.type}
        onClose={() => setAlertConfig({ ...alertConfig, isOpen: false })}
      />
    </>
  );
}
