import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FiSearch, FiX } from 'react-icons/fi';
import { productsApi } from '../services/api';

const norm = (s = '') => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const slug = (name = '') => name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

// Los productos se piden una sola vez y se reutilizan entre aperturas.
let productsCache = null;

// El panel se posiciona respecto al <header> fijo: no pongas `relative` en los contenedores de este componente.
export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [products, setProducts] = useState(productsCache || []);
  const inputRef = useRef(null);
  const wrapRef = useRef(null);
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    if (!productsCache) {
      productsApi.getProducts()
        .then((data) => { productsCache = data; setProducts(data); })
        .catch(() => {}); // sin datos solo se ofrece "Ver todos los resultados"
    }
    const onKey = (e) => { if (e.key === 'Escape') setOpen(false); };
    const onDown = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  const term = query.trim();
  const suggestions = useMemo(() => {
    if (!term) return [];
    const t = norm(term);
    const brands = [...new Set(products.map((p) => p.marca_nombre).filter(Boolean))]
      .filter((b) => norm(b).includes(t))
      .slice(0, 2)
      .map((b) => ({ tipo: 'Marca', titulo: b, to: `/productos?marca=${encodeURIComponent(b)}` }));
    const items = products
      .filter((p) => norm(`${p.nombre} ${p.marca_nombre} ${p.categoria_nombre}`).includes(t))
      .slice(0, 5)
      .map((p) => ({ tipo: 'Producto', titulo: p.nombre, to: `/productos/${slug(p.nombre)}` }));
    return [...brands, ...items];
  }, [term, products]);

  const goAll = (e) => {
    e.preventDefault();
    if (!term) return;
    navigate(`/productos?q=${encodeURIComponent(term)}`);
    setOpen(false);
  };

  return (
    <div ref={wrapRef}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Cerrar búsqueda' : 'Buscar en el sitio'}
        aria-expanded={open}
        className="p-2 text-white/90 hover:text-white hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white/20 transition-all duration-200 rounded-lg"
      >
        {open ? <FiX className="h-6 w-6" /> : <FiSearch className="h-6 w-6" />}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full bg-white text-sky-950 shadow-2xl border-b border-sky-100 px-4 sm:px-6 lg:px-12 py-5">
          <form role="search" onSubmit={goAll} className="max-w-3xl mx-auto relative">
            <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 pointer-events-none" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar productos, marcas…"
              aria-label="Buscar en el sitio"
              autoComplete="off"
              className="w-full h-12 pl-12 pr-4 rounded-lg border border-gray-300 bg-gray-50 text-base focus:outline-none focus:ring-2 focus:ring-sky-500 focus:border-sky-500"
            />
          </form>

          {term && (
            <ul className="max-w-3xl mx-auto mt-2" aria-label="Sugerencias">
              {suggestions.map((s) => (
                <li key={`${s.tipo}-${s.titulo}`}>
                  <Link
                    to={s.to}
                    className="flex items-baseline gap-4 min-h-12 px-4 py-3 rounded-lg hover:bg-sky-50 hover:text-sky-700"
                  >
                    <span className="w-20 shrink-0 text-[11px] font-mono uppercase tracking-widest text-gray-500">{s.tipo}</span>
                    <span className="font-semibold">{s.titulo}</span>
                  </Link>
                </li>
              ))}
              <li>
                <Link
                  to={`/productos?q=${encodeURIComponent(term)}`}
                  className="inline-flex items-center min-h-11 mx-4 mt-1 font-bold text-sky-700 hover:underline"
                >
                  Ver todos los resultados para «{term}»
                </Link>
              </li>
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
