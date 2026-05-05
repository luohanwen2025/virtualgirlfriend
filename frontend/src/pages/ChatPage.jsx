import { useState, useEffect, useRef, useCallback } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { chat as chatApi, characters as charApi, images as imageApi, email as emailApi } from '../lib/api';

export default function ChatPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { logout } = useAuth();

  const [conv, setConv] = useState(null);
  const [char, setChar] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [streaming, setStreaming] = useState(false);
  const [streamText, setStreamText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sendingLetter, setSendingLetter] = useState(false);

  const messagesEnd = useRef(null);
  const inputRef = useRef(null);

  const convId = searchParams.get('conv');

  // 加载会话和消息
  useEffect(() => {
    if (!convId) { navigate('/select'); return; }
    (async () => {
      try {
        const convs = await chatApi.listConversations();
        const current = convs.find((c) => c.id === convId);
        if (!current) { navigate('/select'); return; }
        setConv(current);

        const charData = await charApi.get(current.characterId);
        setChar(charData);

        const msgs = await chatApi.getMessages(convId);
        setMessages(msgs);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    })();
  }, [convId]);

  const scrollToBottom = useCallback(() => {
    messagesEnd.current?.scrollIntoView({ behavior: 'smooth' });
  }, []);

  useEffect(() => { scrollToBottom(); }, [messages, streamText]);

  // 发送消息（SSE streaming）
  const handleSend = async () => {
    const text = input.trim();
    if (!text || streaming) return;
    setInput('');
    setStreaming(true);
    setStreamText('');

    // 立即显示用户消息
    const userMsg = {
      id: `temp-${Date.now()}`,
      role: 'user',
      contentType: 'text',
      textContent: text,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    try {
      const res = await fetch(`/api/chat/conversations/${convId}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: text }),
      });

      if (!res.ok) throw new Error('发送失败');

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let fullText = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          const trimmed = line.trim();
          if (!trimmed.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(trimmed.slice(6));
            if (data.type === 'text') {
              fullText += data.content;
              setStreamText(fullText);
            } else if (data.type === 'done') {
              // 将流式文本转为正式消息（文字先显示）
              const newMsg = {
                id: data.messageId,
                role: 'assistant',
                contentType: 'text',
                textContent: fullText,
                audioUrl: null,
                imageUrl: null,
                imageLoading: !!data.imageTaskId,
                createdAt: new Date().toISOString(),
              };
              setMessages((prev) => [...prev, newMsg]);
              setStreamText('');

              // 如果有图片任务，开始轮询
              if (data.imageTaskId) {
                pollImageStatus(data.imageTaskId, data.messageId);
              }
            } else if (data.type === 'audio') {
              // TTS 异步完成，语音按钮出现
              setMessages((prev) => prev.map((m) =>
                m.id === data.messageId ? { ...m, audioUrl: data.audioUrl, contentType: 'text+audio' } : m
              ));
            }
          } catch { /* skip */ }
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setStreaming(false);
      inputRef.current?.focus();
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSendLetter = async () => {
    if (sendingLetter) return;
    setSendingLetter(true);
    try {
      await emailApi.sendLoveLetter();
      alert('情书已发送到你的邮箱！');
    } catch (err) {
      alert(err.message || '发送失败');
    } finally {
      setSendingLetter(false);
    }
  };

  const pollImageStatus = async (taskId, messageId) => {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setTimeout(r, 3000));
      try {
        const data = await imageApi.status(taskId);
        if (data.status === 'done') {
          setMessages((prev) => prev.map((m) =>
            m.id === messageId ? { ...m, imageUrl: data.imageUrl, imageLoading: false } : m
          ));
          return;
        }
        if (data.status === 'failed') {
          setMessages((prev) => prev.map((m) =>
            m.id === messageId ? { ...m, imageLoading: false } : m
          ));
          return;
        }
      } catch { /* continue polling */ }
    }
    setMessages((prev) => prev.map((m) =>
      m.id === messageId ? { ...m, imageLoading: false } : m
    ));
  };

  if (loading) {
    return (
      <div className="max-w-[480px] mx-auto h-screen flex items-center justify-center bg-warm-bg">
        <p className="text-warm-text-hint text-sm">加载中...</p>
      </div>
    );
  }

  const charAccent = char?.cardAccent || '#D4726A';

  return (
    <div className="max-w-[480px] mx-auto h-screen flex flex-col bg-warm-bg relative">
      {/* 导航栏 */}
      <div className="h-14 bg-white/85 backdrop-blur-[12px] border-b border-warm-divider flex items-center px-4 shrink-0">
        <button onClick={() => navigate('/select')} className="text-warm-text-secondary hover:text-warm-text transition-colors">
          ←
        </button>
        <div className="flex-1 text-center">
          <div className="flex items-center justify-center gap-2">
            <div className="w-8 h-8 rounded-full border-[1.5px] flex items-center justify-center text-sm"
              style={{ borderColor: charAccent, backgroundColor: `${charAccent}22` }}>
              {char?.name?.[0]}
            </div>
            <div>
              <span className="font-medium text-base text-warm-text">{char?.name}</span>
              <div className="flex items-center justify-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-success" />
                <span className="text-[11px] text-success">在线</span>
              </div>
            </div>
          </div>
        </div>
        <button onClick={handleSendLetter} disabled={sendingLetter} className="text-warm-text-secondary hover:text-primary transition-colors text-sm" title="发送情书">
          {sendingLetter ? '...' : '✉'}
        </button>
      </div>

      {/* 消息区域 */}
      <div className="flex-1 chat-bg overflow-y-auto px-4 py-3">
        {messages.map((msg) => (
          <MessageBubble key={msg.id} message={msg} charName={char?.name} charAccent={charAccent} />
        ))}

        {/* 流式文本 */}
        {streamText && (
          <div className="flex items-start gap-2 mb-3">
            <div className="w-10 h-10 rounded-full border-[1.5px] flex items-center justify-center text-sm shrink-0"
              style={{ borderColor: charAccent, backgroundColor: `${charAccent}22` }}>
              {char?.name?.[0]}
            </div>
            <div className="max-w-[70%] bg-bubble-character border border-bubble-character-border rounded-[18px] rounded-tl-[4px] px-3.5 py-2.5">
              <p className="text-sm leading-relaxed text-warm-text">{streamText}</p>
            </div>
          </div>
        )}

        {/* 正在输入 */}
        {streaming && !streamText && (
          <div className="flex items-start gap-2 mb-3">
            <div className="w-10 h-10 rounded-full border-[1.5px] flex items-center justify-center text-sm shrink-0"
              style={{ borderColor: charAccent, backgroundColor: `${charAccent}22` }}>
              {char?.name?.[0]}
            </div>
            <div className="bg-bubble-character border border-bubble-character-border rounded-[18px] rounded-tl-[4px] px-4 py-3 flex gap-1">
              <span className="typing-dot w-1.5 h-1.5 rounded-full bg-warm-text-hint" />
              <span className="typing-dot w-1.5 h-1.5 rounded-full bg-warm-text-hint" />
              <span className="typing-dot w-1.5 h-1.5 rounded-full bg-warm-text-hint" />
            </div>
          </div>
        )}

        <div ref={messagesEnd} />
      </div>

      {/* 输入栏 */}
      <div className="bg-white/90 backdrop-blur-[12px] border-t border-warm-divider px-4 py-2 flex items-end gap-3 shrink-0">
        <textarea
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="说点什么..."
          rows={1}
          className="flex-1 resize-none bg-warm-bg border border-warm-border rounded-full px-4 py-2 text-sm leading-relaxed focus:border-primary focus:outline-none transition-colors max-h-[120px]"
          style={{ minHeight: '36px' }}
          disabled={streaming}
        />
        <button
          onClick={handleSend}
          disabled={!input.trim() || streaming}
          className="w-9 h-9 rounded-full bg-primary text-white flex items-center justify-center shrink-0 transition-all hover:bg-primary-light active:scale-95 disabled:bg-warm-border disabled:text-warm-text-hint"
        >
          →
        </button>
      </div>
    </div>
  );
}

function MessageBubble({ message, charName, charAccent }) {
  const isUser = message.role === 'user';

  if (isUser) {
    return (
      <div className="flex justify-end mb-3">
        <div className="max-w-[70%] bg-bubble-user rounded-[18px] rounded-tr-[4px] px-3.5 py-2.5">
          <p className="text-sm leading-relaxed text-white">{message.textContent}</p>
        </div>
        <div className="w-10 h-10 rounded-full bg-warm-border flex items-center justify-center text-warm-text-hint text-sm ml-2 shrink-0">
          我
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-2 mb-3">
      <div className="w-10 h-10 rounded-full border-[1.5px] flex items-center justify-center text-sm shrink-0"
        style={{ borderColor: charAccent, backgroundColor: `${charAccent}22` }}>
        {charName?.[0]}
      </div>
      <div className="max-w-[70%]">
        <div className="bg-bubble-character border border-bubble-character-border rounded-[18px] rounded-tl-[4px] px-3.5 py-2.5">
          <p className="text-sm leading-relaxed text-warm-text">{message.textContent}</p>
          {message.audioUrl && <AudioPlayer src={message.audioUrl} />}
        </div>
        {message.imageLoading && (
          <div className="mt-2 flex items-center gap-2 text-warm-text-hint text-xs">
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            正在拍照~
          </div>
        )}
        {message.imageUrl && (
          <img src={message.imageUrl} alt="" className="mt-2 rounded-[10px] max-w-[200px] shadow-sm cursor-pointer" />
        )}
      </div>
    </div>
  );
}

function AudioPlayer({ src }) {
  const [playing, setPlaying] = useState(false);
  const ref = useRef(null);

  const toggle = () => {
    if (playing) {
      ref.current?.pause();
    } else {
      ref.current?.play();
    }
    setPlaying(!playing);
  };

  return (
    <div className="mt-2 flex items-center gap-2">
      <button
        onClick={toggle}
        className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 transition-colors"
        style={{ backgroundColor: playing ? '#D4726A' : '#D4726A22', color: playing ? '#fff' : '#D4726A' }}
      >
        {playing ? '⏸' : '▶'}
      </button>
      <div className="flex-1 h-1 rounded bg-warm-border relative overflow-hidden">
        {playing && <div className="absolute inset-y-0 left-0 bg-primary animate-[audioProgress_5s_linear]" />}
      </div>
      <audio ref={ref} src={src} preload="none" onEnded={() => setPlaying(false)} />
    </div>
  );
}
