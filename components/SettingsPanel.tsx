import React, { useState } from 'react';
import { AppSettings } from '../types';

interface Props {
  settings: AppSettings;
  updateSettings: (s: AppSettings) => void;
  onClose: () => void;
}

const SettingsPanel: React.FC<Props> = ({ settings, updateSettings, onClose }) => {
  const [isTesting, setIsTesting] = useState(false);
  const [results, setResults] = useState<{name: string, status: 'ok' | 'error', msg: string}[] | null>(null);

  const handleChange = (field: keyof AppSettings, value: any) => {
    updateSettings({ ...settings, [field]: value });
  };

  const runDiagnostics = async () => {
      setIsTesting(true);
      setResults(null);
      
      const newResults: {name: string, status: 'ok' | 'error', msg: string}[] = [];

      // 1. Check Puter
      // @ts-ignore
      if (typeof window.puter !== 'undefined') {
          newResults.push({ name: 'Puter AI (Intelligence)', status: 'ok', msg: 'Connected' });
      } else {
          newResults.push({ name: 'Puter AI (Intelligence)', status: 'error', msg: 'Puter.js library not loaded' });
      }

      // 2. Check SerpAPI
      if (settings.apiKeys.serpApi && settings.apiKeys.serpApi.length > 5) {
           newResults.push({ name: 'SerpAPI (Web Search)', status: 'ok', msg: 'Key Configured' });
      } else {
           newResults.push({ name: 'SerpAPI (Web Search)', status: 'error', msg: 'Missing in Vercel: REACT_APP_SERPAPI_API_KEY' });
      }

      // 3. Check ElevenLabs
      if (settings.apiKeys.elevenLabs && settings.apiKeys.elevenLabs.length > 5) {
          newResults.push({ name: 'ElevenLabs (Voice)', status: 'ok', msg: 'Key Configured' });
      } else {
          newResults.push({ name: 'ElevenLabs (Voice)', status: 'error', msg: 'Missing in Vercel: REACT_APP_ELEVENLABS_API_KEY' });
      }
      
      // 4. Check NanoBanana
      if (settings.apiKeys.nanoBanana && settings.apiKeys.nanoBanana.length > 5) {
          newResults.push({ name: 'NanoBanana (Images)', status: 'ok', msg: 'Key Configured' });
      } else {
          newResults.push({ name: 'NanoBanana (Images)', status: 'error', msg: 'Missing in Vercel: REACT_APP_NANOBANANA_API_KEY' });
      }
      
      // 5. Check Groq
      if (settings.apiKeys.groq && settings.apiKeys.groq.length > 5) {
          newResults.push({ name: 'Groq (Web Builder)', status: 'ok', msg: 'Key Configured' });
      } else {
          newResults.push({ name: 'Groq (Web Builder)', status: 'error', msg: 'Missing in Vercel: REACT_APP_GROQ_API_KEY' });
      }

      // Simulate network delay
      await new Promise(r => setTimeout(r, 1000));

      setResults(newResults);
      setIsTesting(false);
  };

  return (
    <div className="fixed inset-0 bg-[#020617] z-50 flex flex-col p-4 md:p-6 overflow-y-auto animate-fade-in" dir={settings.language === 'ar' ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="flex items-center justify-between mb-8 flex-shrink-0">
        <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-900/50">
                <i className="fa-solid fa-graduation-cap text-white text-lg"></i>
            </div>
            <h1 className="text-xl md:text-2xl font-bold font-futuristic text-white tracking-wide">TEACHER AI</h1>
        </div>
        <button onClick={onClose} className="px-6 py-2 rounded-full bg-blue-600 text-white font-medium hover:bg-blue-700 transition shadow-lg shadow-blue-900/30">
            {settings.language === 'ar' ? 'تم' : 'Done'}
        </button>
      </div>

      <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto w-full pb-10">
        
        {/* Col 1: System Health */}
        <div className="lg:col-span-1">
            <div className="glass-card rounded-3xl p-6 md:p-8 h-full flex flex-col justify-between relative overflow-hidden min-h-[400px]">
                <div className="relative z-10">
                     <div className="flex items-center gap-3 mb-6 text-blue-400">
                        <i className="fa-solid fa-shield-halved text-xl"></i>
                        <span className="font-bold tracking-wider text-sm uppercase">{settings.language === 'ar' ? 'حالة النظام' : 'SYSTEM HEALTH'}</span>
                     </div>
                     <p className={`text-slate-400 mb-6 leading-relaxed text-sm md:text-base ${settings.language === 'ar' ? 'font-arabic' : ''}`}>
                        {settings.language === 'ar' 
                         ? 'تحقق من حالة اتصالك ووجود مفاتيح API الخاصة بالخدمات.' 
                         : 'Check your connection status and ensure all API keys are configured correctly in Vercel.'}
                     </p>
                     
                     <div className="bg-[#0f172a] rounded-xl p-4 mb-6 border border-white/5 space-y-3">
                        <span className="text-xs font-bold text-slate-500 uppercase tracking-widest block mb-2">{settings.language === 'ar' ? 'حالة التشخيص' : 'Diagnostic Status'}</span>
                        {!results && !isTesting && <div className="text-white font-medium text-lg">{settings.language === 'ar' ? 'جاهز للاختبار' : 'Ready to Test'}</div>}
                        {isTesting && (
                             <div className="flex items-center gap-2 text-blue-400">
                                 <i className="fa-solid fa-circle-notch animate-spin"></i>
                                 <span>{settings.language === 'ar' ? 'جارٍ التشخيص...' : 'Running Diagnostics...'}</span>
                             </div>
                        )}
                        {results && (
                            <div className="space-y-3">
                                {results.map((res, idx) => (
                                    <div key={idx} className="flex flex-col text-sm border-b border-white/5 pb-2 last:border-0 last:pb-0">
                                        <div className="flex items-center justify-between mb-1">
                                            <span className="text-slate-300 font-medium">{res.name}</span>
                                            {res.status === 'ok' ? (
                                                <span className="text-green-400 flex items-center gap-1 text-xs"><i className="fa-solid fa-check"></i> OK</span>
                                            ) : (
                                                <span className="text-red-400 flex items-center gap-1 text-xs"><i className="fa-solid fa-xmark"></i> MISSING</span>
                                            )}
                                        </div>
                                        <span className={`text-[10px] ${res.status === 'ok' ? 'text-slate-500' : 'text-red-400/80 font-mono'}`}>
                                            {res.msg}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                     </div>
                </div>

                <button 
                    onClick={runDiagnostics} 
                    disabled={isTesting}
                    className="w-full py-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold tracking-wide transition-all shadow-lg shadow-blue-900/20 disabled:opacity-50"
                >
                    {isTesting ? (settings.language === 'ar' ? 'جارٍ الاختبار...' : 'TESTING...') : (settings.language === 'ar' ? 'بدء الفحص' : 'START TEST')}
                </button>
            </div>
        </div>

        {/* Col 2 & 3: Settings Grid */}
        <div className="lg:col-span-2 space-y-6">
            
            {/* Visual Style */}
            <div className="glass-card rounded-3xl p-6 md:p-8">
                <div className="flex items-center gap-3 mb-6 text-slate-400">
                    <i className="fa-solid fa-sun text-lg"></i>
                    <span className="font-bold tracking-wider text-sm uppercase">{settings.language === 'ar' ? 'المظهر' : 'Visual Style'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <button 
                        onClick={() => handleChange('theme', 'light')}
                        className={`p-6 rounded-2xl border-2 flex items-center justify-center gap-3 font-bold text-lg transition-all ${settings.theme === 'light' ? 'border-blue-500 bg-blue-500/10 text-white' : 'border-[#1e293b] bg-[#0f172a] text-slate-400 hover:border-slate-700'}`}
                    >
                        <i className="fa-regular fa-sun text-2xl"></i> {settings.language === 'ar' ? 'وضع النهار' : 'Light Mode'}
                    </button>
                    <button 
                        onClick={() => handleChange('theme', 'dark')}
                        className={`p-6 rounded-2xl border-2 flex items-center justify-center gap-3 font-bold text-lg transition-all ${settings.theme === 'dark' ? 'border-blue-500 bg-blue-500/10 text-white' : 'border-[#1e293b] bg-[#0f172a] text-slate-400 hover:border-slate-700'}`}
                    >
                        <i className="fa-solid fa-moon text-2xl"></i> {settings.language === 'ar' ? 'وضع الليل' : 'Dark Mode'}
                    </button>
                </div>
            </div>

            {/* App Language */}
            <div className="glass-card rounded-3xl p-6 md:p-8">
                 <div className="flex items-center gap-3 mb-6 text-slate-400">
                    <i className="fa-solid fa-globe text-lg"></i>
                    <span className="font-bold tracking-wider text-sm uppercase">{settings.language === 'ar' ? 'اللغة' : 'App Language'}</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                    {['English', 'العربية'].map((lang) => (
                        <button 
                            key={lang}
                            onClick={() => handleChange('language', lang === 'English' ? 'en' : 'ar')}
                            className={`px-4 py-4 rounded-xl border-2 font-medium transition-all ${
                                (lang === 'English' && settings.language === 'en') || (lang === 'العربية' && settings.language === 'ar')
                                ? 'border-blue-500 bg-blue-500/10 text-white' 
                                : 'border-[#1e293b] bg-[#0f172a] text-slate-400 hover:border-slate-700'
                            }`}
                        >
                            {lang}
                        </button>
                    ))}
                </div>
            </div>

            {/* AI Voice Profile */}
             <div className="glass-card rounded-3xl p-6 md:p-8">
                 <div className="flex items-center gap-3 mb-6 text-slate-400">
                    <i className="fa-solid fa-volume-high text-lg"></i>
                    <span className="font-bold tracking-wider text-sm uppercase">{settings.language === 'ar' ? 'الصوت' : 'AI Voice Profile'}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                     <button 
                        onClick={() => handleChange('voiceProfile', 'adam')}
                        className={`p-6 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 font-bold text-lg transition-all ${settings.voiceProfile === 'adam' ? 'border-blue-500 bg-blue-500/10 text-white' : 'border-[#1e293b] bg-[#0f172a] text-slate-400 hover:border-slate-700'}`}
                    >
                        <span className="text-xl">Adam (Male)</span>
                    </button>
                    <button 
                        onClick={() => handleChange('voiceProfile', 'sarah')}
                        className={`p-6 rounded-2xl border-2 flex flex-col items-center justify-center gap-2 font-bold text-lg transition-all ${settings.voiceProfile === 'sarah' ? 'border-blue-500 bg-blue-500/10 text-white' : 'border-[#1e293b] bg-[#0f172a] text-slate-400 hover:border-slate-700'}`}
                    >
                         <span className="text-xl">Sarah (Female)</span>
                    </button>
                </div>
            </div>

        </div>
      </div>
    </div>
  );
};

export default SettingsPanel;