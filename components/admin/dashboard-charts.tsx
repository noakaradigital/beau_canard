"use client";

type TrendPoint = { date: string; inbound: number; outbound: number };
type ProductPoint = { name: string; qty: number };
type CategoryPoint = { name: string; stock: number };

const colors = ["#78A9D4", "#91C9C2", "#B5A4D8", "#F4D56B", "#D99CB8", "#E9A66F"];

export function DashboardCharts({
  trend,
  topProducts,
  stockByCategory,
}: {
  trend: TrendPoint[];
  topProducts: ProductPoint[];
  stockByCategory: CategoryPoint[];
}) {
  const maxTrend = Math.max(1, ...trend.flatMap((point) => [point.inbound, point.outbound]));
  const totalStock = stockByCategory.reduce((sum, item) => sum + item.stock, 0);
  let runningPercent = 0;
  const conicParts = stockByCategory.map((item, index) => {
    const start = runningPercent;
    runningPercent += totalStock ? item.stock / totalStock * 100 : 0;
    return `${colors[index % colors.length]} ${start}% ${runningPercent}%`;
  });
  const maxProduct = Math.max(1, ...topProducts.map((item) => item.qty));

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm xl:col-span-2">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-brand-navy">Tren inbound vs outbound</h2>
            <p className="mt-1 text-xs text-muted-foreground">Jumlah unit per hari · 30 hari terakhir</p>
          </div>
          <div className="flex gap-4 text-xs font-medium">
            <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-sm bg-brand-mint" /> Masuk</span>
            <span className="inline-flex items-center gap-2"><i className="size-2.5 rounded-sm bg-brand-soft-plum" /> Keluar</span>
          </div>
        </div>
        <div className="mt-5 overflow-x-auto">
          <svg viewBox={`0 0 ${Math.max(740, trend.length * 25)} 220`} role="img" aria-label="Grafik unit inbound dan outbound per hari" className="h-56 min-w-[740px] w-full">
            <line x1="30" y1="185" x2={Math.max(730, trend.length * 25 - 10)} y2="185" stroke="#D8E1EA" />
            {trend.map((point, index) => {
              const x = 38 + index * 24;
              const barHeightIn = point.inbound / maxTrend * 150;
              const barHeightOut = point.outbound / maxTrend * 150;
              return (
                <g key={point.date}>
                  <title>{point.date}: masuk {point.inbound}, keluar {point.outbound} unit</title>
                  <rect x={x} y={185 - barHeightIn} width="8" height={barHeightIn} rx="2" fill="#91C9C2" />
                  <rect x={x + 9} y={185 - barHeightOut} width="8" height={barHeightOut} rx="2" fill="#D99CB8" />
                  {index % 5 === 0 && <text x={x} y="205" fontSize="9" fill="#2F3C4E">{point.date.slice(5)}</text>}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      <section className="rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-brand-navy">Produk paling banyak diminati</h2>
        <p className="mt-1 text-xs text-muted-foreground">Berdasarkan qty outbound 30 hari terakhir</p>
        <div className="mt-5 space-y-4">
          {topProducts.length ? topProducts.map((item, index) => (
            <div key={item.name} title={`${item.name}: ${item.qty} pcs`}>
              <div className="mb-1 flex justify-between gap-3 text-sm"><span className="truncate">{index + 1}. {item.name}</span><strong className="shrink-0 text-brand-navy">{item.qty} pcs</strong></div>
              <div className="h-2 overflow-hidden rounded-full bg-brand-cloud-blue/70"><div className="h-full rounded-full bg-brand-cornflower-blue transition-all" style={{ width: `${item.qty / maxProduct * 100}%` }} /></div>
            </div>
          )) : <p className="py-8 text-center text-sm text-muted-foreground">Belum ada data outbound.</p>}
        </div>
      </section>

      <section className="rounded-xl border border-brand-soft-blue/70 bg-card p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-brand-navy">Komposisi stok per kategori</h2>
        <p className="mt-1 text-xs text-muted-foreground">Sisa stok dari varian aktif</p>
        {stockByCategory.length ? (
          <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
            <div className="relative size-40 shrink-0 rounded-full" role="img" aria-label={`Donut distribusi stok total ${totalStock} pcs`} style={{ background: `conic-gradient(${conicParts.length ? conicParts.join(", ") : "#F3E8DC 0% 100%"})` }}>
              <div className="absolute inset-7 grid place-content-center rounded-full bg-card text-center"><strong className="text-xl text-brand-navy">{totalStock}</strong><span className="text-[10px] text-muted-foreground">total pcs</span></div>
            </div>
            <ul className="grid w-full gap-2 text-sm sm:grid-cols-2">
              {stockByCategory.map((item, index) => <li key={item.name} className="flex min-w-0 items-center gap-2"><i className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: colors[index % colors.length] }} /><span className="truncate">{item.name}</span><strong className="ml-auto">{item.stock}</strong></li>)}
            </ul>
          </div>
        ) : <p className="py-8 text-center text-sm text-muted-foreground">Belum ada stok kategori.</p>}
      </section>
    </div>
  );
}
