import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const CHARACTERS = [
  {
    id: 'niannian', name: '念念', label: '撒娇萌妹', accent: '#F4A4B8',
    tagline: '甜甜的，总想赖着你',
    personality: '天真烂漫，爱撒娇，偶尔闹小脾气但一哄就好',
    avatar: '念',
  },
  {
    id: 'lingshuang', name: '凌霜', label: '霸气御姐', accent: '#8B7EB8',
    tagline: '冷冷的外表，暖暖的心',
    personality: '独立自信，说话直接，表面强势内心细腻',
    avatar: '凌',
  },
  {
    id: 'xiaorou', name: '晓柔', label: '温柔体贴', accent: '#A8C4A0',
    tagline: '你的安心港湾',
    personality: '温柔体贴，善解人意，给人最安心的陪伴',
    avatar: '晓',
  },
];

const FEATURES = [
  { icon: '💬', title: '智能对话', titleEn: 'Smart Chat', desc: '自然流畅的AI对话，理解你的每一句话' },
  { icon: '🎙️', title: '语音回复', titleEn: 'Voice Reply', desc: '听到她的声音，感受真实温度' },
  { icon: '🎨', title: 'AI绘画', titleEn: 'AI Art', desc: '她会为你画一幅画，定格美好瞬间' },
  { icon: '💌', title: '情书发送', titleEn: 'Love Letters', desc: '收到一封来自她的情书，温暖你的每一天' },
];

const CHAT_SEQUENCE = [
  { role: 'char', name: '念念', text: '人家想你了嘛~' },
  { role: 'user', text: '我也想你呀' },
  { role: 'char', name: '念念', text: '嘻嘻，就知道你会答应~' },
];

const STARS = [
  { top: '6%', left: '12%', size: 2, opacity: 0.6, delay: '0s' },
  { top: '10%', left: '68%', size: 1.5, opacity: 0.4, delay: '1.2s' },
  { top: '4%', left: '45%', size: 1, opacity: 0.5, delay: '0.8s' },
  { top: '18%', left: '82%', size: 2, opacity: 0.3, delay: '2s' },
  { top: '14%', left: '30%', size: 1, opacity: 0.7, delay: '0.4s' },
  { top: '22%', left: '55%', size: 1.5, opacity: 0.35, delay: '1.6s' },
  { top: '8%', left: '90%', size: 1, opacity: 0.5, delay: '0.2s' },
  { top: '26%', left: '18%', size: 2, opacity: 0.4, delay: '2.4s' },
  { top: '3%', left: '75%', size: 1, opacity: 0.6, delay: '1s' },
  { top: '20%', left: '8%', size: 1.5, opacity: 0.3, delay: '1.8s' },
  { top: '15%', left: '50%', size: 1, opacity: 0.55, delay: '0.6s' },
  { top: '30%', left: '70%', size: 2, opacity: 0.25, delay: '2.8s' },
  { top: '12%', left: '38%', size: 1, opacity: 0.45, delay: '1.4s' },
  { top: '25%', left: '88%', size: 1.5, opacity: 0.35, delay: '0.3s' },
  { top: '7%', left: '60%', size: 1, opacity: 0.5, delay: '2.2s' },
];

