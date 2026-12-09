import Link from "next/link";

const journalTopics = [
  {
    number: "01",
    title: "Mengenal material pakaian",
    description:
      "Kenali informasi material pada halaman produk untuk membantu memilih pakaian sesuai kebutuhan.",
    label: "Panduan memilih",
  },
  {
    number: "02",
    title: "Memilih ukuran dengan lebih yakin",
    description:
      "Periksa detail ukuran dan size chart yang tersedia sebelum menentukan pilihan.",
    label: "Panduan ukuran",
  },
  {
    number: "03",
    title: "Merawat koleksi kesayangan",
    description:
      "Ikuti petunjuk perawatan pada label produk agar pakaian tetap nyaman digunakan.",
    label: "Perawatan",
  },
];

export default function JournalPage() {
  return (
    <div className="container py-12 md:py-20">
      <header className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-sage">Journal</p>
        <h1 className="mt-3 text-5xl font-semibold text-brand-navy md:text-7xl">Cerita & inspirasi</h1>
        <p className="mt-5 text-lg leading-7 text-brand-slate">
          Panduan ringan untuk mengenal koleksi, ukuran, material, dan perawatan pakaian.
        </p>
      </header>

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {journalTopics.map((topic) => (
          <article
            key={topic.number}
            className="flex min-h-72 flex-col rounded-2xl border border-brand-soft-blue/70 bg-card p-6 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <span className="font-heading text-4xl font-semibold text-brand-soft-plum">{topic.number}</span>
              <span className="rounded-full bg-brand-cream px-3 py-1 text-xs font-semibold text-brand-plum">
                {topic.label}
              </span>
            </div>
            <h2 className="mt-8 text-2xl font-semibold text-brand-navy">{topic.title}</h2>
            <p className="mt-3 flex-1 leading-6 text-brand-slate">{topic.description}</p>
            <Link href="/katalog" className="mt-6 text-sm font-semibold text-brand-plum underline underline-offset-4">
              Lihat katalog
            </Link>
          </article>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted-foreground">
        Artikel di halaman ini merupakan panduan umum. Informasi khusus produk mengikuti detail yang tercantum pada katalog.
      </p>
    </div>
  );
}
