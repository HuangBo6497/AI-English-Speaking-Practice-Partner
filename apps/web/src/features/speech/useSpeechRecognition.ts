import { useCallback, useEffect, useRef, useState } from "react";

// 最小化声明 Web Speech API 类型，让语音功能不依赖额外库。
type SpeechRecognitionConstructor = new () => WebSpeechRecognition;

type WebSpeechRecognition = EventTarget & {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
};

type SpeechRecognitionEventLike = {
  resultIndex: number;
  results: ArrayLike<{
    isFinal: boolean;
    0: {
      transcript: string;
    };
  }>;
};

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

type UseSpeechRecognitionOptions = {
  lang?: string;
  onFinalText?: (text: string) => void;
};

export function useSpeechRecognition({ lang = "en-US", onFinalText }: UseSpeechRecognitionOptions = {}) {
  const recognitionRef = useRef<WebSpeechRecognition | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState("");
  const [error, setError] = useState<string | null>(null);

  const isSupported = typeof window !== "undefined" && Boolean(window.SpeechRecognition ?? window.webkitSpeechRecognition);

  const stop = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  const start = useCallback(() => {
    // 浏览器语音识别是可选能力，文本输入始终作为兜底方式。
    const Recognition = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setError("Speech recognition is not available in this browser.");
      return;
    }

    const recognition = new Recognition();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.onresult = (event) => {
      // 最终转写写入回答草稿，临时转写只用于视觉提示。
      let finalText = "";
      let draftText = "";

      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) {
          finalText += result[0].transcript;
        } else {
          draftText += result[0].transcript;
        }
      }

      if (finalText.trim()) {
        onFinalText?.(finalText.trim());
      }
      setInterimText(draftText.trim());
    };
    recognition.onerror = (event) => {
      setError(event.error);
      setIsListening(false);
    };
    recognition.onend = () => {
      setIsListening(false);
      setInterimText("");
    };

    recognitionRef.current = recognition;
    recognition.start();
    setError(null);
    setIsListening(true);
  }, [lang, onFinalText]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
    };
  }, []);

  return {
    error,
    interimText,
    isListening,
    isSupported,
    start,
    stop
  };
}
