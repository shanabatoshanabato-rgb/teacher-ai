import React, { useState, useEffect, useRef } from 'react';
import { ViewMode, AppSettings, Message, Language, GeneratedWebsite } from './types';
import SettingsPanel from './components/SettingsPanel';
import { generatePuterResponse, generateDocStructure, generateWebsite, generateGroqChatResponse } from './services/puterService';
import { searchInternet } from './services/serpService';
import { speakText, startListening, stopListening } from './services/voiceService';
import { generateImage } from './services/nanoBananaService';
import { generateDocx, generatePptx } from './services/docGenService';
import JSZip from 'jszip';

// --- INITIAL STATE ---
const DEFAULT_SETTINGS: AppSettings = {
  language: 'en',
  theme: 'dark',
  voiceEnabled: true,
  voiceProfile: 'adam',
  apiKeys: {
    serpApi: process.env.REACT_APP_SERPAPI_API_KEY || '',
    elevenLabs: process.env.REACT_APP_ELEVENLABS_API_KEY || '',
    nanoBanana: process.env.REACT_APP_NANOBANANA_API_KEY || '',
    groq: process.env.REACT_APP_GROQ_API_KEY || ''
  }
};

// --- TRANSLATIONS ---
const TRANSLATIONS = {
  en: {
    nav: { home: 'Home', chat: 'AI Chat', encyclopedia: 'Encyclopedia', homework: 'Homework', writer: 'Writer', image: 'Image Studio', web: 'Web Builder', voice: 'Voice Call', settings: 'Settings' },
    home: {
      badge: 'Teacher AI 2.0',
      title: 'Everything AI.\nAll in one chat.',
      subtitle: 'Teacher AI is your intelligent partner for education and productivity. Get homework help, generate pro documents, and speak in real-time.',
      startChat: 'Start Chatting',
      config: 'Configuration',
      featuresTitle: 'Platform Features',
      features: {
        chat: { title: 'Smart Chat', desc: 'Talk to Teacher about any topic.' },
        encyclopedia: { title: 'Global Encyclopedia', desc: 'Search the web directly.' },
        homework: { title: 'Homework Genius', desc: 'Solve math & physics problems.' },
        writer: { title: 'Pro Writer', desc: 'Grammar, Translation, and Docs.' },
        image: { title: 'Image Studio', desc: 'Generate visuals with NanoBanana.' },
        web: { title: 'Web Builder', desc: 'Generate websites instantly with Groq.' },
        voice: { title: 'Voice Call', desc: 'Speak in any dialect.' },
      }
    },
    chat: {
        welcome: 'Welcome to Teacher Chat!',
        subtitle: "Fast internal AI chat. For web search, use 'Encyclopedia' from the menu.",
        placeholder: 'Chat with Teacher...',
        initial: 'Hello',
        simMode: 'Simulation Mode'
    },
    encyclopedia: {
        badge: 'Web Grounding Engine',
        title: 'Web Intelligence',
        subtitle: 'Ask about news, facts, or anything requiring real-time web searching.',
        placeholder: 'Search for anything on the web...',
        button: 'Explore',
        summary: 'Web Summary',
        noText: 'No text summary available.'
    },
    homework: {
        subjects: { math: 'Math', physics: 'Physics', chemistry: 'Chemistry', biology: 'Biology', science: 'Science', history: 'History', arabic: 'Arabic', english: 'English' },
        subjectsLabel: 'Subject',
        tutorStyle: 'Tutor Style',
        styles: { friendly: 'Tutor Friendly', strict: 'Tutor Strict', genius: 'Tutor Genius' },
        title: 'Homework',
        solve: 'solve',
        placeholder: 'Type your homework problem here...',
        attach: 'Attach Photo',
        button: 'Solve It',
        solution: 'Solution'
    },
    writer: {
        badge: 'Writer Studio',
        tabEditor: 'Smart Editor',
        tabDocs: 'Document Generator',
        tools: { grammar: 'Grammar Fixer', translator: 'Translator', paragraph: 'Paragraph Gen', iraab: "Arabic I'raab" },
        length: 'Length',
        target: 'Target',
        process: 'Process',
        result: 'Result',
        docTitle: 'AI Document Creator',
        topicLabel: 'Topic or Title',
        typeLabel: 'Document Type',
        countLabel: { docx: 'Target Word Count', pptx: 'Slide Count' },
        includeWeb: { docx: 'Include Web Links/Images', pptx: 'Include Web Images' },
        generate: 'Generate & Download',
        vision: 'Your Vision'
    },
    image: {
        badge: 'AI Image Studio',
        title: 'NanoBanana Canvas',
        subtitle: 'Turn your imagination into reality with next-gen AI image generation.',
        label: 'Description',
        placeholder: 'A futuristic city on Mars at sunset, cyberpunk style...',
        button: 'Generate Image',
        creating: 'Creating masterpiece...',
        download: 'Download',
        empty: 'Your image will appear here'
    },
    web: {
        badge: 'AI Web Builder',
        title: 'Instant Website Generator',
        subtitle: 'Describe your website, and Teacher AI will code it instantly.',
        label: 'Your Vision',
        placeholder: 'e.g., A portfolio for a landscape photographer with a dark theme, image gallery, and contact form.',
        info: 'The generator creates a responsive single-page website with HTML, CSS, and JS.',
        button: 'Generate Website',
        download: 'Download ZIP'
    },
    voice: {
        badge: 'Voice Conversation',
        title: 'VOICE CALL',
        subtitle: 'Ultra-fast voice. Teacher matches your language and dialect with high precision.',
        listening: 'Listening...',
        speak: 'Speak clearly into your microphone',
        end: 'End Call',
        start: 'Start Call',
        greeting: 'Hello. I am listening.'
    }
  },
  ar: {
    nav: { home: 'الرئيسية', chat: 'المحادثة الذكية', encyclopedia: 'الموسوعة', homework: 'الواجبات', writer: 'الكاتب', image: 'استوديو الصور', web: 'باني المواقع', voice: 'اتصال صوتي', settings: 'الإعدادات' },
    home: {
      badge: 'المعلم الذكي 2.0',
      title: 'الذكاء الاصطناعي.\nكل شيء في محادثة.',
      subtitle: 'المعلم الذكي هو شريكك في التعليم والإنتاجية. احصل على حلول للواجبات، مستندات احترافية، وتحدث في الوقت الفعلي.',
      startChat: 'ابدأ المحادثة',
      config: 'الإعدادات',
      featuresTitle: 'مميزات المنصة',
      features: {
        chat: { title: 'المحادثة الذكية', desc: 'تحدث مع المعلم في أي موضوع.' },
        encyclopedia: { title: 'الموسوعة العالمية', desc: 'ابحث في الويب مباشرة.' },
        homework: { title: 'عبقري الواجبات', desc: 'حل مسائل الرياضيات والفيزياء.' },
        writer: { title: 'الكاتب المحترف', desc: 'تدقيق، ترجمة، ومستندات.' },
        image: { title: 'استوديو الصور', desc: 'أنشئ صوراً باستخدام NanoBanana.' },
        web: { title: 'باني المواقع', desc: 'أنشئ مواقع فوراً عبر Groq.' },
        voice: { title: 'اتصال صوتي', desc: 'تحدث بأي لهجة.' },
      }
    },
    chat: {
        welcome: 'أهلاً بك في محادثة المعلم!',
        subtitle: "محادثة ذكية وسريعة. للبحث في الويب، استخدم 'الموسوعة' من القائمة.",
        placeholder: 'تحدث مع المعلم...',
        initial: 'مرحباً',
        simMode: 'وضع المحاكاة'
    },
    encyclopedia: {
        badge: 'محرك البحث الذكي',
        title: 'ذكاء الويب',
        subtitle: 'اسأل عن الأخبار، الحقائق، أو أي شيء يتطلب بحثاً مباشراً.',
        placeholder: 'ابحث عن أي شيء في الويب...',
        button: 'استكشف',
        summary: 'ملخص الويب',
        noText: 'لا يوجد ملخص نصي متاح.'
    },
    homework: {
        subjects: { math: 'رياضيات', physics: 'فيزياء', chemistry: 'كيمياء', biology: 'أحياء', science: 'علوم', history: 'تاريخ', arabic: 'عربي', english: 'إنجليزي' },
        subjectsLabel: 'المادة',
        tutorStyle: 'أسلوب الشرح',
        styles: { friendly: 'المعلم الودود', strict: 'المعلم الصارم', genius: 'المعلم العبقري' },
        title: 'الواجبات المنزلية',
        solve: 'حل',
        placeholder: 'اكتب سؤالك هنا...',
        attach: 'إرفاق صورة',
        button: 'حل السؤال',
        solution: 'الحل'
    },
    writer: {
        badge: 'استوديو الكتابة',
        tabEditor: 'المحرر الذكي',
        tabDocs: 'منشئ المستندات',
        tools: { grammar: 'مصحح القواعد', translator: 'مترجم', paragraph: 'توليد فقرات', iraab: "إعراب" },
        length: 'الطول',
        target: 'الهدف',
        process: 'معالجة',
        result: 'النتيجة',
        docTitle: 'منشئ المستندات الذكي',
        topicLabel: 'الموضوع أو العنوان',
        typeLabel: 'نوع الملف',
        countLabel: { docx: 'عدد الكلمات', pptx: 'عدد الشرائح' },
        includeWeb: { docx: 'تضمين صور/روابط', pptx: 'تضمين صور' },
        generate: 'توليد وتحميل',
        vision: 'رؤيتك'
    },
    image: {
        badge: 'استوديو الصور',
        title: 'لوحة NanoBanana',
        subtitle: 'حول خيالك إلى واقع مع الجيل الجديد من الصور.',
        label: 'الوصف',
        placeholder: 'مدينة مستقبلية على المريخ وقت الغروب...',
        button: 'توليد الصورة',
        creating: 'جارٍ رسم التحفة...',
        download: 'تحميل',
        empty: 'ستظهر صورتك هنا'
    },
    web: {
        badge: 'باني المواقع',
        title: 'مولد المواقع الفوري',
        subtitle: 'وصف موقعك، وسيقوم المعلم بكتابة الكود فوراً.',
        label: 'رؤيتك',
        placeholder: 'مثلاً: معرض لمصور مناظر طبيعية مع مظهر داكن، معرض صور، ونموذج اتصال.',
        info: 'المولد ينشئ صفحة واحدة متجاوبة باستخدام أحدث تقنيات الويب.',
        button: 'إنشاء الموقع',
        download: 'تحميل ZIP'
    },
    voice: {
        badge: 'المحادثة الصوتية',
        title: 'اتصال صوتي',
        subtitle: 'صوت فائق السرعة. المعلم يطابق لغتك ولهجتك بدقة.',
        listening: 'أستمع إليك...',
        speak: 'تحدث بوضوح في الميكروفون',
        end: 'إنهاء المكالمة',
        start: 'بدء الاتصال',
        greeting: 'أهلاً بك. أنا جاهز للتحدث.'
    }
  }
};

