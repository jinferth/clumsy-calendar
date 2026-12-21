// Vercel Serverless Function: POST /api/mood
// Lightweight LLM copywriter + 400-art semantic picker with per-IP daily rate limit.
// Configure ANY ONE of GEMINI_API_KEY / DEEPSEEK_API_KEY / OPENAI_API_KEY in Vercel Env Vars.

interface CandidateArt {
  id: string;
  label: string;
  category: string;
}

interface ReqBody {
  mood?: string;
  dateKey?: string;
  recipient?: string;
  occasion?: string;
  reroll?: number;
  candidates?: CandidateArt[];
}

const DAILY_LIMIT = 15;
const ipHits = new Map<string, { day: string; count: number }>();

function checkRateLimit(ip: string): boolean {
  const day = new Date().toISOString().slice(0, 10);
  const rec = ipHits.get(ip);
  if (!rec || rec.day !== day) {
    ipHits.set(ip, { day, count: 1 });
    return true;
  }
  if (rec.count >= DAILY_LIMIT) return false;
  rec.count += 1;
  return true;
}

function buildSystemPrompt(): string {
  return [
    '你是「拙纸日历」的喜茶极简文艺文案师，擅长用克制、松弛、带一点日常烟火气的中文短句安慰年轻人。',
    '根据用户今天的心情（或写给 TA 的祝福）以及提供的候选插画清单，挑选最贴切的一幅画，并只输出严格 JSON：',
    '{"title":"2到4个中文字竖排大标题","sub1":"4到10个字第一行轻巧配文","sub2":"4到10个字第二行轻巧配文","note":"2到4个字插画旁小注","artId":"必须严格来自候选列表的id","accentHex":"低饱和莫兰迪色如#9eb892"}',
    '规则：不要鸡汤说教，不要感叹号堆砌，不要输出 JSON 以外的任何字符。',
  ].join('\n');
}

function buildUserPrompt(body: ReqBody): string {
  const list = (body.candidates ?? [])
    .slice(0, 36)
    .map((c) => `${c.id}:${c.label}(${c.category})`)
    .join(' | ');
  const target = body.recipient ? `写给「${body.recipient}」（场合：${body.occasion || '祝福'}）` : '写给今天的自己';
  return `日期：${body.dateKey || ''}\n对象：${target}\n用户的话：${body.mood || ''}\n变体编号：${body.reroll || 0}\n候选插画：${list}`;
}

function parseJsonSafe(raw: string): Record<string, string> | null {
  const cleaned = raw.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(cleaned.slice(start, end + 1));
  } catch {
    return null;
  }
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const ip =
    String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || 'anon')
      .split(',')[0]
      .trim();

  if (!checkRateLimit(ip)) {
    res.status(429).json({ error: 'Daily limit reached' });
    return;
  }

  const body: ReqBody = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
  const mood = String(body.mood || '').trim().slice(0, 80);
  const candidates = Array.isArray(body.candidates) ? body.candidates : [];
  if (!mood || candidates.length === 0) {
    res.status(400).json({ error: 'Missing mood or candidates' });
    return;
  }

  const sys = buildSystemPrompt();
  const usr = buildUserPrompt({ ...body, mood });
  const geminiKey = process.env.GEMINI_API_KEY;
  const deepseekKey = process.env.DEEPSEEK_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  try {
    let rawText = '';

    if (geminiKey) {
      const r = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: sys }] },
            contents: [{ role: 'user', parts: [{ text: usr }] }],
            generationConfig: { temperature: 0.85, responseMimeType: 'application/json' },
          }),
        },
      );
      if (r.ok) {
        const j: any = await r.json();
        rawText = j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
      }
    } else if (deepseekKey || openaiKey) {
      const base = deepseekKey
        ? 'https://api.deepseek.com/v1/chat/completions'
        : `${process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1'}/chat/completions`;
      const model = deepseekKey ? 'deepseek-chat' : process.env.OPENAI_MODEL || 'gpt-4o-mini';
      const key = deepseekKey || openaiKey;
      const r = await fetch(base, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.85,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: sys },
            { role: 'user', content: usr },
          ],
        }),
      });
      if (r.ok) {
        const j: any = await r.json();
        rawText = j?.choices?.[0]?.message?.content || '';
      }
    } else {
      res.status(503).json({ error: 'No LLM API key configured' });
      return;
    }

    const parsed = parseJsonSafe(rawText);
    const validIds = new Set(candidates.map((c) => c.id));
    if (!parsed || !parsed.title || !validIds.has(parsed.artId)) {
      res.status(502).json({ error: 'Invalid model output' });
      return;
    }

    res.status(200).json({
      title: String(parsed.title).trim().slice(0, 4),
      sub1: String(parsed.sub1 || '').trim().slice(0, 12),
      sub2: String(parsed.sub2 || '').trim().slice(0, 12),
      note: String(parsed.note || '').trim().slice(0, 5),
      artId: parsed.artId,
      accentHex: /^#[0-9a-fA-F]{6}$/.test(parsed.accentHex || '') ? parsed.accentHex : '#9eb892',
    });
  } catch {
    res.status(502).json({ error: 'Upstream LLM error' });
  }
}
