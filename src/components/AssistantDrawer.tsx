import { useState, useRef, useEffect, FormEvent, ChangeEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  Send,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  ImagePlus,
  Camera,
  Mic,
  Square,
  FileAudio,
  Pencil,
  Check,
} from 'lucide-react';
import {
  ALL_EXPENSE_CATEGORIES,
  ExpenseCategory,
  formatCOP,
} from '../data/budgetData';

export interface MessageAttachment {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string; // raw base64 without data: prefix
  previewUrl: string;
  fileName: string;
}

export interface AssistantChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachment?: MessageAttachment;
  isError?: boolean;
  registeredExpense?: {
    amount: number;
    date: string;
    description: string;
    category: ExpenseCategory;
  };
}

interface AssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  onChangeUserName: (name: string) => void;
  messages: AssistantChatMessage[];
  onAddMessage: (msg: AssistantChatMessage) => void;
  budgetContext: {
    monthLabel: string;
    monthlyBudget: number;
    totalIncome: number;
    totalSpent: number;
    availableBalance: number;
    todayISO: string;
  };
  onRegisterExpense: (payload: {
    amount: number;
    date: string;
    description: string;
    category: ExpenseCategory;
  }) => void;
}

const SUGGESTED_PROMPTS = [
  'Gasté 22.000 en almuerzo hoy',
  '¿Me alcanza para comprar unos tenis de 250.000?',
  '¿Cuánto saldo me queda este mes?',
];

function normalizeCategory(rawCategory: unknown): ExpenseCategory {
  if (typeof rawCategory !== 'string') return 'Alimentación';
  const trimmed = rawCategory.trim().toLowerCase();

  const exact = ALL_EXPENSE_CATEGORIES.find(
    (c) => c.toLowerCase() === trimmed
  );
  if (exact) return exact;

  if (
    trimmed.includes('aliment') ||
    trimmed.includes('comid') ||
    trimmed.includes('mercado') ||
    trimmed.includes('restaur') ||
    trimmed.includes('caf')
  ) {
    return 'Alimentación';
  }
  if (
    trimmed.includes('transp') ||
    trimmed.includes('bus') ||
    trimmed.includes('taxi') ||
    trimmed.includes('uber')
  ) {
    return 'Transporte';
  }
  if (
    trimmed.includes('servic') ||
    trimmed.includes('agua') ||
    trimmed.includes('luz') ||
    trimmed.includes('energ') ||
    trimmed.includes('gas') ||
    trimmed.includes('internet')
  ) {
    return 'Servicios públicos';
  }
  if (trimmed.includes('ropa') || trimmed.includes('compra')) {
    return 'Ropa y compras personales';
  }
  if (
    trimmed.includes('entret') ||
    trimmed.includes('ocio') ||
    trimmed.includes('cine')
  ) {
    return 'Entretenimiento y ocio';
  }
  return 'Alimentación';
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('No se pudo leer el archivo.'));
    reader.readAsDataURL(blob);
  });
}

async function compressImageFile(file: File): Promise<{
  base64: string;
  mimeType: string;
  previewUrl: string;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('No se pudo cargar la imagen.'));
    reader.readAsDataURL(file);
  });

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }

      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        const commaIdx = dataUrl.indexOf(',');
        resolve({
          base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
          mimeType: file.type || 'image/jpeg',
          previewUrl: dataUrl,
        });
        return;
      }

      ctx.drawImage(img, 0, 0, width, height);
      const outputMime =
        file.type === 'image/png' ? 'image/png' : 'image/jpeg';
      const compressedUrl = canvas.toDataURL(outputMime, 0.85);
      const commaIdx = compressedUrl.indexOf(',');
      resolve({
        base64: commaIdx >= 0 ? compressedUrl.slice(commaIdx + 1) : compressedUrl,
        mimeType: outputMime,
        previewUrl: compressedUrl,
      });
    };
    img.onerror = () => {
      const commaIdx = dataUrl.indexOf(',');
      resolve({
        base64: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
        mimeType: file.type || 'image/jpeg',
        previewUrl: dataUrl,
      });
    };
    img.src = dataUrl;
  });
}