// --- COMPONENTS ---

// 1. Navigation Bar
const Navbar = ({ active, setView, onSettings, lang }: { active: ViewMode, setView: (v: ViewMode) => void, onSettings: () => void, lang: Language }) => {
  const t = TRANSLATIONS[lang].nav;
  const links: { id: ViewMode, label: string, icon: string }[] = [
    { id: 'home', label: t.home, icon: 'fa-house' },
    { id: 'chat', label: t.chat, icon: 'fa-message' },
    { id: 'encyclopedia', label: t.encyclopedia, icon: 'fa-magnifying-glass' },
    { id: 'homework', label: t.homework, icon: 'fa-book-open' },
    { id: 'writer', label: t.writer, icon: 'fa-pen-nib' },
    { id: 'image-gen', label: t.image, icon: 'fa-palette' },
    { id: 'web-builder', label: t.web, icon: 'fa-code' },
    { id: 'voice', label: t.voice, icon: 'fa-microphone' },
  ];
  
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <>
    <nav className="fixed top-0 left-0 right-0 h-16 md:h-20 bg-[#020617]/90 backdrop-blur-md border-b border-white/5 flex items-center justify-between px-4 md:px-6 z-40 transition-all">
      <div className="flex items-center gap-3 cursor-pointer" onClick={() => setView('home')}>
        <div className="w-8 h-8 md:w-9 md:h-9 bg-blue-600 rounded-lg flex items-center justify-center text-white shadow-lg shadow-blue-600/30">
          <i className="fa-solid fa-plus text-lg"></i>
        </div>
        <span className="font-futuristic font-bold text-lg md:text-xl tracking-wide">TEACHER AI</span>
      </div>

      <div className="hidden xl:flex items-center gap-1 bg-[#0f172a] rounded-full p-1 border border-white/5">
        {links.map(link => (
          <button
            key={link.id}
            onClick={() => setView(link.id)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all flex items-center gap-2 ${active === link.id ? 'bg-[#1e293b] text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
          >
             {active === link.id && <i className={`fa-solid ${link.icon} text-blue-400`}></i>}
             <span>{link.label}</span>
          </button>
        ))}
      </div>

      <div className="flex items-center gap-3">
        {active === 'voice' && (
             <button className="hidden md:flex px-4 py-2 rounded-full bg-blue-600 text-white font-medium text-sm shadow-lg shadow-blue-600/20">
                <i className="fa-solid fa-microphone ltr:mr-2 rtl:ml-2"></i> {t.voice}
             </button>
        )}
        <button onClick={onSettings} className="hidden md:flex px-4 py-2 rounded-full border border-white/10 text-slate-300 text-sm hover:bg-white/5 transition items-center gap-2">
            <i className="fa-solid fa-gear"></i> {t.settings}
        </button>
        <button onClick={() => setMobileMenuOpen(!mobileMenuOpen)} className="xl:hidden w-10 h-10 rounded-full bg-[#0f172a] border border-white/10 text-slate-400 flex items-center justify-center hover:text-white">
            <i className={`fa-solid ${mobileMenuOpen ? 'fa-times' : 'fa-bars'}`}></i>
        </button>
      </div>
    </nav>
    
    {/* Mobile Menu */}
    {mobileMenuOpen && (
        <div className="fixed inset-0 top-16 bg-[#020617] z-30 xl:hidden p-4 overflow-y-auto animate-fade-in">
             <div className="grid grid-cols-2 gap-4">
                {links.map(link => (
                    <button
                        key={link.id}
                        onClick={() => { setView(link.id); setMobileMenuOpen(false); }}
                        className={`p-4 rounded-2xl border flex flex-col items-center justify-center gap-3 transition-all ${active === link.id ? 'bg-blue-600 border-blue-500 text-white' : 'bg-[#0f172a] border-white/10 text-slate-400'}`}
                    >
                        <i className={`fa-solid ${link.icon} text-2xl`}></i>
                        <span className="font-medium">{link.label}</span>
                    </button>
                ))}
             </div>
             <button onClick={() => { onSettings(); setMobileMenuOpen(false); }} className="w-full mt-6 py-4 rounded-xl border border-white/10 text-slate-300 bg-[#0f172a] flex items-center justify-center gap-2">
                 <i className="fa-solid fa-gear"></i> {t.settings}
             </button>
        </div>
    )}
    </>
  );
};

// 2. Home View
const HomeView = ({ setView, lang }: { setView: (v: ViewMode) => void, lang: Language }) => {
  const t = TRANSLATIONS[lang].home;
  const features = [
    { id: 'chat', icon: 'fa-comment', ...t.features.chat },
    { id: 'encyclopedia', icon: 'fa-magnifying-glass', ...t.features.encyclopedia },
    { id: 'homework', icon: 'fa-book-open', ...t.features.homework },
    { id: 'writer', icon: 'fa-pen-nib', ...t.features.writer },
    { id: 'image-gen', icon: 'fa-palette', ...t.features.image },
    { id: 'web-builder', icon: 'fa-code', ...t.features.web },
    { id: 'voice', icon: 'fa-microphone', ...t.features.voice },
  ];

  return (
  <div className="min-h-screen flex flex-col items-center justify-center pt-24 pb-10 px-4 animate-fade-in">
      <div className="px-4 py-1 rounded-full bg-blue-900/20 border border-blue-500/20 text-blue-400 text-xs font-bold tracking-widest mb-6 md:mb-8 uppercase">
         <i className="fa-solid fa-star ltr:mr-2 rtl:ml-2"></i> {t.badge}
      </div>
      
      <h1 className="text-4xl md:text-7xl font-bold text-center mb-6 font-futuristic leading-tight whitespace-pre-line">
         {t.title}
      </h1>
      
      <p className="text-slate-400 text-center max-w-2xl text-base md:text-lg mb-8 md:mb-12 leading-relaxed px-4">
         {t.subtitle}
      </p>

      <div className="flex flex-col md:flex-row gap-4 mb-12 md:mb-20 w-full md:w-auto px-4">
         <button onClick={() => setView('chat')} className="px-8 py-4 rounded-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-lg transition shadow-lg shadow-blue-900/30 flex items-center justify-center gap-3">
            {t.startChat} <i className="fa-regular fa-comment"></i>
         </button>
         <button className="px-8 py-4 rounded-full bg-[#0f172a] border border-white/10 hover:bg-[#1e293b] text-white font-bold text-lg transition flex items-center justify-center gap-3">
            {t.config} <i className="fa-solid fa-gear"></i>
         </button>
      </div>

      <div className="w-full max-w-6xl px-4">
         <div className="flex items-center justify-center gap-4 mb-8">
             <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-700 to-transparent w-full max-w-xs"></div>
             <span className="text-xs font-bold tracking-widest text-slate-500 uppercase whitespace-nowrap">{t.featuresTitle}</span>
             <div className="h-[1px] bg-gradient-to-r from-transparent via-slate-700 to-transparent w-full max-w-xs"></div>
         </div>

         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-4 md:gap-6">
            {features.map(feature => (
                <div key={feature.id} onClick={() => setView(feature.id as ViewMode)} className="glass-card p-6 rounded-3xl hover:bg-white/5 transition cursor-pointer group border border-white/5 hover:border-blue-500/30">
                    <div className="w-12 h-12 rounded-2xl bg-[#0f172a] border border-white/10 flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <i className={`fa-solid ${feature.icon} text-xl text-blue-400`}></i>
                    </div>
                    <h3 className="text-xl font-bold mb-3 group-hover:text-blue-400 transition-colors">{feature.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{feature.desc}</p>
                </div>
            ))}
         </div>
      </div>
  </div>
  );
};

// 3. Chat View
const ChatView = ({ messages, input, setInput, sendMessage, isLoading, lang }: any) => {
    const t = TRANSLATIONS[lang].chat;
    const scrollRef = useRef<HTMLDivElement>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [isListening, setIsListening] = useState(false);
    const [selectedImage, setSelectedImage] = useState<string | null>(null);

    useEffect(() => { if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight; }, [messages]);

    const handleMicClick = () => {
        if (isListening) {
            stopListening();
        } else {
            setIsListening(true);
            startListening(
                lang,
                (text) => {
                    setInput((prev: string) => prev ? prev + ' ' + text : text);
                },
                () => {
                    setIsListening(false);
                }
            );
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setSelectedImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSend = () => {
        // Pass image along with message if present
        sendMessage(selectedImage);
        setSelectedImage(null);
    };

    return (
        <div className="flex flex-col h-[calc(100vh-64px)] md:h-[calc(100vh-80px)] max-w-5xl mx-auto w-full pt-4 md:pt-6 animate-fade-in">
            {messages.length <= 1 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4">
                    <div className="w-20 h-20 bg-blue-600/10 rounded-3xl flex items-center justify-center mb-6 text-blue-500 border border-blue-500/20">
                        <i className="fa-solid fa-plus text-4xl"></i>
                    </div>
                    <h2 className="text-2xl md:text-3xl font-bold mb-4 font-futuristic">{t.welcome}</h2>
                    <p className="text-slate-400 max-w-md text-sm md:text-base">{t.subtitle}</p>
                </div>
            ) : (
                <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 space-y-6 scroll-smooth">
                     {messages.slice(1).map((msg: Message) => (
                        <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                            {msg.role === 'assistant' && (
                                <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center ltr:mr-3 rtl:ml-3 mt-1 flex-shrink-0 shadow-lg shadow-blue-600/20">
                                    <i className="fa-solid fa-graduation-cap text-xs text-white"></i>
                                </div>
                            )}
                            <div className={`max-w-[85%] md:max-w-[80%] p-4 rounded-2xl leading-relaxed text-sm md:text-base ${
                                msg.role === 'user' 
                                ? 'bg-blue-600 text-white rounded-tr-sm shadow-lg shadow-blue-900/20' 
                                : 'bg-[#1e293b] text-slate-200 rounded-tl-sm border border-white/5 shadow-lg'
                            }`}>
                                {msg.image && (
                                    <img src={msg.image} alt="User Upload" className="max-w-full h-auto rounded-lg mb-2 border border-white/10" />
                                )}
                                {msg.content}
                            </div>
                        </div>
                     ))}
                     {isLoading && (
                        <div className="flex justify-start">
                             <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center ltr:mr-3 rtl:ml-3 mt-1 flex-shrink-0">
                                <i className="fa-solid fa-graduation-cap text-xs text-white"></i>
                            </div>
                            <div className="bg-[#1e293b] px-4 py-3 rounded-2xl rounded-tl-sm border border-white/5">
                                <div className="flex gap-2">
                                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></div>
                                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-75"></div>
                                    <div className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-150"></div>
                                </div>
                            </div>
                        </div>
                     )}
                </div>
            )}

            <div className="p-4 mt-auto w-full relative">
                {selectedImage && (
                    <div className="absolute bottom-full left-4 mb-2 z-10 animate-fade-in">
                        <div className="relative inline-block">
                            <img src={selectedImage} alt="Preview" className="h-20 w-20 object-cover rounded-xl border border-white/20 bg-black/50" />
                            <button 
                                onClick={() => setSelectedImage(null)}
                                className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs shadow-md border border-white/20"
                            >
                                <i className="fa-solid fa-times"></i>
                            </button>
                        </div>
                    </div>
                )}
                
                <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    accept="image/*" 
                    onChange={handleFileChange} 
                />

                <div className="bg-[#0f172a] border border-white/10 rounded-full p-2 flex items-center ltr:pl-4 rtl:pr-4 md:pl-6 md:pr-6 shadow-2xl">
                     <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="text-slate-400 hover:text-white transition ltr:mr-2 rtl:ml-2"
                        title="Upload Image"
                     >
                        <i className="fa-regular fa-image"></i>
                     </button>
                     <button 
                        onClick={handleMicClick}
                        className={`w-8 h-8 rounded-full flex items-center justify-center transition ltr:mr-2 rtl:ml-2 ${isListening ? 'bg-red-500/20 text-red-500 animate-pulse' : 'text-slate-400 hover:text-white'}`}
                        title={lang === 'ar' ? 'تحدث' : 'Speak'}
                     >
                        <i className={`fa-solid ${isListening ? 'fa-microphone-lines' : 'fa-microphone'}`}></i>
                     </button>
                     <input 
                        className="flex-1 bg-transparent border-none outline-none text-white placeholder-slate-500 h-10 text-sm md:text-base"
                        placeholder={isListening ? (lang === 'ar' ? 'جارٍ الاستماع... (انقر للإيقاف)' : 'Listening... (Click to stop)') : t.placeholder}
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                     />
                     <button onClick={handleSend} className="w-10 h-10 rounded-full bg-blue-600 hover:bg-blue-700 text-white transition flex items-center justify-center shadow-lg">
                        <i className="fa-solid fa-paper-plane text-sm ltr:-ml-1 rtl:-mr-1"></i>
                     </button>
                </div>
            </div>
        </div>
    );
};

// 4. Encyclopedia View
const EncyclopediaView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].encyclopedia;
    const [query, setQuery] = useState('');
    const [result, setResult] = useState<{text: string, images: string[]} | null>(null);
    const [loading, setLoading] = useState(false);

    const handleSearch = async () => {
        if (!query) return;
        setLoading(true);
        try {
            const res = await searchInternet(query, settings.apiKeys.serpApi);
            setResult(res);
        } catch (e) {
            console.error(e);
            setResult({ text: "Error searching the web.", images: [] });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center min-h-[calc(100vh-80px)] px-4 animate-fade-in">
             <div className="text-center mb-8">
                 <div className="inline-block px-3 py-1 rounded-full bg-blue-900/30 border border-blue-500/30 text-blue-400 text-xs font-bold uppercase tracking-widest mb-4">
                    {t.badge}
                 </div>
                 <h1 className="text-4xl md:text-5xl font-futuristic font-bold mb-4">{t.title}</h1>
                 <p className="text-slate-400 max-w-lg mx-auto">{t.subtitle}</p>
             </div>

             <div className="w-full max-w-2xl relative mb-10">
                 <input 
                    type="text" 
                    className="w-full h-14 bg-[#0f172a] border border-white/10 rounded-full pl-6 pr-14 text-white placeholder-slate-500 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition shadow-xl"
                    placeholder={t.placeholder}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                 />
                 <button onClick={handleSearch} className="absolute right-2 top-2 h-10 w-10 bg-blue-600 rounded-full flex items-center justify-center text-white hover:bg-blue-700 transition">
                     {loading ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-arrow-right"></i>}
                 </button>
             </div>

             {result && (
                 <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-6 animate-fade-in-up">
                     <div className="md:col-span-2 space-y-4">
                         <div className="glass-card p-6 rounded-3xl border border-white/5">
                             <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                                 <i className="fa-solid fa-align-left text-blue-400"></i> {t.summary}
                             </h3>
                             <p className="text-slate-300 leading-relaxed whitespace-pre-line">{result.text || t.noText}</p>
                         </div>
                     </div>
                     <div className="space-y-4">
                         {result.images.map((img, idx) => (
                             <img key={idx} src={img} alt="Result" className="w-full h-48 object-cover rounded-2xl border border-white/10" />
                         ))}
                     </div>
                 </div>
             )}
        </div>
    );
};

// 5. Homework View
const HomeworkView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].homework;
    const subjects = [
        { id: 'math', label: t.subjects.math, icon: 'fa-calculator' },
        { id: 'physics', label: t.subjects.physics, icon: 'fa-atom' },
        { id: 'chemistry', label: t.subjects.chemistry, icon: 'fa-flask' },
        { id: 'biology', label: t.subjects.biology, icon: 'fa-dna' }, 
        { id: 'science', label: t.subjects.science, icon: 'fa-microscope' },
        { id: 'history', label: t.subjects.history, icon: 'fa-scroll' },
        { id: 'arabic', label: t.subjects.arabic, icon: 'fa-language' },
        { id: 'english', label: t.subjects.english, icon: 'fa-font' },
    ];
    const tutorStyles = [
        { id: 'Friendly', label: t.styles.friendly },
        { id: 'Strict', label: t.styles.strict },
        { id: 'Genius', label: t.styles.genius },
    ];

    const [selectedSub, setSelectedSub] = useState('math');
    const [problem, setProblem] = useState('');
    const [solution, setSolution] = useState('');
    const [loading, setLoading] = useState(false);
    const [homeworkImage, setHomeworkImage] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => {
                setHomeworkImage(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleSolve = async () => {
        if (!problem && !homeworkImage) return;
        setLoading(true);
        setSolution('');
        
        // Special handling for Arabic I'raab
        const isArabicParsing = selectedSub === 'arabic' && (problem.includes('إعراب') || problem.includes('أعرب') || problem.includes('parsing'));
        
        // Construct message including image if present
        const userMessage: Message = {
            id: '1', 
            role: 'user', 
            content: problem, 
            image: homeworkImage || undefined,
            timestamp: Date.now()
        };

        if (isArabicParsing) {
             const systemContext = `You are an expert Arabic grammarian.
             Task: Analyze the user's sentence grammatically (I'raab).
             Output Format: JSON object with a property "parsing" which is an array of objects.
             Each object must have:
             - "word": the word from the sentence.
             - "analysis": the grammatical analysis in ARABIC ONLY.
             
             Rules:
             1. No English in the "analysis" field.
             2. Return ONLY the JSON object.
             3. Ensure valid JSON.
             `;
             
             // Use Groq if available
             if (settings.apiKeys.groq) {
                 const res = await generateGroqChatResponse(
                     [userMessage], 
                     systemContext, 
                     settings.apiKeys.groq
                 );
                 setSolution(res);
             } else {
                 const res = await generatePuterResponse(
                    [userMessage],
                    systemContext + " Return raw JSON.",
                    settings.language
                 );
                 setSolution(res);
             }
        } else {
            // Normal Puter flow
            let context = `Subject: ${selectedSub}. Solve step-by-step.`;
            const res = await generatePuterResponse(
                [userMessage], 
                context, 
                settings.language
            );
            setSolution(res);
        }
        setLoading(false);
    };

    const renderSolutionContent = () => {
        if (!solution) return null;
        try {
             const cleanJson = solution.replace(/```json/g, '').replace(/```/g, '').trim();
             if (cleanJson.startsWith('{') || cleanJson.startsWith('[')) {
                 const parsed = JSON.parse(cleanJson);
                 const items = Array.isArray(parsed) ? parsed : (parsed.parsing || parsed.result);
                 if (Array.isArray(items)) {
                     return (
                         <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full" dir="rtl">
                             {items.map((item: any, idx: number) => (
                                 <div key={idx} className="bg-[#1e293b] border border-blue-500/30 rounded-2xl p-5 flex flex-col gap-3 shadow-lg hover:bg-[#1e293b]/80 transition-colors">
                                     <div className="flex items-center justify-center w-full pb-3 border-b border-white/5">
                                        <span className="text-2xl font-bold text-blue-400 font-arabic">{item.word}</span>
                                     </div>
                                     <span className="text-slate-300 text-sm font-arabic leading-7 text-center">{item.analysis}</span>
                                 </div>
                             ))}
                         </div>
                     );
                 }
             }
        } catch (e) {}
        return <p className="text-slate-300 whitespace-pre-wrap">{solution}</p>;
    };

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-screen pt-6 px-4 md:px-6 pb-6 max-w-7xl mx-auto w-full animate-fade-in">
            {/* Left Sidebar */}
            <div className="lg:col-span-3 space-y-6">
                <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-6 shadow-lg">
                    <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">{t.subjectsLabel}</h3>
                    <div className="grid grid-cols-3 lg:grid-cols-2 gap-3">
                        {subjects.map(sub => (
                            <button 
                                key={sub.id}
                                onClick={() => setSelectedSub(sub.id)}
                                className={`p-3 md:p-4 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all aspect-square ${selectedSub === sub.id ? 'bg-blue-600 border-blue-500 text-white' : 'bg-transparent border-white/10 text-slate-400 hover:border-white/30'}`}
                            >
                                <i className={`fa-solid ${sub.icon} text-lg md:text-xl`}></i>
                                <span className="text-[10px] md:text-xs font-bold capitalize">{sub.label}</span>
                            </button>
                        ))}
                    </div>
                </div>
                
                <div className="bg-[#0f172a] border border-white/5 rounded-3xl p-6 shadow-lg hidden md:block">
                     <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">{t.tutorStyle}</h3>
                     <div className="space-y-2">
                        {tutorStyles.map(style => (
                            <button key={style.id} className="w-full p-3 rounded-xl border border-white/5 bg-white/5 text-left text-sm text-slate-300 hover:bg-white/10 flex items-center gap-3 transition">
                                <div className="w-8 h-8 rounded-lg bg-[#1e293b] flex items-center justify-center">
                                    <i className="fa-solid fa-graduation-cap text-blue-400 text-xs"></i>
                                </div>
                                <span>{style.label}</span>
                            </button>
                        ))}
                     </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-9 flex flex-col h-full">
                <div className="hidden md:flex items-center justify-center mb-6">
                    <div className="w-16 h-16 bg-blue-600/20 text-blue-500 rounded-3xl flex items-center justify-center mb-4 border border-blue-500/20">
                        <i className="fa-solid fa-book-open text-3xl"></i>
                    </div>
                </div>
                <h1 className="text-3xl md:text-4xl font-futuristic font-bold text-center mb-2">{t.title}</h1>
                <p className="text-center text-slate-500 mb-8 uppercase tracking-widest text-sm">{t.solve}</p>

                <div className="glass-card rounded-3xl flex-1 flex flex-col p-1 border border-white/5 min-h-[300px]">
                    <div className="p-4 flex-1 flex flex-col">
                        {homeworkImage && (
                            <div className="relative mb-4 w-fit">
                                <img src={homeworkImage} alt="Problem" className="h-32 object-contain rounded-lg border border-white/20 bg-black/50" />
                                <button 
                                    onClick={() => setHomeworkImage(null)}
                                    className="absolute -top-2 -right-2 w-6 h-6 bg-red-500 hover:bg-red-600 text-white rounded-full flex items-center justify-center text-xs shadow-md border border-white/20"
                                >
                                    <i className="fa-solid fa-times"></i>
                                </button>
                            </div>
                        )}
                        <textarea 
                            className="flex-1 bg-transparent border-none outline-none text-lg resize-none placeholder-slate-600 text-white"
                            placeholder={t.placeholder}
                            value={problem}
                            onChange={(e) => setProblem(e.target.value)}
                        ></textarea>
                    </div>
                    {solution && (
                        <div className="p-6 bg-[#020617] border-t border-white/10 max-h-60 overflow-y-auto rounded-b-3xl">
                            <h4 className="text-blue-400 text-xs font-bold uppercase mb-4">{t.solution}</h4>
                            {renderSolutionContent()}
                        </div>
                    )}
                </div>

                <div className="flex gap-4 mt-6 mb-6 lg:mb-0">
                    <input 
                        type="file" 
                        ref={fileInputRef} 
                        className="hidden" 
                        accept="image/*" 
                        onChange={handleFileChange} 
                    />
                    <button 
                        onClick={() => fileInputRef.current?.click()}
                        className="flex-1 py-4 rounded-2xl border border-white/10 hover:bg-white/5 text-white font-bold transition flex items-center justify-center gap-2"
                    >
                        <i className="fa-regular fa-image"></i> <span className="hidden md:inline">{t.attach}</span>
                    </button>
                    <button onClick={handleSolve} disabled={loading} className="flex-[2] py-4 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-blue-900/20">
                        {loading ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                        {t.button}
                    </button>
                </div>
            </div>
        </div>
    );
};

// 6. Writer View
const WriterView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].writer;
    const [tab, setTab] = useState<'editor' | 'docs'>('editor');
    const [text, setText] = useState('');
    
    // Doc Gen State
    const [docTopic, setDocTopic] = useState('');
    const [docType, setDocType] = useState<'docx' | 'pptx'>('docx');
    const [docCount, setDocCount] = useState(500);
    const [includeWeb, setIncludeWeb] = useState(false);
    const [isGenerating, setIsGenerating] = useState(false);

    const handleAction = async (action: string) => {
        if (!text) return;
        setIsGenerating(true);
        const prompt = `Action: ${action}. Text: "${text}". Language: ${settings.language}`;
        const res = await generatePuterResponse([{id:'1', role:'user', content: prompt, timestamp: Date.now()}], '', settings.language);
        setText(res);
        setIsGenerating(false);
    };

    const handleDocGen = async () => {
        if (!docTopic) return;
        setIsGenerating(true);
        try {
            // 1. Get structure
            let webImages: string[] = [];
            let webLinks: string[] = [];
            
            if (includeWeb) {
                const searchRes = await searchInternet(docTopic, settings.apiKeys.serpApi);
                webImages = searchRes.images;
                // mock links from snippets for demo
                webLinks = ["https://example.com/source1", "https://example.com/source2"]; 
            }

            const structureJson = await generateDocStructure(docTopic, docType, settings.language, {
                count: docCount,
                includeWebData: includeWeb,
                webImages,
                webLinks
            });

            const data = JSON.parse(structureJson);
            
            if (docType === 'docx') {
                const blob = await generateDocx(data, webImages);
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${docTopic.substring(0,20)}.docx`;
                a.click();
            } else {
                const pptx = generatePptx(data, webImages, settings.language);
                await pptx.writeFile({ fileName: `${docTopic.substring(0,20)}.pptx` });
            }

        } catch (e) {
            console.error("Doc Gen Error", e);
            alert("Error generating document. Please try again.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="max-w-6xl mx-auto w-full pt-8 px-4 pb-8 animate-fade-in min-h-screen">
            <div className="flex justify-center mb-8">
                <div className="bg-[#0f172a] p-1 rounded-full border border-white/10 flex">
                    <button 
                        onClick={() => setTab('editor')}
                        className={`px-6 py-2 rounded-full text-sm font-bold transition ${tab === 'editor' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                        {t.tabEditor}
                    </button>
                    <button 
                        onClick={() => setTab('docs')}
                        className={`px-6 py-2 rounded-full text-sm font-bold transition ${tab === 'docs' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-400 hover:text-white'}`}
                    >
                        {t.tabDocs}
                    </button>
                </div>
            </div>

            {tab === 'editor' ? (
                <div className="glass-card rounded-3xl p-6 min-h-[500px] flex flex-col border border-white/5">
                    <div className="flex flex-wrap gap-2 mb-4">
                        <button onClick={() => handleAction('Fix Grammar')} className="px-4 py-2 bg-[#1e293b] rounded-lg text-xs font-bold text-blue-400 hover:bg-blue-600 hover:text-white transition border border-white/5">
                            {t.tools.grammar}
                        </button>
                        <button onClick={() => handleAction('Translate to ' + (settings.language === 'ar' ? 'English' : 'Arabic'))} className="px-4 py-2 bg-[#1e293b] rounded-lg text-xs font-bold text-green-400 hover:bg-green-600 hover:text-white transition border border-white/5">
                            {t.tools.translator}
                        </button>
                        <button onClick={() => handleAction('Expand Paragraph')} className="px-4 py-2 bg-[#1e293b] rounded-lg text-xs font-bold text-purple-400 hover:bg-purple-600 hover:text-white transition border border-white/5">
                            {t.tools.paragraph}
                        </button>
                    </div>
                    <textarea 
                        className="flex-1 bg-transparent resize-none outline-none text-lg leading-relaxed text-slate-200 placeholder-slate-600"
                        placeholder="Start writing..."
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                    ></textarea>
                    {isGenerating && <div className="text-center text-slate-400 text-sm mt-4"><i className="fa-solid fa-circle-notch animate-spin"></i> Processing...</div>}
                </div>
            ) : (
                <div className="glass-card rounded-3xl p-8 border border-white/5 max-w-2xl mx-auto">
                    <h2 className="text-2xl font-bold mb-6 text-center">{t.docTitle}</h2>
                    <div className="space-y-6">
                        <div>
                            <label className="block text-xs font-bold text-slate-500 uppercase mb-2">{t.topicLabel}</label>
                            <input 
                                className="w-full p-4 bg-[#020617] rounded-xl border border-white/10 text-white outline-none focus:border-blue-500 transition"
                                value={docTopic}
                                onChange={(e) => setDocTopic(e.target.value)}
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">{t.typeLabel}</label>
                                <select 
                                    className="w-full p-4 bg-[#020617] rounded-xl border border-white/10 text-white outline-none"
                                    value={docType}
                                    onChange={(e: any) => setDocType(e.target.value)}
                                >
                                    <option value="docx">Word (DOCX)</option>
                                    <option value="pptx">PowerPoint (PPTX)</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">{docType === 'docx' ? t.countLabel.docx : t.countLabel.pptx}</label>
                                <input 
                                    type="number"
                                    className="w-full p-4 bg-[#020617] rounded-xl border border-white/10 text-white outline-none"
                                    value={docCount}
                                    onChange={(e) => setDocCount(Number(e.target.value))}
                                />
                            </div>
                        </div>
                        <div className="flex items-center gap-3 bg-[#020617] p-4 rounded-xl border border-white/10">
                            <input 
                                type="checkbox" 
                                className="w-5 h-5 accent-blue-600"
                                checked={includeWeb}
                                onChange={(e) => setIncludeWeb(e.target.checked)}
                            />
                            <span className="text-sm font-medium text-slate-300">{docType === 'docx' ? t.includeWeb.docx : t.includeWeb.pptx}</span>
                        </div>
                        
                        <button 
                            onClick={handleDocGen}
                            disabled={isGenerating}
                            className="w-full py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition shadow-lg shadow-blue-900/30 flex items-center justify-center gap-2"
                        >
                            {isGenerating ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-file-export"></i>}
                            {t.generate}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// 7. Image Gen View
const ImageGenView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].image;
    const [prompt, setPrompt] = useState('');
    const [image, setImage] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    const handleGen = async () => {
        if (!prompt) return;
        setLoading(true);
        setImage(null);
        try {
            const url = await generateImage(prompt, settings.apiKeys.nanoBanana);
            setImage(url);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto w-full pt-10 px-4 animate-fade-in">
             <div className="text-center mb-10">
                 <span className="text-blue-400 font-bold tracking-widest text-xs uppercase mb-2 block">{t.badge}</span>
                 <h1 className="text-4xl md:text-5xl font-futuristic font-bold mb-4">{t.title}</h1>
                 <p className="text-slate-400">{t.subtitle}</p>
             </div>

             <div className="glass-card p-2 rounded-3xl border border-white/10 flex flex-col md:flex-row gap-2 mb-10">
                 <input 
                    className="flex-1 bg-transparent p-4 text-white placeholder-slate-500 outline-none"
                    placeholder={t.placeholder}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                 />
                 <button 
                    onClick={handleGen} 
                    disabled={loading}
                    className="px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl font-bold transition shadow-lg flex items-center justify-center gap-2"
                 >
                    {loading ? <i className="fa-solid fa-paintbrush animate-bounce"></i> : <i className="fa-solid fa-wand-magic-sparkles"></i>}
                    <span className="hidden md:inline">{t.button}</span>
                 </button>
             </div>

             <div className="w-full aspect-video bg-[#0f172a] rounded-3xl border border-white/5 flex items-center justify-center overflow-hidden relative shadow-2xl">
                 {loading && (
                     <div className="text-center">
                         <div className="text-4xl mb-4 animate-bounce">🎨</div>
                         <p className="text-slate-400 animate-pulse">{t.creating}</p>
                     </div>
                 )}
                 {!loading && !image && (
                     <p className="text-slate-600 text-lg">{t.empty}</p>
                 )}
                 {image && (
                     <>
                        <img src={image} alt="Generated" className="w-full h-full object-cover animate-fade-in" />
                        <a href={image} download="generated-image.jpg" target="_blank" rel="noreferrer" className="absolute bottom-6 right-6 px-6 py-3 bg-white/10 backdrop-blur-md text-white rounded-full font-bold hover:bg-white/20 transition border border-white/20">
                            <i className="fa-solid fa-download ltr:mr-2 rtl:ml-2"></i> {t.download}
                        </a>
                     </>
                 )}
             </div>
        </div>
    );
};

// 8. Web Builder View
const WebBuilderView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].web;
    const [prompt, setPrompt] = useState('');
    const [website, setWebsite] = useState<GeneratedWebsite | null>(null);
    const [loading, setLoading] = useState(false);

    const handleGenerate = async () => {
        if (!prompt) return;
        setLoading(true);
        setWebsite(null);
        try {
            const res = await generateWebsite(prompt, settings.language, settings.apiKeys.groq);
            setWebsite(res);
        } catch (e) {
            console.error(e);
        } finally {
            setLoading(false);
        }
    };

    const handleDownload = async () => {
        if (!website) return;
        const zip = new JSZip();
        const fullHtml = `
<!DOCTYPE html>
<html lang="${settings.language}">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Generated Website</title>
    <script src="https://cdn.tailwindcss.com"></script>
    <style>${website.css}</style>
</head>
<body>
    ${website.html}
    <script>${website.js}</script>
</body>
</html>`;
        
        zip.file("index.html", fullHtml);
        const content = await zip.generateAsync({ type: "blob" });
        const url = URL.createObjectURL(content);
        const a = document.createElement('a');
        a.href = url;
        a.download = "website.zip";
        a.click();
    };

    return (
        <div className="flex flex-col h-[calc(100vh-80px)] pt-6 px-4 pb-6 animate-fade-in">
            <div className="flex-shrink-0 text-center mb-6">
                 <h1 className="text-3xl font-futuristic font-bold">{t.title}</h1>
                 <p className="text-slate-400 text-sm mt-2">{t.subtitle}</p>
            </div>

            <div className="flex-shrink-0 max-w-3xl mx-auto w-full flex gap-2 mb-6">
                <input 
                    className="flex-1 bg-[#0f172a] border border-white/10 rounded-xl px-4 py-3 text-white placeholder-slate-500 focus:border-blue-500 outline-none"
                    placeholder={t.placeholder}
                    value={prompt}
                    onChange={(e) => setPrompt(e.target.value)}
                />
                <button 
                    onClick={handleGenerate} 
                    disabled={loading}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition flex items-center gap-2"
                >
                    {loading ? <i className="fa-solid fa-circle-notch animate-spin"></i> : <i className="fa-solid fa-code"></i>}
                    <span className="hidden sm:inline">{t.button}</span>
                </button>
            </div>

            <div className="flex-1 bg-white rounded-xl overflow-hidden shadow-2xl relative">
                {!website && !loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#020617] text-slate-500">
                        <div className="text-center p-6">
                            <i className="fa-solid fa-laptop-code text-6xl mb-4 opacity-50"></i>
                            <p>{t.info}</p>
                        </div>
                    </div>
                )}
                {loading && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[#020617]/90 z-10">
                         <div className="text-center text-blue-400">
                             <div className="text-4xl mb-4 font-mono animate-pulse">{`{ building: true }`}</div>
                             <p>Generating Code...</p>
                         </div>
                    </div>
                )}
                {website && (
                    <>
                        <iframe 
                            title="Preview"
                            className="w-full h-full border-0"
                            srcDoc={`
                                <!DOCTYPE html>
                                <html>
                                <head>
                                    <script src="https://cdn.tailwindcss.com"></script>
                                    <style>${website.css}</style>
                                </head>
                                <body class="bg-white text-black">
                                    ${website.html}
                                    <script>${website.js}</script>
                                </body>
                                </html>
                            `}
                        />
                        <button 
                            onClick={handleDownload}
                            className="absolute bottom-4 right-4 px-6 py-3 bg-black/80 text-white rounded-full font-bold backdrop-blur hover:bg-black transition border border-white/20 shadow-xl"
                        >
                            <i className="fa-solid fa-file-zipper ltr:mr-2 rtl:ml-2"></i> {t.download}
                        </button>
                    </>
                )}
            </div>
        </div>
    );
};

// 9. Voice View
const VoiceView = ({ settings }: { settings: AppSettings }) => {
    const t = TRANSLATIONS[settings.language].voice;
    const [isActive, setIsActive] = useState(false);
    const [status, setStatus] = useState<string>(t.start);

    const toggleCall = () => {
        if (isActive) {
            setIsActive(false);
            setStatus(t.start);
            stopListening();
        } else {
            setIsActive(true);
            setStatus(t.listening);
            startListening(
                settings.language,
                async (text) => {
                    setStatus('Thinking...');
                    // Stop listening while thinking/speaking
                    stopListening();
                    try {
                         const response = await generatePuterResponse([{id:'1',role:'user',content:text, timestamp: Date.now()}], 'Conversational Voice Mode', settings.language);
                         setStatus('Speaking...');
                         await speakText(response, settings.apiKeys.elevenLabs, settings.language);
                         
                         // In a real app, we'd wait for audio end event. 
                         // Here we just reset after a delay or user has to click again in this simple demo version.
                         // For better UX, we'll set it back to listening after a timeout estimate.
                         setTimeout(() => {
                             if(isActive) {
                                 setStatus(t.listening);
                                 // toggleCall(); // loop? careful with recursion/loops in this demo structure
                             }
                         }, 5000);

                    } catch(e) {
                         setStatus('Error');
                    }
                },
                () => {
                    // On silence/end
                    if(isActive && status === t.listening) {
                        // restart?
                    }
                }
            );
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-[calc(100vh-80px)] animate-fade-in relative overflow-hidden">
             {/* Background Pulse Animation */}
             {isActive && (
                 <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                     <div className="w-96 h-96 bg-blue-600/20 rounded-full animate-ping opacity-20"></div>
                     <div className="w-[600px] h-[600px] bg-blue-600/10 rounded-full animate-ping opacity-10 animation-delay-500 absolute"></div>
                 </div>
             )}

             <div className="text-center z-10 mb-12">
                 <div className="inline-block px-4 py-1 rounded-full bg-red-500/10 text-red-400 font-bold tracking-widest text-xs uppercase mb-6 border border-red-500/20">
                     LIVE
                 </div>
                 <h1 className="text-5xl md:text-7xl font-futuristic font-bold mb-4">{t.title}</h1>
                 <p className="text-slate-400 text-xl">{status}</p>
             </div>

             <button 
                onClick={toggleCall}
                className={`w-32 h-32 md:w-40 md:h-40 rounded-full flex items-center justify-center text-4xl shadow-2xl transition-all z-10 ${isActive ? 'bg-red-500 text-white animate-pulse shadow-red-900/50' : 'bg-blue-600 text-white hover:scale-105 hover:bg-blue-500 shadow-blue-900/50'}`}
             >
                 <i className={`fa-solid ${isActive ? 'fa-microphone-lines' : 'fa-phone'}`}></i>
             </button>

             <p className="mt-8 text-slate-500 text-sm max-w-xs text-center leading-relaxed">
                 {isActive ? t.speak : t.subtitle}
             </p>
        </div>
    );
};

// --- MAIN APP ---

const App: React.FC = () => {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [view, setView] = useState<ViewMode>('home');
  const [showSettings, setShowSettings] = useState(false);
  
  // Chat State
  const [messages, setMessages] = useState<Message[]>([{ id: 'init', role: 'assistant', content: TRANSLATIONS[DEFAULT_SETTINGS.language].chat.initial, timestamp: 0 }]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Update initial message when language changes
  useEffect(() => {
     setMessages(prev => {
         const newInitial = { ...prev[0], content: TRANSLATIONS[settings.language].chat.initial };
         return [newInitial, ...prev.slice(1)];
     });
  }, [settings.language]);

  const sendMessage = async (attachedImage?: string | null) => {
      if (!input.trim() && !attachedImage) return;
      
      const userMsg: Message = { 
          id: Date.now().toString(), 
          role: 'user', 
          content: input, 
          image: attachedImage || undefined,
          timestamp: Date.now() 
      };
      
      setMessages(prev => [...prev, userMsg]);
      setInput('');
      setIsLoading(true);

      try {
          const response = await generatePuterResponse([...messages, userMsg], '', settings.language);
          const aiMsg: Message = { id: (Date.now()+1).toString(), role: 'assistant', content: response, timestamp: Date.now() };
          setMessages(prev => [...prev, aiMsg]);
          if(settings.voiceEnabled) {
              try {
                await speakText(response, settings.apiKeys.elevenLabs, settings.language);
              } catch (voiceError) {
                  console.warn("Voice playback failed:", voiceError);
              }
          }
      } catch (e) {
          console.error(e);
      } finally {
          setIsLoading(false);
      }
  };

  return (
    <div className={`min-h-screen bg-[#020617] text-white font-sans ${settings.language === 'ar' ? 'font-arabic' : ''}`} dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
      <Navbar active={view} setView={setView} onSettings={() => setShowSettings(true)} lang={settings.language} />
      
      <main className="pt-16 md:pt-20">
        {view === 'home' && <HomeView setView={setView} lang={settings.language} />}
        {view === 'chat' && <ChatView messages={messages} input={input} setInput={setInput} sendMessage={sendMessage} isLoading={isLoading} lang={settings.language} />}
        {view === 'encyclopedia' && <EncyclopediaView settings={settings} />}
        {view === 'homework' && <HomeworkView settings={settings} />}
        {view === 'writer' && <WriterView settings={settings} />}
        {view === 'image-gen' && <ImageGenView settings={settings} />}
        {view === 'web-builder' && <WebBuilderView settings={settings} />}
        {view === 'voice' && <VoiceView settings={settings} />}
      </main>

      {showSettings && (
        <SettingsPanel settings={settings} updateSettings={setSettings} onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
};

export default App;