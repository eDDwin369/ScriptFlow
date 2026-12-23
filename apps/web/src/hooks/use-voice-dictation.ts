'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export type DictationLocale = 'ml-IN' | 'en-IN';

interface UseVoiceDictationOptions {
  defaultLocale?: DictationLocale;
  onFinalTranscript: (text: string) => void;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function useVoiceDictation({
  defaultLocale = 'ml-IN',
  onFinalTranscript,
}: UseVoiceDictationOptions) {
  const [supported, setSupported] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [locale, setLocale] = useState<DictationLocale>(defaultLocale);
  const [interimText, setInterimText] = useState('');
  const [error, setError] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const shouldKeepListeningRef = useRef(false);
  const onFinalRef = useRef(onFinalTranscript);

  useEffect(() => {
    onFinalRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    setSupported(Boolean(getSpeechRecognitionCtor()));
    return () => {
      shouldKeepListeningRef.current = false;
      recognitionRef.current?.stop();
    };
  }, []);

  const stop = useCallback(() => {
    shouldKeepListeningRef.current = false;
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setIsListening(false);
    setInterimText('');
  }, []);

  const start = useCallback(
    (targetLocale: DictationLocale = locale) => {
      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setSupported(false);
        setError('Live voice dictation requires Chrome or Edge.');
        return;
      }

      setError(null);
      setInterimText('');
      shouldKeepListeningRef.current = true;

      const recognition = new Ctor();
      recognition.lang = targetLocale;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let interim = '';
        let finalChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const result = event.results[i];
          if (!result) continue;
          const transcript = result[0]?.transcript ?? '';
          if (result.isFinal) {
            finalChunk += transcript;
          } else {
            interim += transcript;
          }
        }

        setInterimText(interim.trim());

        const cleanedFinal = finalChunk.trim();
        if (cleanedFinal) {
          onFinalRef.current(cleanedFinal);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed') {
          setError('Microphone permission denied. Allow mic access in your browser.');
          shouldKeepListeningRef.current = false;
          setIsListening(false);
        } else if (event.error !== 'no-speech' && event.error !== 'aborted') {
          setError(`Dictation error: ${event.error}`);
        }
      };

      recognition.onend = () => {
        if (shouldKeepListeningRef.current) {
          try {
            recognition.start();
          } catch {
            setIsListening(false);
            shouldKeepListeningRef.current = false;
          }
        } else {
          setIsListening(false);
          setInterimText('');
        }
      };

      try {
        recognition.start();
        recognitionRef.current = recognition;
        setIsListening(true);
      } catch {
        setError('Unable to start microphone dictation.');
        setIsListening(false);
        shouldKeepListeningRef.current = false;
      }
    },
    [locale],
  );

  const toggle = useCallback(() => {
    if (isListening) {
      stop();
    } else {
      start(locale);
    }
  }, [isListening, locale, start, stop]);

  const switchLocale = useCallback(
    (nextLocale: DictationLocale) => {
      setLocale(nextLocale);
      if (isListening) {
        stop();
        setTimeout(() => start(nextLocale), 120);
      }
    },
    [isListening, start, stop],
  );

  return {
    supported,
    isListening,
    locale,
    interimText,
    error,
    toggle,
    stop,
    switchLocale,
  };
}
