import { useEffect, useRef, useState } from 'react';

export function useSpeech(languageCode = 'en-US') {
  const recognitionRef = useRef(null);
  const [listening, setListening] = useState(false);
  const [supported, setSupported] = useState(false);

  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setSupported(false);
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.lang = languageCode;
    recognition.interimResults = false;
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    recognitionRef.current = recognition;
    setSupported(true);
    return () => {
      try { recognition.stop(); } catch { /* noop */ }
    };
  }, [languageCode]);

  const listen = (onResult, onError) => {
    const recognition = recognitionRef.current;
    if (!recognition) {
      onError?.('Voice input is not supported in this browser. Try Chrome or Edge.');
      return;
    }
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      onResult?.(transcript);
    };
    recognition.onerror = () => {
      setListening(false);
      onError?.('Voice input failed. Please try again.');
    };
    try {
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
    }
  };

  const speak = (text, lang = languageCode) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const clean = String(text).replace(/[#*`>]/g, '').slice(0, 1500);
    const utter = new SpeechSynthesisUtterance(clean);
    utter.lang = lang;
    utter.rate = 1;
    window.speechSynthesis.speak(utter);
  };

  const stop = () => {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  };

  return { listening, supported, listen, speak, stop };
}
