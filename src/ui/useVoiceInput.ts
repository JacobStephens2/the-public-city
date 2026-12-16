import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort?: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export interface VoiceInputController {
  supported: boolean;
  listening: boolean;
  error: string | null;
  toggle: (currentInput: string) => void;
  stop: () => void;
}

/**
 * Browser-native Web Speech dictation controller for chatting with Thomas Holme.
 */
export function useVoiceInput({
  onTranscript,
  onStartListening,
}: {
  onTranscript: (nextText: string) => void;
  onStartListening?: () => void;
}): VoiceInputController {
  const [supported] = useState(() => Boolean(getSpeechRecognitionCtor()));
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const prefixRef = useRef('');
  const onTranscriptRef = useRef(onTranscript);
  const onStartRef = useRef(onStartListening);
  onTranscriptRef.current = onTranscript;
  onStartRef.current = onStartListening;

  const stop = useCallback(() => {
    const rec = recRef.current;
    recRef.current = null;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore already-stopped SpeechRecognition instance
      }
    }
    setListening(false);
  }, []);

  useEffect(() => stop, [stop]);

  const toggle = useCallback(
    (currentInput: string) => {
      if (listening) {
        stop();
        return;
      }

      const Ctor = getSpeechRecognitionCtor();
      if (!Ctor) {
        setError('Voice dictation is unavailable in this browser.');
        return;
      }

      setError(null);
      onStartRef.current?.();
      prefixRef.current = currentInput.trimEnd();

      try {
        const rec = new Ctor();
        rec.lang = 'en-US';
        rec.continuous = false;
        rec.interimResults = true;

        rec.onresult = (event: SpeechRecognitionEventLike) => {
          let spoken = '';
          for (let i = 0; i < event.results.length; i++) {
            spoken += event.results[i]?.[0]?.transcript ?? '';
          }
          const clean = spoken.trim();
          const combined = prefixRef.current
            ? clean
              ? `${prefixRef.current} ${clean}`
              : prefixRef.current
            : clean;
          onTranscriptRef.current(combined);
        };

        rec.onerror = (ev) => {
          const code = ev?.error ?? '';
          if (code === 'not-allowed' || code === 'service-not-allowed') {
            setError('Microphone permission denied.');
          } else if (code && code !== 'no-speech' && code !== 'aborted') {
            setError(`Voice input error (${code}).`);
          }
          setListening(false);
          recRef.current = null;
        };

        rec.onend = () => {
          setListening(false);
          recRef.current = null;
        };

        recRef.current = rec;
        rec.start();
        setListening(true);
      } catch {
        setError('Could not start microphone transcription.');
        setListening(false);
        recRef.current = null;
      }
    },
    [listening, stop],
  );

  return { supported, listening, error, toggle, stop };
}