function formatSeconds(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export function AssistantDrawer({
  isOpen,
  onClose,
  userName,
  onChangeUserName,
  messages,
  onAddMessage,
  budgetContext,
  onRegisterExpense,
}: AssistantDrawerProps) {
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [pendingAttachment, setPendingAttachment] =
    useState<MessageAttachment | null>(null);
  const [mediaError, setMediaError] = useState<string | null>(null);

  // Editable userName inside drawer header
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(userName);

  // Live voice recording state
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingStartMsRef = useRef<number>(0);
  const recordingStreamRef = useRef<MediaStream | null>(null);

  // Live camera capture modal state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const cameraStreamRef = useRef<MediaStream | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setNameInput(userName);
  }, [userName]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading, isOpen, pendingAttachment]);

  // Cleanup camera/mic streams on close or unmount
  useEffect(() => {
    if (!isOpen) {
      stopCameraStream();
      cancelRecording();
    }
  }, [isOpen]);

  const stopCameraStream = () => {
    if (cameraStreamRef.current) {
      cameraStreamRef.current.getTracks().forEach((t) => t.stop());
      cameraStreamRef.current = null;
    }
    setIsCameraOpen(false);
  };

  const cancelRecording = () => {
    if (recordingTimerRef.current !== null) {
      window.clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.onstop = null;
      mediaRecorderRef.current.stop();
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
    audioChunksRef.current = [];
    setIsRecording(false);
    setRecordingSeconds(0);
  };

  const handleImageFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaError(null);
    if (!file.type.startsWith('image/')) {
      setMediaError('Selecciona un archivo de imagen válido (JPG, PNG, WEBP).');
      return;
    }

    try {
      const { base64, mimeType, previewUrl } = await compressImageFile(file);
      setPendingAttachment({
        kind: 'image',
        mimeType,
        data: base64,
        previewUrl,
        fileName: file.name || 'Recibo adjunto',
      });
    } catch {
      setMediaError('No se pudo procesar la imagen seleccionada.');
    }
  };

  const handleAudioFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setMediaError(null);
    if (!file.type.startsWith('audio/')) {
      setMediaError('Selecciona un archivo de audio válido (MP3, WAV, M4A, WEBM, OGG).');
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      setMediaError('El archivo de audio supera el límite permitido de 12 MB.');
      return;
    }

    try {
      const base64 = await blobToBase64(file);
      const previewUrl = URL.createObjectURL(file);
      setPendingAttachment({
        kind: 'audio',
        mimeType: file.type || 'audio/mp3',
        data: base64,
        previewUrl,
        fileName: file.name || 'Nota de voz',
      });
    } catch {
      setMediaError('No se pudo leer el archivo de audio.');
    }
  };

  const handleOpenCamera = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia) {
      imageInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment' },
      });
      cameraStreamRef.current = stream;
      setIsCameraOpen(true);
      requestAnimationFrame(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      });
    } catch {
      setMediaError(
        'No se pudo acceder a la cámara. Puedes subir una imagen desde tu dispositivo.'
      );
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video) return;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const commaIdx = dataUrl.indexOf(',');
      setPendingAttachment({
        kind: 'image',
        mimeType: 'image/jpeg',
        data: commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl,
        previewUrl: dataUrl,
        fileName: 'Foto de recibo.jpg',
      });
    }
    stopCameraStream();
  };

  const handleStartRecording = async () => {
    setMediaError(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setMediaError(
        'Tu navegador no soporta grabación directa. Puedes cargar un archivo de audio.'
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      recordingStreamRef.current = stream;

      const preferredMime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : '';

      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        const rawMime = recorder.mimeType || 'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: rawMime });
        const elapsedSec = Math.max(
          1,
          Math.round((Date.now() - recordingStartMsRef.current) / 1000)
        );
        if (recordingStreamRef.current) {
          recordingStreamRef.current.getTracks().forEach((t) => t.stop());
          recordingStreamRef.current = null;
        }
        if (recordingTimerRef.current !== null) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setIsRecording(false);

        if (blob.size > 0) {
          try {
            const base64 = await blobToBase64(blob);
            const previewUrl = URL.createObjectURL(blob);
            setPendingAttachment({
              kind: 'audio',
              mimeType: rawMime.split(';')[0] || 'audio/webm',
              data: base64,
              previewUrl,
              fileName: `Nota de voz (${formatSeconds(elapsedSec)})`,
            });
          } catch {
            setMediaError('No se pudo procesar la nota de voz grabada.');
          }
        }
        setRecordingSeconds(0);
      };

      mediaRecorderRef.current = recorder;
      recordingStartMsRef.current = Date.now();
      recorder.start();
      setIsRecording(true);
      setRecordingSeconds(0);
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setMediaError(
        'Permiso de micrófono denegado o no disponible. Habilita el micrófono o carga un archivo de audio.'
      );
    }
  };

  const handleStopRecording = () => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== 'inactive'
    ) {
      mediaRecorderRef.current.stop();
    }
  };

  const sendMessage = async (
    rawText: string,
    attachmentToSend: MessageAttachment | null = pendingAttachment
  ) => {
    const trimmed = rawText.trim();
    if ((!trimmed && !attachmentToSend) || isLoading) return;

    setMediaError(null);

    const displayText =
      trimmed ||
      (attachmentToSend?.kind === 'image'
        ? 'Imagen de recibo o apunte enviada'
        : 'Nota de voz enviada');

    const userMessage: AssistantChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: displayText,
      attachment: attachmentToSend ?? undefined,
    };

    const nextHistory = [...messages, userMessage].map((m, idx, arr) => {
      const isLatest = idx === arr.length - 1;
      return {
        role: m.role,
        text: m.text,
        attachment:
          isLatest && m.attachment
            ? {
                kind: m.attachment.kind,
                mimeType: m.attachment.mimeType,
                data: m.attachment.data,
              }
            : undefined,
      };
    });

    onAddMessage(userMessage);
    setInputValue('');
    setPendingAttachment(null);
    setIsLoading(true);

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextHistory,
          budgetContext: {
            ...budgetContext,
            userName,
          },
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        reply?: string;
        error?: string;
        code?: number;
        functionCalls?: Array<{
          name: string;
          args?: Record<string, unknown>;
        }>;
      };

      if (!response.ok) {
        const errorCode = data.code ?? response.status;
        const rawError = data.error ?? '';

        let friendlyError = '';
        if (
          errorCode === 503 ||
          rawError.includes('503') ||
          rawError.toLowerCase().includes('unavailable')
        ) {
          friendlyError =
            'El asistente está muy solicitado en este momento. Por favor, intenta de nuevo en un minuto.';
        } else if (
          errorCode === 429 ||
          rawError.includes('429') ||
          rawError.toLowerCase().includes('quota') ||
          rawError.includes('RESOURCE_EXHAUSTED')
        ) {
          friendlyError =
            'He alcanzado mi límite de mensajes por ahora. Intenta de nuevo más tarde.';
        } else {
          friendlyError =
            rawError ||
            `Error del servidor (${response.status}) al procesar tu solicitud.`;
        }

        onAddMessage({
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: friendlyError,
          isError: true,
        });
        return;
      }

      let registeredPayload: AssistantChatMessage['registeredExpense'] | undefined;

      if (Array.isArray(data.functionCalls)) {
        const registerCall = data.functionCalls.find(
          (fc) => fc.name === 'registerExpense'
        );

        if (registerCall && registerCall.args) {
          const amount = Number(registerCall.args.amount);
          const date =
            typeof registerCall.args.date === 'string' &&
            /^\d{4}-\d{2}-\d{2}$/.test(registerCall.args.date)
              ? registerCall.args.date
              : budgetContext.todayISO;
          const description =
            typeof registerCall.args.description === 'string' &&
            registerCall.args.description.trim()
              ? registerCall.args.description.trim()
              : 'Gasto registrado por asistente';
          const category = normalizeCategory(registerCall.args.category);

          if (Number.isFinite(amount) && amount > 0) {
            onRegisterExpense({
              amount,
              date,
              description,
              category,
            });
            registeredPayload = {
              amount,
              date,
              description,
              category,
            };
          }
        }
      }

      onAddMessage({
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: data.reply || 'He procesado tu solicitud correctamente.',
        registeredExpense: registeredPayload,
      });
    } catch (err) {
      const technical =
        err instanceof Error
          ? err.message
          : 'No se pudo conectar con el servidor del asistente.';
      onAddMessage({
        id: `err-${Date.now()}`,
        role: 'assistant',
        text: technical,
        isError: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendMessage(inputValue, pendingAttachment);
  };

  const handleSaveName = (e: FormEvent) => {
    e.preventDefault();
    const cleaned = nameInput.trim();
    if (cleaned.length >= 2) {
      onChangeUserName(cleaned);
    }
    setIsEditingName(false);
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-labelledby="asistente-titulo"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#141917]/30 backdrop-blur-[2px]"
          />

          {/* Slide-over Drawer Panel */}
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 280 }}
            className="relative z-10 w-full max-w-md h-full bg-[#FAF9F4] shadow-2xl border-l border-white flex flex-col"
          >
            {/* Header */}
            <div className="px-5 py-4 bg-white border-b border-[#EFECE4] space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-full bg-[#5B3DF5]/10 text-[#5B3DF5] flex items-center justify-center shrink-0">
                    <Sparkles className="w-4.5 h-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h2
                      id="asistente-titulo"
                      className="font-display text-base font-semibold text-[#141917]"
                    >
                      Asistente financiero
                    </h2>
                    <p className="text-xs text-[#6B7570] tabular-nums">
                      Disponible: {formatCOP(budgetContext.availableBalance)}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar asistente"
                  className="w-8 h-8 rounded-full bg-[#F3F2ED] hover:bg-[#E7E5DC] text-[#4B5550] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Dynamic userName indicator */}
              <div className="flex items-center justify-between text-xs text-[#5B6560] pt-1 border-t border-[#F4F2EC]">
                {!isEditingName ? (
                  <button
                    type="button"
                    onClick={() => setIsEditingName(true)}
                    className="inline-flex items-center gap-1.5 hover:text-[#141917] transition-colors cursor-pointer"
                  >
                    <span>
                      Usuario: <strong className="text-[#141917]">{userName}</strong>
                    </span>
                    <Pencil className="w-3 h-3 text-[#8E9893]" aria-hidden="true" />
                  </button>
                ) : (
                  <form
                    onSubmit={handleSaveName}
                    className="flex items-center gap-1.5"
                  >
                    <input
                      type="text"
                      value={nameInput}
                      maxLength={30}
                      autoFocus
                      onChange={(e) => setNameInput(e.target.value)}
                      aria-label="Tu nombre"
                      className="px-2.5 py-1 rounded-full bg-[#F6F5F0] border border-[#5B3DF5] text-xs font-medium text-[#141917] focus:outline-none w-32"
                    />
                    <button
                      type="submit"
                      aria-label="Guardar nombre"
                      className="w-6 h-6 rounded-full bg-[#5B3DF5] text-white flex items-center justify-center cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                    </button>
                  </form>
                )}
                <span className="tabular-nums">{budgetContext.todayISO}</span>
              </div>
            </div>

            {/* Live Camera Preview Modal inside Drawer */}
            {isCameraOpen && (
              <div className="p-4 bg-[#141917] text-white flex flex-col gap-3">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="w-full max-h-56 rounded-xl object-cover bg-black"
                />
                <div className="flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={stopCameraStream}
                    className="px-4 py-1.5 rounded-full bg-white/15 hover:bg-white/25 text-xs font-medium cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    className="px-4 py-1.5 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] text-xs font-semibold cursor-pointer"
                  >
                    Tomar foto del recibo
                  </button>
                </div>
              </div>
            )}

            {/* Messages Scroll Area */}
            <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${
                      isUser ? 'items-end' : 'items-start'
                    }`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        isUser
                          ? 'bg-[#085E43] text-white rounded-br-sm'
                          : msg.isError
                            ? 'bg-rose-50 border border-rose-200 text-rose-800 rounded-bl-sm'
                            : 'bg-white border border-[#EAE7DF] text-[#141917] shadow-xs rounded-bl-sm'
                      }`}
                    >
                      {msg.isError && (
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-rose-700 mb-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          <span>Aviso del asistente</span>
                        </div>
                      )}

                      {msg.attachment?.kind === 'image' && (
                        <img
                          src={msg.attachment.previewUrl}
                          alt={msg.attachment.fileName}
                          className="mb-2 rounded-xl max-h-48 w-auto object-contain bg-black/10"
                        />
                      )}

                      {msg.attachment?.kind === 'audio' && (
                        <div className="mb-2">
                          <audio
                            controls
                            src={msg.attachment.previewUrl}
                            className="w-full max-w-[240px] h-9"
                          />
                        </div>
                      )}

                      <p className="whitespace-pre-line">{msg.text}</p>

                      {msg.registeredExpense && (
                        <div className="mt-2.5 pt-2.5 border-t border-emerald-100 flex items-start gap-2 rounded-xl bg-emerald-50/80 p-2.5 text-xs text-emerald-900">
                          <CheckCircle2
                            className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5"
                            aria-hidden="true"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-emerald-800">
                              Gasto registrado en el Dashboard
                            </p>
                            <p className="mt-0.5 font-mono font-semibold text-emerald-900 tabular-nums">
                              {formatCOP(msg.registeredExpense.amount)}
                            </p>
                            <p className="text-emerald-700 truncate">
                              {msg.registeredExpense.description} ·{' '}
                              {msg.registeredExpense.category} ·{' '}
                              {msg.registeredExpense.date}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {/* Typing dots indicator while server cascades models */}
              {isLoading && (
                <div className="flex items-start">
                  <div
                    className="rounded-2xl rounded-bl-sm bg-white border border-[#EAE7DF] px-4 py-3 shadow-xs flex items-center gap-2"
                    aria-label="Asistente escribiendo"
                  >
                    <span className="text-xs text-[#6B7570]">escribiendo</span>
                    <span className="flex items-center gap-1" aria-hidden="true">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B3DF5] animate-bounce [animation-delay:-0.25s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B3DF5] animate-bounce [animation-delay:-0.12s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#5B3DF5] animate-bounce" />
                    </span>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Media Permission or File Validation Error */}
            {mediaError && (
              <div className="mx-4 mb-2 px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center justify-between gap-2">
                <span>{mediaError}</span>
                <button
                  type="button"
                  onClick={() => setMediaError(null)}
                  className="text-rose-700 hover:text-rose-900 cursor-pointer"
                  aria-label="Cerrar error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Pending Attachment Preview Bar */}
            {pendingAttachment && (
              <div className="mx-4 mb-2 p-2.5 rounded-2xl bg-white border border-[#E5E3DC] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {pendingAttachment.kind === 'image' ? (
                    <img
                      src={pendingAttachment.previewUrl}
                      alt={pendingAttachment.fileName}
                      className="w-11 h-11 rounded-xl object-cover shrink-0 border border-[#EFECE4]"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-xl bg-[#5B3DF5]/10 text-[#5B3DF5] flex items-center justify-center shrink-0">
                      <FileAudio className="w-5 h-5" aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#141917] truncate">
                      {pendingAttachment.fileName}
                    </p>
                    <p className="text-[11px] text-[#6B7570]">
                      {pendingAttachment.kind === 'image'
                        ? 'Listo para analizar recibo o apunte'
                        : 'Listo para transcribir nota de voz'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  aria-label="Quitar archivo adjunto"
                  className="w-7 h-7 rounded-full bg-[#F3F2ED] hover:bg-[#E7E5DC] text-[#4B5550] flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick Prompt Suggestions */}
            <div className="px-4 pb-2 flex items-center gap-1.5 overflow-x-auto">
              {SUGGESTED_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  disabled={isLoading || isRecording}
                  onClick={() => void sendMessage(prompt, null)}
                  className="px-3 py-1.5 rounded-full bg-[#F3F2ED] hover:bg-[#EAE7FA] hover:text-[#5B3DF5] text-xs font-medium text-[#4B5550] transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>

            {/* Hidden File Inputs */}
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              onChange={handleImageFileChange}
              className="hidden"
            />
            <input
              ref={audioInputRef}
              type="file"
              accept="audio/*"
              onChange={handleAudioFileChange}
              className="hidden"
            />

            {/* Input Form + Media Controls */}
            <div className="p-3.5 bg-white border-t border-[#EFECE4] space-y-2.5">
              {/* Media Action Strip */}
              {!isRecording ? (
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => imageInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F5F0] hover:bg-[#EAE7FA] text-xs font-medium text-[#3F4844] hover:text-[#5B3DF5] transition-colors cursor-pointer disabled:opacity-50"
                      title="Subir imagen de ticket, recibo o captura"
                    >
                      <ImagePlus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Imagen</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleOpenCamera}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F5F0] hover:bg-[#EAE7FA] text-xs font-medium text-[#3F4844] hover:text-[#5B3DF5] transition-colors cursor-pointer disabled:opacity-50"
                      title="Tomar foto con la cámara"
                    >
                      <Camera className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Cámara</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={handleStartRecording}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F5F0] hover:bg-[#EAE7FA] text-xs font-medium text-[#3F4844] hover:text-[#5B3DF5] transition-colors cursor-pointer disabled:opacity-50"
                      title="Grabar nota de voz"
                    >
                      <Mic className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Voz</span>
                    </button>

                    <button
                      type="button"
                      disabled={isLoading}
                      onClick={() => audioInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F6F5F0] hover:bg-[#EAE7FA] text-xs font-medium text-[#3F4844] hover:text-[#5B3DF5] transition-colors cursor-pointer disabled:opacity-50"
                      title="Cargar archivo de audio"
                    >
                      <FileAudio className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Audio</span>
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-2xl bg-rose-50 border border-rose-200">
                  <div className="flex items-center gap-2 text-xs font-semibold text-rose-700">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                    <span>Grabando nota de voz · {formatSeconds(recordingSeconds)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={cancelRecording}
                      className="px-2.5 py-1 rounded-full bg-white text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      onClick={handleStopRecording}
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold cursor-pointer"
                    >
                      <Square className="w-3 h-3 fill-current" aria-hidden="true" />
                      <span>Detener</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Text Input + Send */}
              <form onSubmit={handleSubmit} className="flex items-center gap-2">
                <input
                  type="text"
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder={
                    pendingAttachment
                      ? 'Agrega un comentario opcional y envía...'
                      : 'Ej. Gasté 15.000 en comida hoy...'
                  }
                  aria-label="Escribe un gasto o pregunta al asistente"
                  disabled={isLoading || isRecording}
                  className="flex-1 px-4 py-2.5 rounded-full bg-[#F6F5F0] border border-[#E5E3DC] text-sm text-[#141917] placeholder:text-[#8E9893] focus:outline-none focus:border-[#5B3DF5] disabled:opacity-60"
                />
                <button
                  type="submit"
                  disabled={
                    isLoading ||
                    isRecording ||
                    (inputValue.trim() === '' && !pendingAttachment)
                  }
                  aria-label="Enviar mensaje"
                  className="w-10 h-10 rounded-full bg-[#5B3DF5] hover:bg-[#492CE0] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
                >
                  <Send className="w-4 h-4" aria-hidden="true" />
                </button>
              </form>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
