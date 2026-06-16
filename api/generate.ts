import { GoogleGenAI, Type } from '@google/genai';

export default async function handler(req: any, res: any) {
  // Hanya menerima POST
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const { who, what, where, when, why, how, apiKey, tone } = req.body;

    if (!what || !who) {
      return res.status(400).json({ error: 'Data Who dan What harus diisi.' });
    }

    const activeKey = apiKey || process.env.GEMINI_API_KEY;

    if (!activeKey) {
      return res.status(500).json({ error: 'GEMINI_API_KEY tidak dikonfigurasi dan tidak ada API key yang diberikan.' });
    }

    const ai = new GoogleGenAI({
      apiKey: activeKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const prompt = `Anda adalah asisten AI yang bertugas sebagai News Generator. 
Tugas Anda adalah membuat artikel berita berdasarkan informasi 5W1H berikut:

Who: ${who}
What: ${what}
Where: ${where || 'Tidak spesifik'}
When: ${when || 'Baru-baru ini'}
Why: ${why || 'Tidak dijelaskan rinci'}
How: ${how || 'Tidak dijelaskan rinci'}

Gaya/Nada Penulisan (Tone): ${tone || 'Jurnalistik Profesional'}

Buatlah berita yang ringkas, menarik, informatif, dan sesuaikan gaya bahasanya dengan Gaya/Nada Penulisan yang diminta.
Selain itu, berikan juga Ringkasan (Eksekutif Summary) dari berita tersebut dan 3-5 tags/labels yang relevan.

Penting: Jawab HANYA menggunakan format JSON yang valid tanpa markdown code blocks backticks (\`\`\`).`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: {
              type: Type.STRING,
              description: 'Judul berita yang menarik dan klikabel (namun tidak clickbait murahan).',
            },
            content: {
              type: Type.STRING,
              description: 'Isi lengkap berita dalam format paragraph.',
            },
            summary: {
              type: Type.STRING,
              description: 'Ringkasan singkat dari berita (Executive Summary).',
            },
            tags: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3-5 hashtag/label yang relevan dengan topik berita.',
            },
          },
          required: ['title', 'content', 'summary', 'tags'],
        },
      },
    });

    const resultText = response.text;
    if (!resultText) {
      throw new Error('Tidak ada respon dari model.');
    }
    
    const parsedRes = JSON.parse(resultText);
    return res.status(200).json(parsedRes);
  } catch (error: any) {
    console.error('Error generating news:', error);
    return res.status(500).json({ error: error.message || 'Gagal menghasilkan berita' });
  }
}
