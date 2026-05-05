import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { characters as charactersApi, chat as chatApi } from '../lib/api';

export default function CharacterSelectPage() {
  const [chars, setChars] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    charactersApi.list()
      .then(setChars)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const handleStart = async () => {
    if (!selected || starting) return;
    setStarting(true);
    try {
      const conv = await chatApi.createConversation({ characterId: selected });
      navigate(`/chat?conv=${conv.id}`);
    } catch (err) {
      console.error(err);
      setStarting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#FAF6F3] via-[#F5EDE8] to-[#FFF0ED]">
      {/* 顶部 */}
      <div className="pt-10 pb-6 text-center">
        <h1 className="font-heading text-2xl text-warm-text">选择你的她</h1>
        <p className="text-sm text-warm-text-secondary mt-1">每一段故事，都从这里开始</p>
        {user && (
          <button onClick={logout} className="mt-3 text-xs text-warm-text-hint hover:text-primary transition-colors">
            退出登录
          </button>
        )}
      </div>

      {/* 角色卡片 */}
      <div className="max-w-[960px] mx-auto px-6 flex flex-col sm:flex-row gap-6 pb-6">
        {loading ? (
          <div className="w-full flex gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex-1 h-[400px] rounded-[14px] skeleton" />
            ))}
          </div>
        ) : (
          chars.map((char) => (
            <CharacterCard
              key={char.id}
              character={char}
              isSelected={selected === char.id}
              onSelect={() => setSelected(char.id)}
            />
          ))
        )}
      </div>

      {/* 确认按钮 */}
      <div className="text-center pb-10">
        <button
          onClick={handleStart}
          disabled={!selected || starting}
          className="w-64 h-11 rounded-[10px] bg-gradient-to-r from-primary to-primary-light text-white text-base font-semibold transition-all hover:scale-[1.01] hover:shadow-md active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:scale-100"
        >
          {starting ? '正在进入...' : '开始聊天'}
        </button>
      </div>
    </div>
  );
}

function CharacterCard({ character, isSelected, onSelect }) {
  const { name, type, personality, catchphrases, cardAccent, cardLabel, baseImageUrl } = character;
  const previewPhrase = catchphrases?.[0] || '';

  return (
    <div
      onClick={onSelect}
      className={`flex-1 min-w-0 rounded-[14px] bg-white shadow-card overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 hover:shadow-lg ${
        isSelected ? 'ring-2 scale-[1.02]' : ''
      }`}
      style={isSelected ? { ringColor: cardAccent, boxShadow: `0 0 20px ${cardAccent}33` } : {}}
    >
      {/* 头像区域 */}
      <div
        className="h-[200px] sm:h-[240px] relative bg-cover bg-center"
        style={baseImageUrl
          ? { backgroundImage: `url(${baseImageUrl})` }
          : { background: `linear-gradient(135deg, ${cardAccent}44, ${cardAccent}22)` }
        }
      >
        <div className="absolute inset-0 bg-gradient-to-t from-black/30 to-transparent" />
        {!baseImageUrl && (
          <div className="absolute inset-0 flex items-center justify-center">
            <span className="text-6xl opacity-30" style={{ color: cardAccent }}>{name[0]}</span>
          </div>
        )}
        <div className="absolute bottom-4 left-5 text-white">
          <div className="flex items-center gap-2">
            <h3 className="font-heading text-xl font-semibold">{name}</h3>
            {isSelected && <span className="text-sm">✓</span>}
          </div>
        </div>
      </div>

      {/* 信息区域 */}
      <div className="p-5">
        <span
          className="inline-block px-3 py-1 rounded-full text-xs font-medium"
          style={{
            backgroundColor: `${cardAccent}22`,
            color: cardAccent,
          }}
        >
          {cardLabel}
        </span>
        <p className="text-[13px] text-warm-text-secondary mt-3 line-clamp-2">{personality}</p>
        <p className="text-[13px] text-warm-text-hint mt-2 italic">"{previewPhrase}"</p>
      </div>
    </div>
  );
}
