import 'dotenv/config';
import express, { Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  FunctionDeclaration,
  GenerateContentResponse,
  GoogleGenAI,
  Part,
  Type,
} from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

// Prioritized active free-tier model cascade (fallback on 429 / 503 / 404)
const PRIORITIZED_MODELS = [
  'gemini-3.5-flash-lite',
  'gemini-4-hydrogen',
  'gemini-3.1-flash-lite',
] as const;

const VALID_EXPENSE_CATEGORIES = [
  'Alimentación',
  'Transporte',
  'Servicios públicos',
  'Ropa y compras personales',
  'Entretenimiento y ocio',
] as const;

const ALLOWED_IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/heic',
  'image/heif',
]);

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp3',
  'audio/mpeg',
  'audio/wav',
  'audio/wave',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/flac',
]);

const registerExpenseDeclaration: FunctionDeclaration = {
  name: 'registerExpense',
  description:
    'Registra un gasto personal en pesos colombianos (COP) en el presupuesto mensual del usuario.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      amount: {
        type: Type.NUMBER,
        description:
          'Monto numérico del gasto en pesos colombianos (COP), mayor que cero.',
      },
      date: {
        type: Type.STRING,
        description: 'Fecha del gasto en formato estricto YYYY-MM-DD.',
      },
      description: {
        type: Type.STRING,
        description:
          'Descripción breve y clara del gasto (ej. Almuerzo, Café, Transporte).',
      },
      category: {
        type: Type.STRING,
        description:
          'Categoría del gasto. Debe ser exactamente una de: Alimentación, Transporte, Servicios públicos, Ropa y compras personales, Entretenimiento y ocio.',
      },
    },
    required: ['amount', 'date', 'description', 'category'],
  },
};

interface AttachmentInput {
  kind: 'image' | 'audio';
  mimeType: string;
  data: string;
}

interface ChatMessageInput {
  role: 'user' | 'assistant';
  text: string;
  attachment?: AttachmentInput;
}

interface BudgetContextInput {
  userName: string;
  monthLabel: string;
  monthlyBudget: number;
  totalIncome: number;
  totalSpent: number;
  availableBalance: number;
  todayISO: string;
}

interface ExtractedFunctionCall {
  id?: string;
  name: string;
  args: Record<string, unknown>;
}

function normalizeMimeType(rawMime: string): string {
  return rawMime.split(';')[0].trim().toLowerCase();
}

function extractHttpStatus(err: unknown): number {
  if (!err || typeof err !== 'object') return 500;
  const anyErr = err as Record<string, unknown>;

  if (typeof anyErr.status === 'number') return anyErr.status;
  if (typeof anyErr.code === 'number') return anyErr.code;

  if (anyErr.error && typeof anyErr.error === 'object') {
    const inner = anyErr.error as Record<string, unknown>;
    if (typeof inner.code === 'number') return inner.code;
    if (typeof inner.status === 'string') {
      if (inner.status === 'RESOURCE_EXHAUSTED') return 429;
      if (inner.status === 'UNAVAILABLE') return 503;
      if (inner.status === 'NOT_FOUND') return 404;
    }
  }

  const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
  if (
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.toLowerCase().includes('quota')
  ) {
    return 429;
  }
  if (
    msg.includes('503') ||
    msg.includes('UNAVAILABLE') ||
    msg.toLowerCase().includes('overloaded')
  ) {
    return 503;
  }
  if (msg.includes('404') || msg.includes('NOT_FOUND')) {
    return 404;
  }
  if (msg.includes('403') || msg.includes('PERMISSION_DENIED')) {
    return 403;
  }
  if (msg.includes('400') || msg.includes('API_KEY_INVALID')) {
    return 400;
  }
  return 500;
}

function extractErrorMessage(err: unknown): string {
  if (!err) return 'Error desconocido al consultar el asistente.';
  if (typeof err === 'string') return err;
  if (err instanceof Error) return err.message;
  if (
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    return (err as { message: string }).message;
  }
  return 'Error interno del servidor al procesar la solicitud.';
}

