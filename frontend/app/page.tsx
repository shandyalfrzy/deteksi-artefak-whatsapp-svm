"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { ScanSearch, Images, Activity, UploadCloud } from "lucide-react";

type Result = {
  width: number;
  height: number;
  features: Record<string, number>;
  prediction: null | { label: number; mode: string };
  disclaimer: string;
};
const api =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
export default function Home() {
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === "/compare") setTab("compare");
  }, [pathname]);
  const [model, setModel] = useState("svm");
  const [preview, setPreview] = useState("");
  const [candidatePreview, setCandidatePreview] = useState(""),
    [slider, setSlider] = useState(50);
  const [quality, setQuality] = useState<{
    mse: number | null;
    ssim: number | null;
    psnr_db: number | null;
    identical: boolean;
    alignment: string;
  } | null>(null);
  const [file, setFile] = useState<File | null>(null),
    [second, setSecond] = useState<File | null>(null);
  useEffect(() => {
    if (!second) return;
    const url = URL.createObjectURL(second);
    setCandidatePreview(url);
    return () => URL.revokeObjectURL(url);
  }, [second]);
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  const [tab, setTab] = useState<"analyze" | "compare">("analyze");
  const [result, setResult] = useState<Result | null>(null),
    [comparison, setComparison] = useState<Record<string, number> | null>(null);
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(false);
  async function submit() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    setComparison(null);
    const data = new FormData();
    data.append(tab === "compare" ? "reference" : "file", file);
    if (tab === "compare" && second) data.append("candidate", second);
    try {
      const response = await fetch(`${api}/${tab}?model=${model}`, {
        method: "POST",
        body: data,
      });
      const json = await response.json();
      if (!response.ok)
        throw new Error(
          typeof json.detail === "string" ? json.detail : "Analisis gagal",
        );
      if (tab === "compare") {
        setComparison(json.difference);
        setQuality(json);
      } else {
        setResult(json);
        setQuality(null);
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Backend tidak dapat dihubungi",
      );
    } finally {
      setLoading(false);
    }
  }
  const rows = result?.features || comparison;
  return (
    <main className="mx-auto max-w-6xl px-5 py-10">
      {tab === "compare" && preview && candidatePreview && (
        <section className="panel mb-6">
          <h2>Geser untuk inspeksi visual</h2>
          <div
            style={{
              position: "relative",
              height: 350,
              overflow: "hidden",
              background: "#111",
            }}
          >
            <img
              src={preview}
              alt="Referensi"
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "contain",
              }}
            />
            <img
              src={candidatePreview}
              alt="Pembanding"
              style={{
                position: "absolute",
                width: "100%",
                height: "100%",
                objectFit: "contain",
                clipPath: `inset(0 ${100 - slider}% 0 0)`,
              }}
            />
          </div>
          <input
            aria-label="Posisi slider perbandingan"
            type="range"
            min="0"
            max="100"
            value={slider}
            onChange={(e) => setSlider(Number(e.target.value))}
          />
          <p>
            Kiri: pembanding · Kanan: referensi. Tampilan disesuaikan ke area
            yang sama; metrik tetap memakai piksel native.
          </p>
        </section>
      )}
      {quality && (
        <section className="panel mb-6">
          <h2>Perbandingan kualitas citra</h2>
          <p>
            MSE: {quality.mse?.toFixed(4) ?? "Dimensi berbeda"} · SSIM:{" "}
            {quality.ssim?.toFixed(4) ?? "Tidak dihitung"} · PSNR:{" "}
            {quality.identical
              ? "∞ (identik)"
              : (quality.psnr_db?.toFixed(2) ?? "Tidak dihitung")}{" "}
            dB
          </p>
          <p>
            {quality.alignment}: metrik dimensi sama mengasumsikan koordinat
            piksel bersesuaian.
          </p>
        </section>
      )}
      {result && (
        <button
          className="bg-yellow-300 px-5 py-2 text-black mr-3"
          onClick={() => {
            const csv =
              "feature,value\n" +
              Object.entries(result.features)
                .map(([k, v]) => `${k},${v}`)
                .join("\n");
            const url = URL.createObjectURL(
              new Blob([csv], { type: "text/csv" }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "features.csv";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Unduh CSV fitur
        </button>
      )}
      {preview && (
        <figure className="mb-5">
          <img
            src={preview}
            alt="Pratinjau citra yang dipilih"
            className="max-h-48 border-2 border-slate-500"
          />
        </figure>
      )}
      {rows && (
        <button
          className="bg-yellow-300 px-5 py-2 text-black"
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(result || comparison, null, 2)], {
                type: "application/json",
              }),
            );
            const a = document.createElement("a");
            a.href = url;
            a.download = "tracepix-result.json";
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          Unduh hasil JSON
        </button>
      )}
      <header className="mb-14 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-cyan-400/15 p-3 text-cyan-300">
            <ScanSearch size={27} />
          </div>
          <div>
            <strong className="text-2xl tracking-tight">TracePix</strong>
            <p className="muted text-sm">Every Image Leaves a Trace.</p>
          </div>
        </div>
        <span className="rounded-full border border-cyan-500/40 px-4 py-2 text-sm text-cyan-200">
          Pemrosesan lokal
        </span>
      </header>
      <section className="mb-10 max-w-3xl">
        <p className="accent mb-3 text-sm font-semibold uppercase tracking-[.2em]">
          Digital image compression forensics
        </p>
        <h1 className="text-4xl font-bold leading-tight md:text-6xl">
          Temukan jejak yang tertinggal dalam citra.
        </h1>
        <p className="muted mt-5 text-lg">
          Jelajahi tekstur, entropi, warna, frekuensi, dan residual. Bandingkan
          dua gambar tanpa mengirimnya ke layanan cloud.
        </p>
        <label>
          Model{" "}
          <select
            className="bg-slate-800 p-3"
            value={model}
            onChange={(e) => setModel(e.target.value)}
          >
            <option value="svm">SVM RBF</option>
            <option value="knn">KNN</option>
            <option value="random_forest">Random Forest</option>
          </select>
        </label>
      </section>
      <div className="grid gap-6 md:grid-cols-[1.2fr_.8fr]">
        <section className="panel">
          <div className="mb-6 flex gap-2">
            <button
              className={`rounded-lg px-4 py-2 ${tab === "analyze" ? "bg-cyan-400 text-slate-950" : "bg-slate-800"}`}
              onClick={() => setTab("analyze")}
            >
              Analisis citra
            </button>
            <button
              className={`rounded-lg px-4 py-2 ${tab === "compare" ? "bg-cyan-400 text-slate-950" : "bg-slate-800"}`}
              onClick={() => setTab("compare")}
            >
              Bandingkan
            </button>
          </div>
          <label className="block rounded-xl border border-dashed border-slate-500 p-8 text-center">
            <UploadCloud className="mx-auto mb-3 text-cyan-300" />
            <span className="block">
              {file?.name || "Pilih citra JPG atau PNG"}
            </span>
            <input
              className="mt-4 max-w-full text-sm"
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          {tab === "compare" && (
            <label className="mt-4 block rounded-xl border border-dashed border-slate-500 p-6 text-center">
              {second?.name || "Pilih citra pembanding"}
              <input
                className="mt-3 max-w-full text-sm"
                type="file"
                accept="image/jpeg,image/png"
                onChange={(e) => setSecond(e.target.files?.[0] || null)}
              />
            </label>
          )}
          <button
            className="mt-5 rounded-xl bg-cyan-400 px-6 py-3 font-semibold text-slate-950"
            disabled={!file || loading || (tab === "compare" && !second)}
            onClick={submit}
          >
            {loading
              ? "Memproses…"
              : tab === "compare"
                ? "Bandingkan citra"
                : "Analisis citra"}
          </button>
          {error && (
            <p role="alert" className="mt-4 text-rose-300">
              {error}
            </p>
          )}
        </section>
        <aside className="panel">
          <h2 className="mb-5 text-xl font-semibold">Metode penelitian</h2>
          <div className="space-y-5">
            {[
              [
                Images,
                "Tekstur & warna",
                "GLCM, entropi Shannon, histogram RGB",
              ],
              [
                Activity,
                "Frekuensi & residual",
                "DCT blok 8×8, filter Gaussian, Laplacian",
              ],
            ].map(([Icon, title, desc], i) => {
              const Component = Icon as typeof Images;
              return (
                <div className="flex gap-3" key={i}>
                  <Component className="accent shrink-0" />
                  <div>
                    <strong>{title as string}</strong>
                    <p className="muted text-sm">{desc as string}</p>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="muted mt-7 text-sm">
            Prediksi hanya tersedia setelah model dilatih dari dataset yang
            tervalidasi.
          </p>
        </aside>
      </div>
      {rows && (
        <section className="panel mt-7">
          <h2 className="text-2xl font-semibold">
            {comparison ? "Perbedaan fitur" : "Hasil ekstraksi fitur"}
          </h2>
          {result && (
            <p className="muted mt-2">
              {result.width} × {result.height} piksel ·{" "}
              {result.prediction
                ? `Kelas ${result.prediction.label} (${result.prediction.mode})`
                : "Model belum tersedia"}
            </p>
          )}
          <div className="mt-5 grid max-h-[600px] gap-2 overflow-auto sm:grid-cols-2">
            {Object.entries(rows).map(([key, value]) => (
              <div
                className="flex justify-between gap-4 border-b border-slate-700 py-2 text-sm"
                key={key}
              >
                <span className="muted break-all">{key}</span>
                <span className="shrink-0 font-mono">{value.toFixed(4)}</span>
              </div>
            ))}
          </div>
        </section>
      )}
      <footer className="muted mt-12 border-t border-slate-700 pt-6 text-sm">
        Hasil analisis menunjukkan kemiripan karakteristik kompresi berdasarkan
        dataset penelitian. Hasil ini bukan bukti mutlak bahwa citra berasal
        dari WhatsApp, telah dimanipulasi, atau merupakan dokumen palsu.
      </footer>
    </main>
  );
}
