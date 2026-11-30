import React, { createContext, useContext, useState } from 'react';
import type { SupportedLanguage } from '../types';

interface LanguageStrings {
  reportProblem: string;
  exploreDemo: string;
  selectLanguagePrompt: string;
  describeProblem: string;
  tapToSpeak: string;
  stopRecording: string;
  typeInstead: string;
  demoDisclaimer: string;
}

const UI_STRINGS: Record<SupportedLanguage, LanguageStrings> = {
  en: {
    reportProblem: 'Report a Problem',
    exploreDemo: 'Explore Demo',
    selectLanguagePrompt: 'Choose your preferred reporting language',
    describeProblem: 'Describe the civic issue in your own words',
    tapToSpeak: 'Tap to Start Speaking',
    stopRecording: 'Stop Recording',
    typeInstead: 'Or type / edit your complaint below',
    demoDisclaimer: 'AWAAZ Demo System — Not an official government portal.',
  },
  hi: {
    reportProblem: 'समस्या दर्ज करें',
    exploreDemo: 'डेमो देखें',
    selectLanguagePrompt: 'अपनी पसंदीदा भाषा चुनें',
    describeProblem: 'अपनी नागरिक समस्या को अपने शब्दों में बताएं',
    tapToSpeak: 'बोलना शुरू करने के लिए दबाएं',
    stopRecording: 'रिकॉर्डिंग रोकें',
    typeInstead: 'या नीचे अपनी शिकायत लिखें / संपादित करें',
    demoDisclaimer: 'AWAAZ डेमो सिस्टम — यह आधिकारिक सरकारी पोर्टल नहीं है।',
  },
  mr: {
    reportProblem: 'तक्रार नोंदवा',
    exploreDemo: 'डेमो पहा',
    selectLanguagePrompt: 'तक्रार नोंदवण्यासाठी तुमची भाषा निवडा',
    describeProblem: 'तुमची नागरी समस्या तुमच्या शब्दांत सांगा',
    tapToSpeak: 'बोलणे सुरू करण्यासाठी दाबा',
    stopRecording: 'रेकॉर्डिंग थांबवा',
    typeInstead: 'किंवा खाली तुमची तक्रार लिहा / संपादित करा',
    demoDisclaimer: 'AWAAZ डेमो सिस्टम — हे अधिकृत सरकारी पोर्टल नाही.',
  },
};

interface LanguageContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  t: LanguageStrings;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  return (
    <LanguageContext.Provider
      value={{ language, setLanguage, t: UI_STRINGS[language] }}
    >
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