function extractPartsFromResponse(response: GenerateContentResponse): {
  text: string;
  functionCalls: ExtractedFunctionCall[];
} {
  const parts = response.candidates?.[0]?.content?.parts ?? [];
  const textChunks: string[] = [];
  const functionCalls: ExtractedFunctionCall[] = [];

  for (const part of parts) {
    const isThought = (part as { thought?: boolean }).thought === true;
    if (!isThought && typeof part.text === 'string' && part.text.trim() !== '') {
      textChunks.push(part.text.trim());
    }

    if (part.functionCall && typeof part.functionCall.name === 'string') {
      functionCalls.push({
        id: part.functionCall.id,
        name: part.functionCall.name,
        args: (part.functionCall.args ?? {}) as Record<string, unknown>,
      });
    }
  }

  if (functionCalls.length === 0 && Array.isArray(response.functionCalls)) {
    for (const fc of response.functionCalls) {
      if (fc && typeof fc.name === 'string') {
        functionCalls.push({
          id: fc.id,
          name: fc.name,
          args: (fc.args ?? {}) as Record<string, unknown>,
        });
      }
    }
  }

  return {
    text: textChunks.join('\n').trim(),
    functionCalls,
  };
}

function formatCOPServer(amount: number): string {
  const formatted = new Intl.NumberFormat('es-CO', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
  return `$${formatted} COP`;
}

async function createApp() {
  const app = express();
  app.use(express.json({ limit: '20mb' }));

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      res.status(500).json({
        code: 500,
        error: 'GEMINI_API_KEY no está configurada en el servidor.',
      });
      return;
    }

    const body = req.body as {
      messages?: unknown;
      budgetContext?: unknown;
    };

    if (!Array.isArray(body?.messages) || body.messages.length === 0) {
      res.status(400).json({
        code: 400,
        error: 'Se requiere al menos un mensaje para conversar con el asistente.',
      });
      return;
    }

    const sanitizedMessages: ChatMessageInput[] = [];
    for (const rawMsg of body.messages.slice(-24)) {
      if (!rawMsg || typeof rawMsg !== 'object') continue;
      const msg = rawMsg as Partial<ChatMessageInput>;
      if (msg.role !== 'user' && msg.role !== 'assistant') continue;

      const cleanText =
        typeof msg.text === 'string' ? msg.text.trim().slice(0, 2000) : '';

      let validAttachment: AttachmentInput | undefined;
      if (msg.attachment && typeof msg.attachment === 'object') {
        const att = msg.attachment as Partial<AttachmentInput>;
        if (
          (att.kind === 'image' || att.kind === 'audio') &&
          typeof att.mimeType === 'string' &&
          typeof att.data === 'string' &&
          att.data.length > 0 &&
          att.data.length <= 18_000_000
        ) {
          const normMime = normalizeMimeType(att.mimeType);
          const isValidMime =
            att.kind === 'image'
              ? ALLOWED_IMAGE_MIMES.has(normMime)
              : ALLOWED_AUDIO_MIMES.has(normMime);
          if (isValidMime) {
            validAttachment = {
              kind: att.kind,
              mimeType: normMime === 'image/jpg' ? 'image/jpeg' : normMime,
              data: att.data,
            };
          } else {
            res.status(400).json({
              code: 400,
              error: `Tipo de archivo no soportado (${normMime}).`,
            });
            return;
          }
        }
      }

      if (!cleanText && !validAttachment) continue;

      sanitizedMessages.push({
        role: msg.role,
        text: cleanText,
        attachment: validAttachment,
      });
    }

    if (sanitizedMessages.length === 0) {
      res.status(400).json({
        code: 400,
        error: 'Los mensajes enviados no tienen un formato válido.',
      });
      return;
    }

    const rawCtx = (body.budgetContext ?? {}) as Partial<BudgetContextInput>;
    const budgetContext: BudgetContextInput = {
      userName:
        typeof rawCtx.userName === 'string' && rawCtx.userName.trim()
          ? rawCtx.userName.trim().slice(0, 40)
          : 'Usuario',
      monthLabel:
        typeof rawCtx.monthLabel === 'string' && rawCtx.monthLabel.trim()
          ? rawCtx.monthLabel.trim().slice(0, 40)
          : 'Mes actual',
      monthlyBudget: Number.isFinite(Number(rawCtx.monthlyBudget))
        ? Number(rawCtx.monthlyBudget)
        : 0,
      totalIncome: Number.isFinite(Number(rawCtx.totalIncome))
        ? Number(rawCtx.totalIncome)
        : 0,
      totalSpent: Number.isFinite(Number(rawCtx.totalSpent))
        ? Number(rawCtx.totalSpent)
        : 0,
      availableBalance: Number.isFinite(Number(rawCtx.availableBalance))
        ? Number(rawCtx.availableBalance)
        : 0,
      todayISO:
        typeof rawCtx.todayISO === 'string' &&
        /^\d{4}-\d{2}-\d{2}$/.test(rawCtx.todayISO)
          ? rawCtx.todayISO
          : new Date().toISOString().slice(0, 10),
    };

    const systemInstruction = [
      'Eres el asistente financiero inteligente de "Mi Presupuesto Mensual" en Colombia.',
      'Sé breve, amable y experto en finanzas personales. Responde siempre en español claro y natural.',
      `Contexto financiero actual (${budgetContext.monthLabel}):`,
      `- Nombre del usuario: ${budgetContext.userName}`,
      `- Fecha actual de referencia: ${budgetContext.todayISO}`,
      `- Presupuesto base del mes: ${formatCOPServer(budgetContext.monthlyBudget)}`,
      `- Ingresos adicionales registrados: ${formatCOPServer(budgetContext.totalIncome)}`,
      `- Total gastado hasta ahora: ${formatCOPServer(budgetContext.totalSpent)}`,
      `- Saldo disponible actual: ${formatCOPServer(budgetContext.availableBalance)}`,
      `Categorías válidas para gastos: ${VALID_EXPENSE_CATEGORIES.join(', ')}.`,
      'Cuando el usuario indique que realizó un gasto o pagó algo (por ejemplo: "Gasté 500 en comida hoy" o "Pagué 25 mil de transporte"), llama inmediatamente a la función registerExpense extrayendo amount (número positivo en COP), date (YYYY-MM-DD usando la fecha actual si dice "hoy"), description (texto corto) y category (la categoría más adecuada de la lista válida), y confirma amablemente los datos registrados.',
      'Si el usuario pregunta por su presupuesto o saldo disponible, responde con las cifras exactas en pesos colombianos (COP) del contexto actual.',
      '',
      'REGLAS PARA IMÁGENES, AUDIO Y CONTEXTO DINÁMICO:',
      '- Imagen (ticket, recibo, captura de compra o apunte de gasto): Extrae monto, fecha y descripción. Si la imagen es borrosa, un dato no se ve o está dudoso, pregunta al usuario antes de guardar; NO inventes información.',
      '- Audio (nota de voz grabada o cargada): Transcribe brevemente el audio y extrae monto, fecha y descripción. Si falta algún dato o no está claro, solicita aclaración antes de guardar; NO inventes datos.',
      '- Validación de contenido: Si la imagen o el audio no tiene que ver con gastos o finanzas de Mi Presupuesto, indica claramente que no puedes procesarlo ni registrarlo.',
      '- Reglas de registro: Usa siempre la herramienta registerExpense únicamente para guardar datos confirmados y completos.',
      `- Personalización: Al finalizar un registro, dirígete al usuario por su nombre (ej: "¡Listo, ${budgetContext.userName}! He guardado tu gasto...").`,
      '- Consultas de compras: Para consultas sobre si puede comprar algo, compara el gasto solicitado con el saldo disponible actual en el contexto.',
      '- Contexto Dinámico: Siempre utiliza la fecha actual, el nombre del usuario y el saldo disponible proporcionados en este contexto.',
    ].join('\n');

    // Ensure conversation history sent to Gemini begins with a user turn
    const firstUserIdx = sanitizedMessages.findIndex((m) => m.role === 'user');
    const conversationMessages =
      firstUserIdx >= 0 ? sanitizedMessages.slice(firstUserIdx) : sanitizedMessages;

    const contents = conversationMessages.map((msg) => {
      const parts: Part[] = [];
      if (msg.attachment) {
        parts.push({
          inlineData: {
            mimeType: msg.attachment.mimeType,
            data: msg.attachment.data,
          },
        });
      }
      if (msg.text) {
        parts.push({ text: msg.text });
      } else if (msg.attachment?.kind === 'image') {
        parts.push({
          text: 'Analiza esta imagen. Si es un ticket, recibo, captura de compra o apunte de gasto, extrae monto, fecha y descripción. Si faltan datos o está borrosa, pregúntame antes de guardar. Si no tiene relación con gastos, indícamelo.',
        });
      } else if (msg.attachment?.kind === 'audio') {
        parts.push({
          text: 'Transcribe esta nota de voz y extrae monto, fecha y descripción si se trata de un gasto. Si falta algún dato, pregúntame antes de guardar. Si no tiene relación con gastos, indícamelo.',
        });
      }

      return {
        role: msg.role === 'assistant' ? 'model' : 'user',
        parts,
      };
    });

    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    let lastError: unknown = null;
    let lastStatus = 500;
    let succeededModel: string | null = null;
    let finalResponse: GenerateContentResponse | null = null;

    for (const modelName of PRIORITIZED_MODELS) {
      try {
        const result = await ai.models.generateContent({
          model: modelName,
          contents,
          config: {
            systemInstruction,
            tools: [{ functionDeclarations: [registerExpenseDeclaration] }],
          },
        });
        finalResponse = result;
        succeededModel = modelName;
        break;
      } catch (err) {
        const status = extractHttpStatus(err);
        lastError = err;
        lastStatus = status;

        if (status === 429 || status === 503 || status === 404) {
          console.warn(
            `[Assistant] Modelo ${modelName} falló con código ${status}. Probando siguiente modelo...`
          );
          continue;
        }
        break;
      }
    }

    if (!finalResponse) {
      const technicalMessage = extractErrorMessage(lastError);
      res.status(lastStatus >= 400 && lastStatus < 600 ? lastStatus : 500).json({
        code: lastStatus,
        error: technicalMessage,
      });
      return;
    }

    const extracted = extractPartsFromResponse(finalResponse);

    let replyText = extracted.text;
    const expenseCall = extracted.functionCalls.find(
      (fc) => fc.name === 'registerExpense'
    );

    if (!replyText && expenseCall) {
      const amt = Number(expenseCall.args.amount) || 0;
      const desc = String(expenseCall.args.description ?? 'Gasto');
      const cat = String(expenseCall.args.category ?? 'Alimentación');
      const dateStr = String(expenseCall.args.date ?? budgetContext.todayISO);
      replyText = `¡Listo, ${budgetContext.userName}! He guardado tu gasto de ${formatCOPServer(amt)} en "${desc}" (${cat}) para el ${dateStr}.`;
    } else if (!replyText) {
      replyText =
        'Recibí tu mensaje. ¿En qué gasto o consulta de tu presupuesto te puedo ayudar?';
    }

    res.json({
      model: succeededModel,
      reply: replyText,
      functionCalls: extracted.functionCalls,
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(
      `Servidor de Mi Presupuesto Mensual ejecutándose en http://0.0.0.0:${PORT}`
    );
  });
}

createApp().catch((err) => {
  console.error('Error al iniciar el servidor:', err);
  process.exit(1);
});
