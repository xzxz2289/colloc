import type { ActiveTab } from '../types/study';

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  onStartQuiz: () => void;
}

const NAV_ITEMS: { id: ActiveTab; label: string }[] = [
  { id: 'trainer', label: 'Тренажёр' },
  { id: 'topics', label: 'Темы' },
  { id: 'reference', label: 'Справочник' },
  { id: 'variants', label: 'Варианты' },
  { id: 'progress', label: 'Прогресс' },
];

export function TopBar({ activeTab, onSelectTab, onStartQuiz }: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-[#F6F7F9]/95 backdrop-blur-sm border-b border-[#E2E6EC]">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('trainer')}
          className="font-display text-xl font-bold tracking-tight text-[#141923] hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Аксиома
        </button>

        {/* Zone 2: 4 clean single-line text nav links (desktop) */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Основная навигация">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-[#141923]'
                    : 'text-[#5A6475] hover:text-[#141923]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute left-0 right-0 -bottom-[17px] h-[2px] bg-[#1D4ED8]"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onStartQuiz}
          className="px-4 py-2 text-sm font-medium text-white bg-[#1D4ED8] hover:bg-[#1E40AF] active:scale-[0.98] rounded-lg transition-all whitespace-nowrap shrink-0 cursor-pointer"
        >
          Начать опрос
        </button>
      </div>

      {/* Compact mobile navigation row */}
      <nav
        className="flex md:hidden items-center justify-between px-4 border-t border-[#E2E6EC] overflow-x-auto"
        aria-label="Мобильная навигация"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative py-2.5 px-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                isActive ? 'text-[#1D4ED8]' : 'text-[#5A6475]'
              }`}
            >
              {item.label}
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute left-2 right-2 bottom-0 h-[2px] bg-[#1D4ED8]"
                />
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
