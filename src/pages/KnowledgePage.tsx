import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import {
  ARTICLE_CATEGORIES,
  type ArticleCategory,
  type ArticleRecord,
  type RouteId,
} from '../shared/types.ts';

interface KnowledgePageProps {
  articles: ArticleRecord[];
  initialSlug?: string | null;
  onNavigate: (route: RouteId, slug?: string) => void;
  onOpenConcierge: () => void;
}

function renderArticleBody(md: string) {
  const blocks = md.split(/\n\n+/);
  return blocks.map((block, idx) => {
    const trimmed = block.trim();
    if (!trimmed) return null;
    if (trimmed.startsWith('## ')) {
      return (
        <h2 key={idx} className="mt-8 font-display text-2xl font-normal text-[#162033]">
          {trimmed.replace(/^##\s+/, '')}
        </h2>
      );
    }
    if (trimmed.startsWith('- ')) {
      const items = trimmed.split('\n').map((l) => l.replace(/^-\s+/, ''));
      return (
        <ul key={idx} className="ml-5 list-disc space-y-2 text-base leading-relaxed text-[#3B485C]">
          {items.map((item, i) => (
            <li key={i}>{formatInlineBold(item)}</li>
          ))}
        </ul>
      );
    }
    if (/^\d+\.\s/.test(trimmed)) {
      const items = trimmed.split('\n').map((l) => l.replace(/^\d+\.\s+/, ''));
      return (
        <ol key={idx} className="ml-5 list-decimal space-y-2 text-base leading-relaxed text-[#3B485C]">
          {items.map((item, i) => (
            <li key={i}>{formatInlineBold(item)}</li>
          ))}
        </ol>
      );
    }
    if (trimmed.startsWith('*') && trimmed.endsWith('*')) {
      return (
        <p
          key={idx}
          className="rounded-lg border border-[#C9A96E]/35 bg-[#F1EFEA] px-5 py-4 text-xs italic leading-relaxed text-[#465469]"
        >
          {trimmed.slice(1, -1)}
        </p>
      );
    }
    return (
      <p key={idx} className="text-base leading-[1.72] text-[#3B485C]">
        {formatInlineBold(trimmed)}
      </p>
    );
  });
}

function formatInlineBold(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return parts.map((part, i) =>
    part.startsWith('**') && part.endsWith('**') ? (
      <strong key={i} className="font-semibold text-[#162033]">
        {part.slice(2, -2)}
      </strong>
    ) : (
      <span key={i}>{part}</span>
    ),
  );
}

export function KnowledgePage({
  articles,
  initialSlug,
  onNavigate,
  onOpenConcierge,
}: KnowledgePageProps) {
  const [selectedSlug, setSelectedSlug] = useState<string | null>(initialSlug || null);
  const [category, setCategory] = useState<'All' | ArticleCategory>('All');
  const [search, setSearch] = useState('');

  const activeArticle = useMemo(
    () => articles.find((a) => a.slug === selectedSlug) || null,
    [articles, selectedSlug],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return articles.filter((a) => {
      const catOk = category === 'All' || a.category === category;
      const qOk =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.excerpt.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q);
      return catOk && qOk;
    });
  }, [articles, category, search]);

  if (activeArticle) {
    return (
      <article className="bg-[#FAF8F4] py-14 sm:py-20">
        <div className="mx-auto max-w-3xl px-5 sm:px-8">
          <button
            type="button"
            onClick={() => {
              setSelectedSlug(null);
              onNavigate('knowledge');
            }}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#526075] hover:text-[#162033]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Knowledge Centre</span>
          </button>

          <div className="mt-8 space-y-4">
            <div className="text-xs text-[#526075]">
              <span className="font-medium text-[#A8884E]">{activeArticle.category}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>Published {activeArticle.publishedAt}</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>{activeArticle.readMinutes} min read</span>
              <span className="mx-2" aria-hidden="true">
                ·
              </span>
              <span>General Education</span>
            </div>

            <h1 className="font-display text-3xl font-normal leading-tight text-[#162033] sm:text-4xl">
              {activeArticle.title}
            </h1>
            <p className="text-lg leading-relaxed text-[#526075]">{activeArticle.excerpt}</p>
            {activeArticle.uinReference && (
              <p className="text-xs font-mono text-[#526075]">
                Referenced UIN: {activeArticle.uinReference}
              </p>
            )}
          </div>

          <div className="gold-hairline my-8 h-px w-full" />

          <div className="space-y-5">{renderArticleBody(activeArticle.contentMd)}</div>

          <div className="mt-12 rounded-xl border border-[#C9A96E]/35 bg-[#081020] p-7 text-[#FAF8F4]">
            <h3 className="font-display text-2xl">Want clarity on your own family policy?</h3>
            <p className="mt-2 text-sm text-slate-300">
              Ask our educational assistant a follow-up question or arrange a private 20-minute
              consultation with Sushil.
            </p>
            <div className="mt-5 flex flex-wrap gap-4">
              <button
                type="button"
                onClick={() => onNavigate('book')}
                className="rounded-md bg-[#C9A96E] px-5 py-2.5 text-sm font-semibold text-[#081020] hover:bg-[#DFC48C]"
              >
                Book Consultation
              </button>
              <button
                type="button"
                onClick={onOpenConcierge}
                className="rounded-md border border-white/25 px-5 py-2.5 text-sm font-medium text-[#FAF8F4] hover:border-[#C9A96E]"
              >
                Ask Assistant
              </button>
            </div>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div>
      <section className="bg-[#081020] py-16 text-[#FAF8F4]">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          <p className="text-xs font-medium tracking-widest text-[#DFC48C]">Knowledge Centre</p>
          <h1 className="mt-3 max-w-2xl font-display text-4xl font-normal sm:text-5xl">
            Plain-English guides without jargon or sales hype.
          </h1>
          <p className="mt-4 max-w-xl text-base text-slate-300">
            Educational reading to help Indian families understand life insurance, mediclaim terms,
            claims, and nomination hygiene.
          </p>
        </div>
      </section>

      <section className="bg-[#FAF8F4] py-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-8">
          {/* Interactive Filter & Search Controls */}
          <div className="flex flex-col gap-4 border-b border-[#162033]/12 pb-6 md:flex-row md:items-center md:justify-between">
            <div className="flex flex-wrap gap-1.5 rounded-lg bg-[#F1EFEA] p-1">
              {(['All', ...ARTICLE_CATEGORIES] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    category === cat
                      ? 'bg-white text-[#162033] shadow-sm'
                      : 'text-[#526075] hover:text-[#162033]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#526075]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search guides…"
                className="w-full rounded-md border border-[#162033]/15 bg-white py-2 pl-9 pr-3 text-sm text-[#162033] placeholder:text-[#526075] focus:border-[#C9A96E] focus:outline-none"
              />
            </div>
          </div>

          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-[#526075]">
              No guides matched your search. Try clearing the filter.
            </div>
          ) : (
            <div className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-3">
              {filtered.map((art) => (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setSelectedSlug(art.slug)}
                  className="group flex flex-col justify-between rounded-xl border border-[#162033]/10 bg-white p-7 text-left transition-colors hover:border-[#C9A96E]/60"
                >
                  <div>
                    <div className="text-xs text-[#526075]">
                      <span className="font-medium text-[#A8884E]">{art.category}</span>
                      <span className="mx-2" aria-hidden="true">
                        ·
                      </span>
                      <span>{art.readMinutes} min read</span>
                    </div>
                    <h2 className="mt-3 font-display text-xl font-normal leading-snug text-[#162033] group-hover:text-[#A8884E]">
                      {art.title}
                    </h2>
                    <p className="mt-2.5 text-sm leading-relaxed text-[#526075]">{art.excerpt}</p>
                  </div>
                  <span className="mt-6 inline-flex items-center gap-1 text-xs font-semibold text-[#0E1A30] group-hover:text-[#A8884E]">
                    <span>Read guide</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
