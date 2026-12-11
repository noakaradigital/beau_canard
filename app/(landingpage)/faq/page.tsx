import { getStoreSettings } from "@/lib/services/catalog.service";
import { getStoreDisplayName } from "@/lib/site-config";

const questions = [
  {
    question: "Apakah saya perlu membuat akun untuk melihat katalog?",
    answer: "Tidak. Katalog dan detail produk dapat dilihat tanpa login.",
  },
  {
    question: "Bagaimana cara melihat ukuran dan warna yang tersedia?",
    answer:
      "Buka detail produk untuk melihat pilihan varian, status stok, dan size chart jika disediakan.",
  },
  {
    question: "Apa arti status ready, preorder, dan out of stock?",
    answer:
      "Ready berarti varian tersedia, preorder berarti varian dapat dipesan lebih dahulu, dan out of stock berarti stok sedang tidak tersedia.",
  },
  {
    question: "Apakah harga varian bisa berbeda dari harga dasar?",
    answer:
      "Bisa. Jika varian memiliki harga khusus, harga tersebut ditampilkan; jika tidak, katalog menggunakan harga dasar produk.",
  },
  {
    question: "Bagaimana cara memesan produk?",
    answer:
      "Katalog ini menampilkan informasi produk. Untuk pemesanan, ikuti kanal kontak resmi toko yang tersedia.",
  },
];

export default async function FAQPage() {
  const settings = await getStoreSettings();
  const storeName = getStoreDisplayName(settings?.store_name);

  return (
    <div className="container py-12 md:py-16">
      <header className="mx-auto max-w-2xl text-center">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-brand-slate">Bantuan</p>
        <h1 className="mt-3 text-4xl font-semibold text-brand-navy md:text-6xl">FAQ</h1>
        <p className="mt-4 text-brand-slate">
          Jawaban singkat seputar katalog dan informasi produk {storeName}.
        </p>
      </header>

      <div className="mx-auto mt-8 max-w-3xl divide-y divide-border rounded-2xl border border-border bg-card px-6">
        {questions.map(({ question, answer }) => (
          <details key={question} className="group py-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold text-brand-navy [&::-webkit-details-marker]:hidden">
              {question}
              <span className="text-xl text-brand-cornflower-blue transition-transform group-open:rotate-45" aria-hidden="true">
                +
              </span>
            </summary>
            <p className="mt-3 max-w-2xl leading-7 text-brand-slate">{answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
