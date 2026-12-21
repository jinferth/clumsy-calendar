#!/usr/bin/env node
/**
 * Batch generator for the 400-artwork HEYTEA fine-line watercolor catalog.
 *
 * Usage:
 *   GEMINI_API_KEY=your_key node scripts/generate-400-art.mjs --limit 20
 *   (or OPENAI_API_KEY=your_key node scripts/generate-400-art.mjs --limit 20)
 *
 * - Automatically skips any PNG already present in public/art/
 * - Generates pure-white-background HEYTEA clumsy-chic fineliner + light watercolor illustrations
 * - Saves directly to public/art/art_013.png .. public/art/art_400.png
 */
import fs from 'node:fs';
import path from 'node:path';

const OUT_DIR = path.resolve('public/art');
fs.mkdirSync(OUT_DIR, { recursive: true });

const args = process.argv.slice(2);
const limitIdx = args.indexOf('--limit');
const LIMIT = limitIdx !== -1 ? Number(args[limitIdx + 1]) || 20 : 20;

const SUBJECTS = [
  'a ceramic teapot pouring pale green tea into a tiny cup',
  'a minimalist round-headed character staring lazily at a floating cloud',
  'two slender wildflowers in a clear glass milk bottle',
  'a steaming white porcelain noodle bowl with chopsticks and green onion',
  'a small cat napping on a folded sunlit quilt over a balcony railing',
  'a minimalist character strolling with hands in pockets along a quiet path',
  'a freshly peeled apple with a curling ribbon of peel and a small paring knife',
  'raindrops trailing down a wooden windowpane with a warm mug on the sill',
  'a minimalist character riding a slender vintage bicycle with oranges in the basket',
  'a cream paper envelope sealed with a tiny sage-green sticker and a wooden pencil',
  'five plump hand-pinched dumplings on a blue-rimmed ceramic plate',
  'a tiny minimalist character sitting on a pale crescent moon dangling a star',
  'a chilled wedge of watermelon with a small metal spoon beside it',
  'a warm slice of toast with a tiny pat of melting pale butter on a plate',
  'a minimalist character watering a slender sapling with a pale blue watering can',
  'a tiny minimalist character playfully pushing a giant mandarin orange',
  'a tiny minimalist character hugging an oversized warm ceramic teacup',
  'three delicate fan-shaped golden ginkgo leaves resting on an open book',
  'a curled-up cat sleeping beside a pair of round wire-frame glasses',
  'a minimalist character holding a string to a tiny diamond kite in the breeze',
];

const VARIATIONS = [
  'in soft morning light',
  'in quiet afternoon warmth',
  'in gentle twilight mood',
  'with a few delicate raindrop lines',
  'with gentle curving wind wisps',
  'paired with a tiny spring sprout',
  'paired with a tiny pale ice cube',
  'paired with a fallen ochre leaf',
  'paired with a tiny wisp of warm steam',
  'resting beside a quiet windowsill',
  'resting casually on a bare wooden corner',
  'resting lightly on a few blades of grass',
  'with a tiny crescent moon nearby',
  'with a tiny sketchy cloud drifting nearby',
  'beside a tiny ceramic teacup',
  'watched quietly by a tiny sitting cat',
  'beside a single tiny wildflower',
  'resting near two smooth river pebbles',
  'resting beside a half-open paperback',
  'accompanied by a tiny walking silhouette',
];

function buildPrompt(subject) {
  return [
    'Generate a single minimalist Chinese hand-drawn illustration on a PURE SOLID WHITE (#FFFFFF) background.',
    `Subject: ${subject}.`,
    'Style: Modern HEYTEA clumsy-chic literary poster illustration — ultra-fine, slightly unsteady black fineliner/pencil sketchy ink outlines with tiny natural imperfections and authentic everyday details (NOT thick vector icons, NOT cartoonish). Very light, airy, low-saturation watercolor wash accents (at most 2 muted tones) applied sparingly.',
    'Composition: Centered object occupying ~62% of the square frame with generous pure #FFFFFF white margins on all sides.',
    'Strict constraints: PURE #FFFFFF background with no texture, no shadow borders, NO text, NO Chinese characters, NO letters, NO numbers, NO arrows.',
  ].join('\n');
}

async function generateWithOpenAI(prompt, apiKey) {
  const res = await fetch('https://api.openai.com/v1/images/generations', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model: 'gpt-image-1', prompt, size: '1024x1024', background: 'transparent' }),
  });
  if (!res.ok) throw new Error(`OpenAI HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return Buffer.from(data.data[0].b64_json, 'base64');
}

async function generateWithGemini(prompt, apiKey) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-generate-002:predict?key=${apiKey}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ instances: [{ prompt }], parameters: { sampleCount: 1, aspectRatio: '1:1' } }),
  });
  if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return Buffer.from(data.predictions[0].bytesBase64Encoded, 'base64');
}

async function main() {
  const openaiKey = process.env.OPENAI_API_KEY;
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!openaiKey && !geminiKey) {
    console.log('未检测到 API Key。请设置 GEMINI_API_KEY 或 OPENAI_API_KEY 后运行：');
    console.log('  $env:GEMINI_API_KEY="your_key"; npm run gen:art -- --limit 20');
    process.exit(0);
  }

  let done = 0;
  let seq = 13;
  for (let v = 0; v < VARIATIONS.length && seq <= 400 && done < LIMIT; v++) {
    for (let s = 0; s < SUBJECTS.length && seq <= 400 && done < LIMIT; s++) {
      const id = `art_${String(seq).padStart(3, '0')}`;
      const outPath = path.join(OUT_DIR, `${id}.png`);
      seq++;
      if (fs.existsSync(outPath)) continue;

      const prompt = buildPrompt(`${SUBJECTS[s]}, ${VARIATIONS[v]}`);
      console.log(`[${done + 1}/${LIMIT}] Generating ${id}.png ...`);
      const buf = openaiKey
        ? await generateWithOpenAI(prompt, openaiKey)
        : await generateWithGemini(prompt, geminiKey);
      fs.writeFileSync(outPath, buf);
      done++;
    }
  }
  console.log(`完成！本次生成 ${done} 张，已保存至 public/art/。`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
