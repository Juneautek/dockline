import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="max-w-3xl mx-auto px-6 lg:px-12 py-32 w-full text-center">
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-maritime mb-4">ERROR 404</div>
      <h1 className="text-5xl md:text-7xl font-display uppercase text-white tracking-tight leading-none mb-6">OFF THE CHART</h1>
      <p className="text-muted font-mono text-xs uppercase tracking-[0.2em] mb-10 leading-relaxed max-w-xl mx-auto">
        There is nothing at this address. Head back to the dock.
      </p>
      <div className="flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/"
          className="bg-maritime text-ink px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-white inline-block"
        >
          BACK TO HOME
        </Link>
        <Link
          to="/map"
          className="brutal-border bg-transparent text-white px-8 py-4 font-mono text-xs uppercase tracking-[0.2em] font-bold transition-colors hover:bg-surface inline-block"
        >
          DOCKS MAP
        </Link>
      </div>
    </div>
  );
}
