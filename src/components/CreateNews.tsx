// Author: Habib Ismail Al Qadri
import { useState, useEffect } from 'react';
import { ArrowLeft, Sparkles, Send, Calendar, Clock, Share2, Tag, FileText, CheckCircle2, Volume2, VolumeX, Download, Edit3, Save } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import jsPDF from 'jspdf';
import ConfirmModal from './ConfirmModal';
import AlertModal from './AlertModal';
import { api } from '../lib/api';
import { useAuth } from '../lib/auth';
import { Document, Packer, Paragraph, HeadingLevel } from 'docx';
import { saveAs } from 'file-saver';

interface CreateNewsProps {
  onNavigate: (tab: string) => void;
}

export default function CreateNews({ onNavigate }: CreateNewsProps) {
  const { user } = useAuth();
  const [draftId, setDraftId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [formData, setFormData] = useState({
    who: '',
    what: sessionStorage.getItem('reusePrompt') || '',
    where: '',
    when: '',
    why: '',
    how: '',
    tone: 'Formal/Jurnalistik',
  });

  useEffect(() => {
    sessionStorage.removeItem('reusePrompt');
  }, []);

  const [isGenerating, setIsGenerating] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [isPlayingCode, setIsPlayingCode] = useState(false);
  const [generatedData, setGeneratedData] = useState<{
    title: string;
    content: string;
    summary: string;
    tags: string[];
    metaTitle?: string;
    metaDescription?: string;
    keywords?: string;
    socialCaption?: string;
  } | null>(null);

  const [schedule, setSchedule] = useState({ date: '', time: '' });
  const [scheduled, setScheduled] = useState(false);
  const [platforms, setPlatforms] = useState({
    twitter: true,
    facebook: false,
    linkedin: true,
    instagram: false,
  });

  const [showScheduleModal, setShowScheduleModal] = useState(false);
  const [showPublishModal, setShowPublishModal] = useState(false);
  const [alertConfig, setAlertConfig] = useState<{isOpen: boolean, title: string, message: string, type: 'success'|'error'|'info'}>({ isOpen: false, title: '', message: '', type: 'info' });

  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const apiKey = localStorage.getItem('geminiApiKey');
      const response = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, apiKey }),
      });
      
      const contentType = response.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error(`Server tidak merespon dengan JSON (Backend express mungkin tidak berjalan). Response status: ${response.status}`);
      }

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || `Server error: ${response.status}`);
      }
      if (data.error) throw new Error(data.error);

      setGeneratedData(data);
    } catch (error: any) {
      console.error(error);
      setAlertConfig({ isOpen: true, title: 'Gagal Menghasilkan', message: `Gagal menghasilkan berita:\n${error.message || 'Unknown error'}\n\nPastikan 5W1H terisi, API key valid, dan backend berjalan.`, type: 'error' });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleTogglePlatform = (platform: keyof typeof platforms) => {
    setPlatforms({ ...platforms, [platform]: !platforms[platform] });
  };

  const saveToDb = async (status: 'published' | 'scheduled' | 'draft') => {
    if (!generatedData) return;
    setIsSaving(true);
    try {
      const dbData = {
        who: formData.who || '',
        what: formData.what || '',
        where: formData.where || '',
        when: formData.when || '',
        why: formData.why || '',
        how: formData.how || '',
        title: generatedData.title || '',
        content: generatedData.content || '',
        summary: generatedData.summary || '',
        tags: generatedData.tags || [],
        metaTitle: generatedData.metaTitle || '',
        metaDescription: generatedData.metaDescription || '',
        keywords: generatedData.keywords || '',
        socialCaption: generatedData.socialCaption || '',
        scheduleDate: schedule.date || '',
        scheduleTime: schedule.time || '',
        publishStatus: status,
      };

      if (draftId) {
        await api.news.update(draftId, { ...dbData });
      } else {
        const res = await api.news.create({ ...dbData });
        setDraftId(res.data.id);
      }
      setLastSaved(new Date());
    } catch(error) {
      console.error('Error saving news:', error);
    }
  };

  useEffect(() => {
    if (!generatedData) return;
    const timeoutId = setTimeout(() => {
      saveToDb('draft');
    }, 1500);
    return () => clearTimeout(timeoutId);
  }, [generatedData, formData]);

  const handleScheduleClick = () => {
    if (!schedule.date || !schedule.time) {
      setAlertConfig({ isOpen: true, title: 'Jadwal Kosong', message: 'Pilih tanggal dan waktu untuk jadwal publikasi terlebih dahulu.', type: 'error' });
      return;
    }
    setShowScheduleModal(true);
  };

  const confirmSchedule = async () => {
    setShowScheduleModal(false);
    setScheduled(true);
    await saveToDb('scheduled');
    setTimeout(() => {
      setScheduled(false);
      onNavigate('home');
    }, 1500);
  };

  const handlePublishClick = () => {
    setShowPublishModal(true);
  };

  const confirmPublish = async () => {
    setShowPublishModal(false);
    await saveToDb('published');
    onNavigate('home');
  };

  const handleDownloadWord = async () => {
    if (!generatedData) return;

    const docx = new Document({
      sections: [
        {
          properties: {},
          children: [
            new Paragraph({
              text: generatedData.title,
              heading: HeadingLevel.HEADING_1,
            }),
            new Paragraph({
              text: `\n`,
            }),
            ...generatedData.content
              .replace(/\*\*(.*?)\*\*/g, '$1')
              .replace(/\*(.*?)\*/g, '$1')
              .split('\n\n')
              .map((paragraphText) => new Paragraph({ text: paragraphText })),
          ],
        },
      ],
    });

    const buffer = await Packer.toBlob(docx);
    saveAs(buffer, `${generatedData.title.substring(0, 30).replace(/[^a-z0-9]/gi, '_') || 'Berita'}.docx`);
  };

  const handleDownloadPDF = () => {
    if (!generatedData) return;
    const docPdf = new jsPDF();
    
    docPdf.setFontSize(22);
    docPdf.setFont('helvetica', 'bold');
    docPdf.setTextColor(20, 30, 40);
    const titleLines = docPdf.splitTextToSize(generatedData.title, 170);
    docPdf.text(titleLines, 20, 25);
    
    docPdf.setFontSize(10);
    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(100, 110, 120);
    const now = new Date();
    docPdf.text(`${now.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })} | ${now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} | DRAFT`, 20, 25 + (titleLines.length * 8) + 5);

    docPdf.setDrawColor(220, 226, 230);
    docPdf.setLineWidth(0.5);
    docPdf.line(20, 25 + (titleLines.length * 8) + 10, 190, 25 + (titleLines.length * 8) + 10);
    
    docPdf.setFontSize(11);
    docPdf.setFont('helvetica', 'normal');
    docPdf.setTextColor(40, 50, 60);
    
    const plainText = generatedData.content
      .replace(/\*\*(.*?)\*\*/g, '$1')
      .replace(/\*(.*?)\*/g, '$1')
      .replace(/#+\s+(.*?)/g, '$1')
      .replace(/`(.*?)`/g, '$1')
      .replace(/\[(.*?)\]\(.*?\)/g, '$1');
      
    const contentLines = docPdf.splitTextToSize(plainText, 170);
    
    let pageHeight = docPdf.internal.pageSize.height;
    let yPos = 25 + (titleLines.length * 8) + 20;

    contentLines.forEach((line: string) => {
      if (yPos > pageHeight - 20) {
        docPdf.addPage();
        yPos = 20;
      }
      docPdf.text(line, 20, yPos);
      yPos += 6;
    });
    
    docPdf.save(`${generatedData.title.substring(0, 30).replace(/[^a-z0-9]/gi, '_') || 'Berita'}.pdf`);
  };

  const handleTTS = () => {
    if (!generatedData) return;
    
    if (isPlayingCode) {
      window.speechSynthesis.cancel();
      setIsPlayingCode(false);
      return;
    }

    const plainText = generatedData.content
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

  return (
    <>
    <motion.div 
      initial={{ opacity: 0, x: 20 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -20 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col min-h-full bg-slate-50 relative pb-32"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 pt-6 pb-2 bg-white sticky top-0 z-10 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <button onClick={() => onNavigate('home')} className="p-2 rounded-full hover:bg-slate-100 text-slate-800 transition-colors">
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-[18px] font-bold text-slate-900 tracking-tight">Buat Berita</h1>
        </div>
        
        {(isSaving || lastSaved) && (
          <div className="text-[12px] text-slate-500 font-medium flex items-center gap-1.5 bg-slate-50 px-3 py-1.5 rounded-full border border-slate-200">
            {isSaving ? (
              <><div className="w-3 h-3 rounded-full border-2 border-slate-300 border-t-slate-500 animate-spin"></div> Menyimpan...</>
            ) : (
              <><span className="w-2 h-2 rounded-full bg-emerald-500 block"></span> Tersimpan {lastSaved?.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</>
            )}
          </div>
        )}
      </div>

      <div className="px-6 py-6 space-y-6">
        {/* Form 5W1H */}
        {!generatedData && (
          <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.3 }}
            className="bg-white rounded-[24px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100"
          >
            <h2 className="text-[18px] font-bold text-slate-900 mb-5 flex items-center gap-2">
              <Sparkles className="text-[#0056FF]" size={22} />
              Lengkapi 5W 1H
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Gaya/Nada Penulisan</label>
                <select name="tone" value={formData.tone} onChange={(e: any) => handleChange(e)} className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium cursor-pointer">
                  <option value="Formal/Jurnalistik">Formal/Jurnalistik</option>
                  <option value="Santai/Kasual">Santai/Kasual</option>
                  <option value="Sensasional/Clickbait">Sensasional/Clickbait</option>
                  <option value="Edukatif">Edukatif</option>
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">What (Apa yang terjadi?)</label>
                <textarea name="what" value={formData.what} onChange={handleChange} rows={2} placeholder="Misal: Peluncuran aplikasi baru..." className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all resize-none text-slate-800 font-medium placeholder-slate-400" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Who (Siapa?)</label>
                  <input type="text" name="who" value={formData.who} onChange={handleChange} placeholder="Tim ABC" className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">When (Kapan?)</label>
                  <input type="text" name="when" value={formData.when} onChange={handleChange} placeholder="Hari ini" className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400" />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Where (Di mana?)</label>
                  <input type="text" name="where" value={formData.where} onChange={handleChange} placeholder="Jakarta" className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400" />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">Why (Mengapa?)</label>
                  <input type="text" name="why" value={formData.why} onChange={handleChange} placeholder="Untuk efisiensi" className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all text-slate-800 font-medium placeholder-slate-400" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1.5 ml-1">How (Bagaimana ceritanya?)</label>
                <textarea name="how" value={formData.how} onChange={handleChange} rows={3} placeholder="Ceritakan detail kronologi atau cara kerjanya secara singkat..." className="w-full bg-slate-50 border border-slate-200 rounded-[14px] px-4 py-3 text-[14px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 focus:border-[#0056FF] transition-all resize-none text-slate-800 font-medium placeholder-slate-400" />
              </div>

              <motion.button
                whileTap={isGenerating ? {} : { scale: 0.98 }}
                onClick={handleGenerate}
                disabled={isGenerating || !formData.what || !formData.who}
                className="w-full mt-6 bg-[#0056FF] disabled:bg-[#0056FF]/50 hover:bg-blue-700 text-white font-semibold py-4 rounded-[16px] flex items-center justify-center gap-2 transition-all text-[16px] shadow-lg shadow-blue-500/20 disabled:shadow-none"
              >
                {isGenerating ? (
                   <span className="flex items-center gap-2"><Sparkles className="animate-pulse" size={20} /> Mengenerate Berita...</span>
                ) : (
                  <><Sparkles size={20} /> Buat Berita Otomatis</>
                )}
              </motion.button>
            </div>
          </motion.div>
        )}

        {/* Generated Result */}
        {generatedData && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            {/* Review Section */}
            <div className="bg-white rounded-[24px] overflow-hidden shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100">
                <div className="bg-[#0056FF]/5 px-5 py-4 border-b border-[#0056FF]/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                  <h3 className="font-bold text-slate-900 flex items-center gap-2"><FileText className="text-[#0056FF]" size={18}/> Draft Berita</h3>
                  <div className="flex flex-wrap items-center gap-2 py-1 w-full sm:w-auto justify-start sm:justify-end">
                    {isEditing ? (
                      <>
                        <button onClick={() => setIsEditing(false)} className="px-3 py-1.5 text-slate-500 hover:bg-slate-200 rounded-lg text-[13px] font-bold transition-colors whitespace-nowrap">Selesai Edit</button>
                      </>
                    ) : (
                      <>
                        <button onClick={handleDownloadPDF} title="Download PDF" className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors shrink-0 flex items-center gap-1.5 text-[12px] font-bold"><Download size={14}/> PDF</button>
                        <button onClick={handleDownloadWord} title="Download Word" className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors shrink-0 flex items-center gap-1.5 text-[12px] font-bold"><Download size={14}/> DOCX</button>
                        <button onClick={handleTTS} title="Dengarkan Berita" className={`p-2 ${isPlayingCode ? 'text-[#0056FF] bg-blue-50' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-200'} rounded-lg transition-colors shrink-0`}><span className="hidden sm:inline text-[12px] font-bold mr-1">{isPlayingCode ? 'Berhenti' : 'Dengarkan'}</span>{isPlayingCode ? <VolumeX size={16}/> : <Volume2 size={16}/>}</button>
                        <button onClick={() => setIsEditing(true)} title="Edit Teks" className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-200 rounded-lg transition-colors shrink-0 flex items-center gap-1.5 text-[12px] font-bold"><Edit3 size={14}/> Edit</button>
                        <div className="w-px h-5 bg-slate-300 mx-1 shrink-0 hidden sm:block"></div>
                        <button onClick={() => setGeneratedData(null)} className="text-[13px] font-bold text-[#0056FF] hover:bg-[#0056FF]/10 px-3 py-1.5 rounded-full transition-colors whitespace-nowrap shrink-0">Batal / Edit Ulang</button>
                      </>
                    )}
                  </div>
               </div>
               <div className="p-6">
                 {isEditing ? (
                    <input 
                      type="text" 
                      value={generatedData.title} 
                      onChange={(e) => setGeneratedData({...generatedData, title: e.target.value})}
                      className="w-full text-[20px] font-bold text-slate-900 mb-4 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2"
                    />
                 ) : (
                    <h2 className="text-[20px] font-bold text-slate-900 leading-[1.3] mb-4">{generatedData.title}</h2>
                 )}
                 
                 {isEditing ? (
                    <textarea 
                      value={generatedData.content} 
                      onChange={(e) => setGeneratedData({...generatedData, content: e.target.value})}
                      rows={12}
                      className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[14px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium leading-relaxed"
                    />
                 ) : (
                    <div className="text-[15.5px] text-slate-800 leading-[1.85] font-medium [&>p]:mb-5 [&>h1]:font-bold [&>h1]:text-[24px] [&>h1]:text-slate-900 [&>h1]:mt-8 [&>h1]:mb-4 [&>h2]:font-bold [&>h2]:text-[20px] [&>h2]:text-slate-900 [&>h2]:mt-8 [&>h2]:mb-4 [&>h3]:font-bold [&>h3]:text-[18px] [&>h3]:text-slate-900 [&>h3]:mt-6 [&>h3]:mb-3 [&>ul]:list-disc [&>ul]:ml-6 [&>ul]:mb-5 [&>ul>li]:mb-2 [&>ul>li]:pl-1 [&>ol]:list-decimal [&>ol]:ml-6 [&>ol]:mb-5 [&>ol>li]:mb-2 [&>ol>li]:pl-1 [&>strong]:font-bold [&>strong]:text-slate-900 [&>blockquote]:border-l-4 [&>blockquote]:border-[#0056FF] [&>blockquote]:bg-[#0056FF]/5 [&>blockquote]:py-2 [&>blockquote]:pl-4 [&>blockquote]:pr-3 [&>blockquote]:mb-5 [&>blockquote]:italic [&>blockquote]:text-slate-700 [&>blockquote]:rounded-r-lg">
                      <ReactMarkdown>{generatedData.content.replace(/\n(?![\n])/g, '\n\n')}</ReactMarkdown>
                    </div>
                 )}
               </div>
            </div>

            {/* Summary & Tags */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 space-y-5">
              <div>
                <h4 className="text-[14px] font-bold text-slate-900 mb-3 flex items-center gap-2"><FileText size={18} className="text-slate-400"/> Ringkasan (Eksekutif Summary)</h4>
                {isEditing ? (
                  <textarea
                    value={generatedData.summary}
                    onChange={(e) => setGeneratedData({...generatedData, summary: e.target.value})}
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium leading-relaxed"
                  />
                ) : (
                  <div className="bg-slate-50/50 rounded-[16px] p-4 text-[13px] text-slate-700 leading-relaxed border border-slate-100 [&>p]:mb-2 last:[&>p]:mb-0">
                    <ReactMarkdown>{generatedData.summary.replace(/\n(?![\n])/g, '\n\n')}</ReactMarkdown>
                  </div>
                )}
              </div>
              <div>
                <h4 className="text-[14px] font-bold text-slate-900 mb-3 flex items-center gap-2"><Tag size={18} className="text-slate-400"/> Tags / Label</h4>
                {isEditing ? (
                  <input
                    type="text"
                    value={generatedData.tags.join(', ')}
                    onChange={(e) => setGeneratedData({...generatedData, tags: e.target.value.split(',').map(t => t.trim()).filter(Boolean)})}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-[13px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 transition-all font-medium"
                    placeholder="Pisahkan dengan koma (contoh: berita, teknologi, AI)"
                  />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {generatedData.tags.map((tag, i) => (
                      <span key={i} className="bg-[#0056FF]/10 text-[#0056FF] px-3.5 py-1.5 rounded-full text-[12px] font-bold border border-[#0056FF]/20">
                        #{tag.replace(/\s+/g, '')}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* SEO & Social Media */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 space-y-5">
              <div>
                <h4 className="text-[14px] font-bold text-slate-900 mb-3">🔍 SEO Metadata</h4>
                <div className="bg-slate-50/50 rounded-[16px] p-4 text-[13px] text-slate-700 leading-relaxed border border-slate-100 space-y-3">
                  <div>
                    <span className="font-bold block text-slate-900 mb-1">Meta Title:</span>
                    {generatedData.metaTitle || '-'}
                  </div>
                  <div>
                    <span className="font-bold block text-slate-900 mb-1">Meta Description:</span>
                    {generatedData.metaDescription || '-'}
                  </div>
                  <div>
                    <span className="font-bold block text-slate-900 mb-1">Keywords:</span>
                    {generatedData.keywords || '-'}
                  </div>
                </div>
              </div>
              
              <div>
                <h4 className="text-[14px] font-bold text-slate-900 mb-3 flex items-center gap-2"><Share2 size={16}/> Social Media Caption</h4>
                <div className="bg-blue-50/30 rounded-[16px] p-4 text-[13px] text-slate-700 leading-relaxed border border-blue-100 whitespace-pre-wrap">
                  {generatedData.socialCaption || '-'}
                </div>
              </div>
            </div>

            {/* Scheduling & Upload */}
            <div className="bg-white rounded-[24px] p-6 shadow-[0_4px_20px_rgba(0,0,0,0.03)] border border-slate-100 space-y-6">
              <div>
                <h4 className="text-[14px] font-bold text-slate-900 mb-4 flex items-center gap-2"><Share2 size={18} className="text-slate-400"/> Distribusi Otomatis</h4>
                <div className="grid grid-cols-2 gap-3">
                  {(Object.keys(platforms) as Array<keyof typeof platforms>).map((platform) => (
                    <motion.button
                      whileTap={{ scale: 0.95 }}
                      key={platform}
                      onClick={() => handleTogglePlatform(platform)}
                      className={`flex items-center justify-between px-4 py-3.5 rounded-[16px] border ${platforms[platform] ? 'bg-[#0056FF]/5 border-[#0056FF]/20 text-[#0056FF]' : 'bg-slate-50 border-slate-100 text-slate-600'} transition-colors`}
                    >
                       <span className="text-[13px] font-bold capitalize">{platform}</span>
                       <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${platforms[platform] ? 'bg-[#0056FF] border-[#0056FF]' : 'border-slate-300'}`}>
                         {platforms[platform] && <CheckCircle2 size={12} className="text-white relative right-[1px] bottom-[1px]" strokeWidth={3} />}
                       </div>
                    </motion.button>
                  ))}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-5">
                <h4 className="text-[14px] font-bold text-slate-900 mb-4 flex items-center gap-2"><Calendar size={18} className="text-slate-400"/> Penjadwalan Konten</h4>
                <div className="flex gap-3 relative">
                  <div className="flex-1 relative">
                    <Calendar size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="date" value={schedule.date} onChange={e => setSchedule({ ...schedule, date: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-[14px] pl-10 pr-3 py-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 font-semibold text-slate-800" />
                  </div>
                  <div className="flex-1 relative">
                    <Clock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input type="time" value={schedule.time} onChange={e => setSchedule({ ...schedule, time: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-[14px] pl-10 pr-3 py-3 text-[13px] focus:outline-none focus:ring-2 focus:ring-[#0056FF]/30 font-semibold text-slate-800" />
                  </div>
                </div>
                
                <div className="flex gap-3 mt-6">
                  <motion.button 
                    whileTap={{ scale: 0.97 }}
                    onClick={handleScheduleClick} 
                    disabled={scheduled} 
                    className="flex-1 bg-slate-900 hover:bg-slate-800 text-white font-semibold py-4 rounded-[16px] flex items-center justify-center gap-2 transition-all text-[14px]"
                  >
                    {scheduled ? <Sparkles className="animate-spin" size={18} /> : <Calendar size={18} />}
                    {scheduled ? 'Menjadwalkan...' : 'Jadwalkan'}
                  </motion.button>
                  <motion.button 
                    whileTap={{ scale: 0.97 }}
                    onClick={handlePublishClick}
                    className="flex-1 bg-[#0056FF] hover:bg-blue-700 text-white font-semibold py-4 rounded-[16px] flex items-center justify-center gap-2 transition-all text-[14px] shadow-lg shadow-blue-500/20"
                  >
                    <Send size={18} />
                    Unggah
                  </motion.button>
                </div>
              </div>
            </div>

          </motion.div>
        )}
      </div>
    </motion.div>

      <ConfirmModal
        isOpen={showScheduleModal}
        title="Konfirmasi Jadwal"
        message={`Berita akan dijadwalkan untuk dipublikasi pada ${schedule.date} pukul ${schedule.time}.`}
        confirmText="Jadwalkan"
        onConfirm={confirmSchedule}
        onCancel={() => setShowScheduleModal(false)}
      />

      <ConfirmModal
        isOpen={showPublishModal}
        title="Publikasi Sekarang?"
        message="Berita Anda akan langsung diunggah ke semua platform distribusi yang Anda pilih."
        confirmText="Publikasikan"
        onConfirm={confirmPublish}
        onCancel={() => setShowPublishModal(false)}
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
