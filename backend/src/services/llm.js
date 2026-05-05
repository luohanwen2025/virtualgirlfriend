const ARK_API_URL = 'https://ark.cn-beijing.volces.com/api/v3/chat/completions';

export async function streamChat(messages, onChunk) {
  const res = await fetch(ARK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.ARK_LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.ARK_LLM_MODEL || 'doubao-seed-character-251128',
      messages,
      stream: true,
    }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`LLM API error: ${res.status} ${err}`);
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() || '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || !trimmed.startsWith('data: ')) continue;
      const data = trimmed.slice(6);
      if (data === '[DONE]') return;

      try {
        const json = JSON.parse(data);
        const content = json.choices?.[0]?.delta?.content;
        if (content) onChunk(content);
      } catch {
        // 跳过解析失败的行
      }
    }
  }
}

// 非流式调用（用于画像提取、好感度分析等）
export async function chatOnce(messages) {
  const res = await fetch(ARK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${process.env.ARK_LLM_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.ARK_LLM_MODEL || 'doubao-seed-character-251128',
      messages,
      stream: false,
    }),
  });

  if (!res.ok) {
    throw new Error(`LLM API error: ${res.status}`);
  }

  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}
