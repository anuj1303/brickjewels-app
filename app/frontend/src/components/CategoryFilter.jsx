const CATEGORY_ICONS = {
  Necklace: '📿',
  Ring: '💍',
  Necklaces: '📿',
  Rings: '💍',
}

export default function CategoryFilter({ categories, activeCategory, onCategorySelect }) {
  if (!categories.length) return null

  return (
    <div className="flex items-center gap-2 overflow-x-auto scrollbar-thin pb-2 mt-2">
      <button
        onClick={() => onCategorySelect(null)}
        className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-body transition-all border ${
          !activeCategory
            ? 'gold-gradient text-jewel-bg font-semibold border-transparent shadow-gold'
            : 'border-jewel-border text-jewel-muted hover:border-gold-600/40 hover:text-gold-400 bg-jewel-card'
        }`}
      >
        All
      </button>
      {categories.map((cat) => (
        <button
          key={cat.category}
          onClick={() => onCategorySelect(cat.category)}
          className={`flex-shrink-0 flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-body transition-all border whitespace-nowrap ${
            activeCategory === cat.category
              ? 'gold-gradient text-jewel-bg font-semibold border-transparent shadow-gold'
              : 'border-jewel-border text-jewel-muted hover:border-gold-600/40 hover:text-gold-400 bg-jewel-card'
          }`}
        >
          <span className="text-base leading-none">{CATEGORY_ICONS[cat.category] || '💎'}</span>
          {cat.category}
          <span className="text-[10px] opacity-60">({cat.count})</span>
        </button>
      ))}
    </div>
  )
}
