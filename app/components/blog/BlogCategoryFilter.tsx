type Category = { id: number; name: string; slug: string };
type Labels = { category: string; all: string; apply: string };

export default function BlogCategoryFilter({ action, categories, selected, labels }: { action: string; categories: Category[]; selected?: string; labels: Labels }) {
  return <form action={action} method="get" data-blog-category-filter className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end">
    <div className="w-full sm:max-w-sm">
      <label htmlFor="blog-category" className="mb-2 block text-sm font-semibold text-slate-700">{labels.category}</label>
      <select id="blog-category" name="category" defaultValue={selected || ''} className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:outline-2 focus:outline-offset-2 focus:outline-current">
        <option value="">{labels.all}</option>
        {categories.map(category => <option key={category.id} value={category.slug}>{category.name}</option>)}
      </select>
    </div>
    <button type="submit" className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-700">{labels.apply}</button>
  </form>;
}

export function categoryFilterLabels(locale: string) {
  const labels: Record<string, [string, string, string]> = {
    en: ['Category', 'All categories', 'Apply'],
    ru: ['Категория', 'Все категории', 'Применить'],
    nl: ['Categorie', 'Alle categorieën', 'Toepassen'],
    fr: ['Catégorie', 'Toutes les catégories', 'Appliquer'],
    es: ['Categoría', 'Todas las categorías', 'Aplicar'],
    'pt-BR': ['Categoria', 'Todas as categorias', 'Aplicar'],
    'zh-Hans': ['分类', '所有分类', '应用'],
    ko: ['카테고리', '모든 카테고리', '적용'],
    ja: ['カテゴリー', 'すべてのカテゴリー', '適用'],
  };
  const [category, all, apply] = labels[locale] || labels.en;
  return { category, all, apply };
}