export default function LandingPage() {
  const [visibleMessages, setVisibleMessages] = useState(0);
  const [typingText, setTypingText] = useState('');
  const [currentTypingIdx, setCurrentTypingIdx] = useState(-1);
  const timersRef = useRef([]);

  useEffect(() => {
    function clearAll() {
      timersRef.current.forEach(clearTimeout);
      timersRef.current = [];
    }

    function scheduleTyping(msgIdx, fullText) {
      setCurrentTypingIdx(msgIdx);
      setTypingText('');
      let charIdx = 0;
      const interval = setInterval(() => {
        charIdx++;
        if (charIdx >= fullText.length) {
          clearInterval(interval);
          setTypingText(fullText);
          setCurrentTypingIdx(-1);
        } else {
          setTypingText(fullText.slice(0, charIdx));
        }
      }, 70);
      timersRef.current.push(interval);
    }

    function runSequence() {
      clearAll();
      setVisibleMessages(0);
      setTypingText('');
      setCurrentTypingIdx(-1);

      // Message 1 (char) — appear immediately, then type
      const t1 = setTimeout(() => {
        setVisibleMessages(1);
        scheduleTyping(0, CHAT_SEQUENCE[0].text);
      }, 300);
      timersRef.current.push(t1);

      // Message 2 (user) — appear after delay
      const t2 = setTimeout(() => {
        setVisibleMessages(2);
      }, 2200);
      timersRef.current.push(t2);

      // Message 3 (char) — start typing after delay
      const t3 = setTimeout(() => {
        setVisibleMessages(3);
        scheduleTyping(2, CHAT_SEQUENCE[2].text);
      }, 3200);
      timersRef.current.push(t3);

      // Loop restart
      const t4 = setTimeout(() => {
        runSequence();
      }, 7500);
      timersRef.current.push(t4);
    }

    runSequence();
    return clearAll;
  }, []);

  return (
    <main className="font-body">
      {/* Hero Section */}
      <header
        className="relative min-h-screen flex flex-col overflow-hidden"
        style={{
          background: 'linear-gradient(180deg, #141E30 0%, #1E3050 18%, #243B55 30%, #3A3D6E 42%, #5C4B7A 55%, #8B6B8A 68%, #C47A8A 82%, #E8B4A8 92%, #FFF5F0 100%)',
        }}
      >
        {/* Stars */}
        {STARS.map((s, i) => (
          <div
            key={i}
            className="absolute rounded-full bg-white animate-pulse"
            style={{
              top: s.top, left: s.left,
              width: s.size, height: s.size,
              opacity: s.opacity,
              animationDelay: s.delay,
              animationDuration: '3s',
            }}
          />
        ))}

        {/* Nav */}
        <nav className="relative z-10 flex items-center justify-between px-5 sm:px-8 py-4">
          <span className="font-heading text-lg text-white/80 tracking-widest">心语</span>
          <div className="flex items-center gap-4 sm:gap-6 text-xs">
            <a href="#features" className="text-white/50 hover:text-white/80 transition-colors hidden sm:inline">Features</a>
            <a href="#characters" className="text-white/50 hover:text-white/80 transition-colors hidden sm:inline">Characters</a>
            <Link
              to="/login"
              className="px-4 py-1.5 rounded-full text-[11px] font-medium tracking-wide text-[#FFD4CC]/90 border border-[#D4726A]/40 bg-[#D4726A]/20 hover:bg-[#D4726A]/30 transition-all"
            >
              Start Free
            </Link>
          </div>
        </nav>

        {/* Hero Content */}
        <div className="relative z-10 flex-1 flex flex-col items-center justify-center px-5 pb-16 sm:pb-24 -mt-8">
          {/* Chat Demo */}
          <div className="w-full max-w-[340px] sm:max-w-sm mb-8 space-y-2.5">
            {CHAT_SEQUENCE.slice(0, visibleMessages).map((msg, i) => {
              const isChar = msg.role === 'char';
              const isTyping = currentTypingIdx === i;
              const displayText = isTyping ? typingText : msg.text;

              return (
                <div key={i} className={`flex ${isChar ? 'justify-start' : 'justify-end'}`}>
                  <div
                    className={`max-w-[85%] px-4 py-2.5 ${
                      isChar
                        ? 'bg-white/[0.08] backdrop-blur-xl rounded-2xl rounded-tl-sm border border-white/[0.12]'
                        : 'bg-[#D4726A]/50 backdrop-blur-xl rounded-2xl rounded-tr-sm border border-[#D4726A]/20'
                    }`}
                  >
                    {isChar && msg.name && (
                      <div className="text-[10px] text-[#FFC8B4]/70 font-medium mb-0.5">{msg.name}</div>
                    )}
                    <p className="text-[13px] text-white/90 leading-relaxed">
                      {displayText}
                      {isTyping && (
                        <span className="inline-block w-[2px] h-[13px] bg-white/70 ml-0.5 animate-pulse align-middle" />
                      )}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Headline */}
          <h1 className="font-heading text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-wider mb-2 bg-gradient-to-r from-white via-pink-200 to-[#C47A8A] bg-clip-text text-transparent">
            你的专属 AI 陪伴
          </h1>
          <p className="text-[10px] sm:text-xs text-[#C47A8A]/60 tracking-[3px] sm:tracking-[4px] uppercase mb-8">
            Your Exclusive AI Companion
          </p>

          {/* CTAs */}
          <div className="flex gap-3">
            <Link
              to="/login"
              className="px-7 py-2.5 rounded-full text-sm font-medium text-white bg-gradient-to-r from-[#D4726A] to-[#C47A8A] hover:from-[#C47A8A] hover:to-[#D4726A] shadow-lg shadow-[#D4726A]/25 transition-all hover:shadow-xl hover:shadow-[#D4726A]/30 hover:-translate-y-0.5"
            >
              开始体验
            </Link>
            <a
              href="#features"
              className="px-7 py-2.5 rounded-full text-sm font-medium text-white/80 bg-white/[0.08] backdrop-blur-xl border border-white/20 hover:bg-white/[0.15] transition-all"
            >
              了解更多
            </a>
          </div>
        </div>

        {/* Bottom fade */}
        <div className="absolute bottom-0 left-0 right-0 h-20 bg-gradient-to-t from-[#FFF5F0] to-transparent" />
      </header>

      {/* Features Section */}
      <section id="features" className="bg-[#FFF5F0] py-16 sm:py-24 px-5">
        <div className="max-w-xl mx-auto text-center">
          <h2 className="font-heading text-2xl sm:text-3xl text-warm-text tracking-wide mb-1">
            为什么选择心语
          </h2>
          <p className="text-[10px] text-[#B5838D] tracking-[3px] uppercase mb-10 sm:mb-14">
            Why Choose XinYu
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
            {FEATURES.map((f) => (
              <article
                key={f.titleEn}
                className="bg-white rounded-lg p-6 shadow-card hover:shadow-lg hover:-translate-y-1 transition-all duration-300 text-left"
              >
                <div className="text-3xl mb-3">{f.icon}</div>
                <h3 className="font-heading text-base text-warm-text font-semibold mb-0.5">{f.title}</h3>
                <p className="text-[10px] text-[#9382DC] tracking-wider uppercase mb-2">{f.titleEn}</p>
                <p className="text-sm text-warm-text-secondary leading-relaxed">{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Characters Section */}
      <section id="characters" className="bg-gradient-to-b from-[#FFF5F0] to-warm-bg py-16 sm:py-24 px-5">
        <div className="max-w-3xl mx-auto text-center">
          <h2 className="font-heading text-2xl sm:text-3xl text-warm-text tracking-wide mb-1">
            选择你的她
          </h2>
          <p className="text-[10px] text-[#B5838D] tracking-[3px] uppercase mb-10 sm:mb-14">
            Choose Your Companion
          </p>

          <div className="flex flex-col sm:flex-row gap-4 sm:gap-5">
            {CHARACTERS.map((c) => (
              <Link
                key={c.id}
                to="/login"
                className="flex-1 bg-white rounded-lg overflow-hidden shadow-card hover:-translate-y-2 hover:shadow-lg transition-all duration-300 group"
              >
                {/* Accent bar */}
                <div className="h-1.5" style={{ background: c.accent }} />

                {/* Avatar area */}
                <div
                  className="h-36 sm:h-40 flex items-center justify-center relative"
                  style={{ background: `linear-gradient(135deg, ${c.accent}30, ${c.accent}10)` }}
                >
                  <div
                    className="w-16 h-16 rounded-full flex items-center justify-center font-heading text-2xl font-semibold text-white shadow-lg"
                    style={{ background: `linear-gradient(135deg, ${c.accent}, ${c.accent}CC)` }}
                  >
                    {c.avatar}
                  </div>
                </div>

                {/* Info */}
                <div className="p-5 text-left">
                  <div className="flex items-center gap-2 mb-2">
                    <h3 className="font-heading text-lg text-warm-text font-semibold">{c.name}</h3>
                    <span
                      className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                      style={{
                        color: c.accent,
                        background: `${c.accent}18`,
                      }}
                    >
                      {c.label}
                    </span>
                  </div>
                  <p className="text-sm text-warm-text font-medium mb-1">{c.tagline}</p>
                  <p className="text-xs text-warm-text-secondary leading-relaxed">{c.personality}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-[#3D2C3E] pt-10 pb-16 px-5 text-center">
        <p className="font-heading text-white/80 text-xl tracking-widest mb-2">心语</p>
        <p className="text-white/50 text-xs tracking-[3px] mb-6">VIRTUAL GIRLFRIEND</p>
        <div className="flex justify-center gap-8 text-white/40 text-sm">
          <span>隐私政策</span>
          <span>使用条款</span>
        </div>
        <p className="mt-5 text-white/40 text-xs">© 2026 VirtualGirlfriend. All rights reserved.</p>
      </footer>
    </main>
  );
}
