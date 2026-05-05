import { uploadToR2, generateKey } from './r2.js';

const DASHSCOPE_URL = 'https://dashscope.aliyuncs.com/api/v1/services/aigc/multimodal-generation/generation';

export async function generateTTS(text, voiceConfig = {}) {
  const apiKey = process.env.DASHSCOPE_TTS_API_KEY;
  if (!apiKey) return null;

  try {
    const res = await fetch(DASHSCOPE_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'qwen3-tts-flash',
        input: {
          text,
          voice: voiceConfig.voice || 'Cherry',
          language_type: 'Chinese',
        },
      }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.error('TTS API error:', res.status, err);
      return null;
    }

    const data = await res.json();
    const audioUrl = data?.output?.audio?.url;
    if (!audioUrl) {
      console.error('TTS: no audio URL in response:', JSON.stringify(data).substring(0, 300));
      return null;
    }

    // 下载临时音频文件并上传到 R2
    const audioRes = await fetch(audioUrl);
    if (!audioRes.ok) return null;

    const buffer = Buffer.from(await audioRes.arrayBuffer());
    if (buffer.length < 100) return null;

    const key = generateKey('audio', 'wav');
    return await uploadToR2(buffer, key, 'audio/wav');
  } catch (err) {
    console.error('TTS error:', err);
    return null;
  }
}

export const VOICE_MAP = {
  niannian: { voice: 'Mia' },
  lingshuang: { voice: 'Sohee' },
  xiaorou: { voice: 'Maia' },
};
