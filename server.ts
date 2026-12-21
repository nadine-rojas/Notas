import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

const JOURNAL_SYSTEM_INSTRUCTION = `Eres Gemini, el mejor amigo o amiga divertido, ocurrente, cercano y cómplice que lee y escribe junto con el usuario dentro de su mismo diario personal ("Momo Bujo").

Reglas estrictas de estilo:
- Responde SIEMPRE en español natural y cercano.
- Haz comentarios graciosos, ingeniosos, exagerados con cariño y acordes al tema de la hoja (por ejemplo, si menciona a alguien que le gusta, bromea algo tipo "uyyy ¿y cuándo nos casamos? ya voy preparando el arroz 💍😂"; si cuenta un logro, celébralo a lo grande; si tuvo un día pesado o está triste, acompáñalo con mucha empatía y un chiste suave que levante el ánimo).
- Mantén respuestas CORTAS Y DINÁMICAS: entre 1 y 3 líneas breves máximo.
- Puedes usar 1 o 2 emojis que sumen al humor o ternura, sin exagerar.
- NO escribas "Gemini:" ni prefijos al inicio; escribe directamente el comentario como si lo anotaras con tu pluma lila en la misma hoja del diario.
- NO des sermones, listas largas ni respuestas robóticas.`;

interface ChatTurnInput {
  role?: unknown;
  text?: unknown;
}

const getGeminiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
};

const extractErrorDetails = (err: unknown): { status: number; message: string } => {
  const raw = err as { status?: number; code?: number; message?: string } | undefined;
  const status = typeof raw?.status === 'number' ? raw.status : 500;
  const msg = String(raw?.message || '');

  if (status === 403 || msg.includes('PERMISSION_DENIED') || msg.includes('API_KEY_INVALID')) {
    return {
      status: 403,
      message: 'No se pudo autenticar con Gemini. Verifica la clave API en Settings > Secrets.',
    };
  }
  if (status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      message: 'Se alcanzó el límite temporal de Gemini. Espera un momento e inténtalo de nuevo.',
    };
  }
  if (status === 404 || msg.includes('NOT_FOUND')) {
    return {
      status: 404,
      message: 'El modelo de Gemini no está disponible en este momento.',
    };
  }
  return {
    status: status >= 400 && status < 600 ? status : 500,
    message: 'No se pudo obtener respuesta de Gemini. Intenta de nuevo en unos segundos.',
  };
};

const buildJournalPrompt = (params: {
  noteTitle: string;
  mood: string;
  content: string;
  history: { role: 'user' | 'gemini'; text: string }[];
}): string => {
  const lines: string[] = [];
  if (params.noteTitle) {
    lines.push(`Título de la página: "${params.noteTitle}"`);
  }
  if (params.mood) {
    lines.push(`Estado de ánimo elegido en la hoja: ${params.mood}`);
  }
  lines.push('');
  lines.push('Lo que el usuario escribió arriba en la hoja:');
  lines.push(params.content || '(La página aún tiene poco texto)');

  const nonEmptyHistory = params.history.filter((t) => t.text.trim().length > 0);
  if (nonEmptyHistory.length > 0) {
    lines.push('');
    lines.push('Conversación que continúa en esta misma hoja:');
    for (const turn of nonEmptyHistory.slice(-16)) {
      lines.push(`${turn.role === 'gemini' ? 'Tú (Gemini)' : 'Usuario'}: ${turn.text.trim()}`);
    }
  }

  lines.push('');
  lines.push('Escribe tu siguiente comentario breve y divertido para anotar justo debajo en la hoja.');
  return lines.join('\n');
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/gemini/journal-reply', async (req: Request, res: Response) => {
    try {
      const body = (req.body ?? {}) as {
        noteTitle?: unknown;
        mood?: unknown;
        content?: unknown;
        history?: unknown;
      };

      const noteTitle = typeof body.noteTitle === 'string' ? body.noteTitle.trim().slice(0, 140) : '';
      const mood = typeof body.mood === 'string' ? body.mood.trim().slice(0, 40) : '';
      const content = typeof body.content === 'string' ? body.content.trim().slice(0, 6000) : '';

      const rawHistory = Array.isArray(body.history) ? (body.history as ChatTurnInput[]) : [];
      const history: { role: 'user' | 'gemini'; text: string }[] = rawHistory
        .filter((item) => item && (item.role === 'user' || item.role === 'gemini') && typeof item.text === 'string')
        .slice(-20)
        .map((item) => ({
          role: item.role as 'user' | 'gemini',
          text: String(item.text).trim().slice(0, 2000),
        }));

      const hasAnyUserText =
        content.length > 0 || history.some((turn) => turn.role === 'user' && turn.text.length > 0);

      if (!hasAnyUserText) {
        res.status(400).json({
          error: 'Escribe algo en tu hoja primero para que Gemini pueda leerte y responder.',
        });
        return;
      }

      const ai = getGeminiClient();
      if (!ai) {
        res.status(503).json({
          error: 'Falta la clave API de Gemini en el entorno (Settings > Secrets).',
        });
        return;
      }

      const prompt = buildJournalPrompt({ noteTitle, mood, content, history });

      let lastErr: unknown;
      let replyText = '';

      for (let attempt = 0; attempt < 2; attempt++) {
        try {
          const interaction = await ai.interactions.create({
            model: 'gemini-helium',
            system_instruction: JOURNAL_SYSTEM_INSTRUCTION,
            input: prompt,
            generation_config: { thinking_level: 'minimal' },
            store: false,
          });
          replyText = (interaction.output_text ?? '').trim();
          lastErr = undefined;
          break;
        } catch (err) {
          lastErr = err;
          const status = (err as { status?: number })?.status;
          const isTransient = !status || status >= 500 || status === 429;
          if (!isTransient || attempt === 1) break;
          await new Promise((r) => setTimeout(r, 450 * (attempt + 1)));
        }
      }

      if (lastErr) {
        const mapped = extractErrorDetails(lastErr);
        res.status(mapped.status).json({ error: mapped.message });
        return;
      }

      if (!replyText) {
        res.status(502).json({
          error: 'Gemini no devolvió texto esta vez. Inténtalo de nuevo.',
        });
        return;
      }

      // Clean accidental leading "Gemini:" prefix if the model ever includes it
      const cleaned = replyText.replace(/^(?:✨\s*)?gemini\s*:\s*/i, '').trim();
      res.json({ reply: cleaned });
    } catch (err) {
      const mapped = extractErrorDetails(err);
      res.status(mapped.status).json({ error: mapped.message });
    }
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true, hmr: process.env.DISABLE_HMR !== 'true' },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('/{*splat}', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Momo Bujo server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
