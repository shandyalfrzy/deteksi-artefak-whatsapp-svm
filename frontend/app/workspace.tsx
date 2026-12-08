"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { z } from "zod";
const HistogramChart = dynamic(() => import("./histogram-chart"), {
  ssr: false,
});
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Sun, ScanSearch } from "lucide-react";
const api =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
const links = [
  ["/", "Overview"],
  ["/analyzer", "Image Analyzer"],
  ["/lab", "Processing Lab"],
  ["/compare", "Comparison"],
  ["/dataset", "Dataset"],
  ["/performance", "Model Performance"],
  ["/methodology", "Methodology"],
];
export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const [status, setStatus] = useState("Menghubungkan…");
  useEffect(() => {
    document.documentElement.dataset.theme =
      localStorage.getItem("theme") || "light";
  }, []);
  useEffect(() => {
    fetch(`${api}/health`)
      .then((r) => r.json())
      .then((d) =>
        setStatus(
          d.mode === "simulated" ? "SIMULATION MODE" : "REAL DATA MODE",
        ),
      )
      .catch(() => setStatus("Backend offline"));
  }, []);
  return (
    <>
      <header className="topbar">
        <Link href="/" className="brand">
          <span className="brand-mark">
            <ScanSearch size={24} />
          </span>{" "}
          TracePix
          <span className="brand-subtitle">THE IMAGE FORENSICS WORKBENCH</span>
        </Link>
        <span className="mode">{status}</span>
        <button
          aria-label="Ganti tema"
          onClick={() => {
            const light = document.documentElement.dataset.theme !== "light";
            document.documentElement.dataset.theme = light ? "light" : "dark";
            localStorage.setItem("theme", light ? "light" : "dark");
          }}
        >
          <Sun size={18} />
        </button>
      </header>
      <nav className="nav">
        {links.map(([href, label], index) => (
          <Link
            key={href}
            className={path === href ? "active" : ""}
            href={href}
          >
            <span className="nav-index" aria-hidden="true">
              0{index + 1}
            </span>
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </>
  );
}
type Lab = {
  images: Record<string, string>;
  histogram: Record<string, number[]>;
  glcm: number[][];
  dct: number[][];
  entropy: Record<string, number>;
  residual: Record<string, number>;
  note: string;
};
function Heatmap({ data, title }: { data: number[][]; title: string }) {
  const max = Math.max(...data.flat(), 1e-9);
  return (
    <div>
      <h3>{title}</h3>
      <div
        className="heatmap"
        style={{ gridTemplateColumns: `repeat(${data[0].length},1fr)` }}
      >
        {data.flat().map((v, i) => (
          <div
            key={i}
            title={`${Math.floor(i / data[0].length)}, ${i % data[0].length}: ${v.toFixed(5)}`}
            style={{
              aspectRatio: "1",
              background: `rgb(${Math.round(30 + (220 * v) / max)},${Math.round(60 + (150 * v) / max)},${Math.round(100 - (70 * v) / max)})`,
            }}
          />
        ))}
      </div>
      <small>
        Kolom x / baris y · skala warna 0 → {max.toFixed(4)} (biru → kuning)
      </small>
    </div>
  );
}
function download(value: unknown, name: string) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(value, null, 2)], { type: "application/json" }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
export default function Workspace({ view }: { view: string }) {
  const [file, setFile] = useState<File | null>(null),
    [preview, setPreview] = useState(""),
    [result, setResult] = useState<Lab | null>(null),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null),
    [page, setPage] = useState(0),
    [filter, setFilter] = useState("");
  const [params, setParams] = useState({
    distance: 1,
    angle: 0,
    levels: 32,
    bins: 32,
    kernel: 3,
    sigma: 0,
    radius: 4,
  });
  useEffect(() => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);
  useEffect(() => {
    if (view === "dataset" || view === "performance") {
      fetch(`${api}/research/${view === "dataset" ? "dataset" : "metrics"}`)
        .then((r) => r.json())
        .then(setData)
        .catch(() =>
          setError("Backend offline. Jalankan FastAPI pada port 8000."),
        );
    }
  }, [view]);
  async function run() {
    const parsed = z
      .object({
        distance: z.number().int().min(1).max(8),
        angle: z.number().min(0).max(135),
        levels: z.number().int().min(8).max(64),
        bins: z.number().int().min(8).max(256),
        kernel: z
          .number()
          .int()
          .min(3)
          .max(15)
          .refine((v) => v % 2 === 1),
        sigma: z.number().min(0).max(5),
        radius: z.number().int().min(1).max(10),
      })
      .safeParse(params);
    if (!parsed.success) {
      setError("Parameter di luar rentang; kernel harus bilangan ganjil 3–15.");
      return;
    }
    if (!file) return;
    setBusy(true);
    setError("");
    const form = new FormData();
    form.append("file", file);
    try {
      const response = await fetch(
        `${api}/processing/all?${new URLSearchParams(Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)])))}`,
        { method: "POST", body: form },
      );
      const json = await response.json();
      if (!response.ok) throw new Error(json.detail);
      setResult(json);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Pemrosesan gagal");
    } finally {
      setBusy(false);
    }
  }
  if (view === "methodology")
    return (
      <main className="content">
        <p className="eyebrow">RESEARCH PROTOCOL</p>
        <h1>Dari piksel menjadi bukti statistik.</h1>
        <div className="gridcards">
          {[
            [
              "GLCM",
              "Hubungan intensitas tetangga, kuantisasi 32 aras, jarak 1/2/4 dan empat sudut. Kontras, homogenitas, energi, ASM, korelasi, dan dissimilarity.",
            ],
            [
              "Shannon Entropy",
              "H = −Σ p(i) log₂ p(i). Mengukur ketidakpastian intensitas, bukan bukti kompresi secara mandiri.",
            ],
            [
              "RGB Histogram",
              "Distribusi 32 bin tiap kanal, mean, deviasi, variansi, skewness, kurtosis.",
            ],
            [
              "DCT",
              "Blok 8×8 dengan level shift 128. Energi AC rendah u+v≤3, sedang ≤7, tinggi >7. DC dikecualikan.",
            ],
            [
              "Residual",
              "R = I − Gaussian(I). Informasi frekuensi tinggi; tidak hanya noise sensor. Laplacian mengukur perubahan intensitas.",
            ],
            [
              "Evaluasi",
              "Source_id dibagi train/validation/test 60/20/20. StandardScaler dipasang pada train. GroupKFold mencegah pasangan sumber bocor. SVM dibandingkan dengan KNN dan Random Forest.",
            ],
          ].map(([title, text]) => (
            <article className="panel" key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </article>
          ))}
        </div>
        <p>
          EXIF orientation diterapkan sebelum sampling; rotasi dapat mengubah
          fase grid JPEG. Interpretasikan artefak dengan batasan ini. Citra
          tidak diubah ukuran sebelum DCT dan residual.
        </p>
      </main>
    );
  if (view === "dataset" || view === "performance") {
    const rows = Array.isArray(data?.rows)
      ? (data.rows as Record<string, string>[])
      : [];
    const selected = rows.filter((r) =>
      Object.values(r).join(" ").toLowerCase().includes(filter.toLowerCase()),
    );
    return (
      <main className="content">
        <p className="eyebrow">REPRODUCIBLE RESEARCH</p>
        <h1>{view === "dataset" ? "Dataset Explorer" : "Model Performance"}</h1>
        {error && <p role="alert">{error}</p>}
        {!data && !error && <p>Memuat data…</p>}
        {data?.status === "missing" && (
          <section className="panel">
            <h2>Data belum tersedia</h2>
            <p>{String(data.message)}</p>
            <p>
              Gunakan skrip pengumpulan atau jalankan eksperimen simulasi yang
              diberi label terpisah.
            </p>
          </section>
        )}
        {data && data.status !== "missing" && (
          <>
            <button onClick={() => download(data, `${view}.json`)}>
              Unduh JSON
            </button>
            {view === "dataset" ? (
              <>
                <p>
                  {String(data.pairs)} pasangan · {String(data.images)} citra
                </p>
                <input
                  placeholder="Cari source ID atau kelas"
                  value={filter}
                  onChange={(e) => {
                    setFilter(e.target.value);
                    setPage(0);
                  }}
                />
                <div className="tablewrap">
                  <table>
                    <thead>
                      <tr>
                        <th>Source ID</th>
                        <th>Kelas</th>
                        <th>Resolusi</th>
                        <th>Metode</th>
                      </tr>
                    </thead>
                    <tbody>
                      {selected.slice(page * 10, page * 10 + 10).map((r, i) => (
                        <tr key={i}>
                          <td>{r.source_id}</td>
                          <td>{r.class_name}</td>
                          <td>
                            {r.width} × {r.height}
                          </td>
                          <td>{r.collection_method}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <button disabled={!page} onClick={() => setPage(page - 1)}>
                  Sebelumnya
                </button>{" "}
                <span>Halaman {page + 1}</span>{" "}
                <button
                  disabled={(page + 1) * 10 >= selected.length}
                  onClick={() => setPage(page + 1)}
                >
                  Berikutnya
                </button>
              </>
            ) : (
              <>
                <div className="gridcards">
                  {Object.entries(
                    (data.data || {}) as Record<
                      string,
                      Record<string, unknown>
                    >,
                  ).map(([name, m]) => (
                    <section className="panel" key={name}>
                      <h2>{name}</h2>
                      <p>
                        Akurasi test:{" "}
                        {(Number(m.test_accuracy) * 100).toFixed(2)}%
                      </p>
                      <p>
                        F1: {Number(m.test_f1).toFixed(4)} · ROC AUC:{" "}
                        {Number(m.roc_auc).toFixed(4)}
                      </p>
                      <h3>Confusion matrix</h3>
                      <pre>{JSON.stringify(m.confusion_matrix, null, 2)}</pre>
                      <small>Baris: aktual 0/1 · Kolom: prediksi 0/1</small>
                    </section>
                  ))}
                </div>
                {["ablation", "robustness", "misclassifications"].map((k) => (
                  <button
                    key={k}
                    onClick={async () => {
                      try {
                        const r = await fetch(`${api}/research/${k}`);
                        download(await r.json(), `${k}.json`);
                      } catch {
                        setError("Backend offline");
                      }
                    }}
                  >
                    Unduh {k}
                  </button>
                ))}
              </>
            )}
          </>
        )}
      </main>
    );
  }
  return (
    <main className="content">
      <p className="eyebrow">PIXEL & FREQUENCY EXPLORATION</p>
      <h1>Image Processing Lab</h1>
      <p>
        Parameter lab hanya mengubah visualisasi. Skema fitur model tetap
        konsisten.
      </p>
      <section className="panel">
        <input
          aria-label="Unggah citra lab"
          type="file"
          accept="image/png,image/jpeg"
          onChange={(e) => {
            setFile(e.target.files?.[0] || null);
            setResult(null);
          }}
        />
        <div className="controls">
          {Object.entries(params).map(([key, value]) => (
            <label key={key}>
              {key}
              <input
                type="number"
                value={value}
                min={key === "sigma" ? 0 : 1}
                max={
                  key === "angle"
                    ? 135
                    : key === "bins"
                      ? 256
                      : key === "levels"
                        ? 64
                        : key === "kernel"
                          ? 15
                          : key === "radius"
                            ? 10
                            : 8
                }
                step={key === "kernel" ? 2 : 1}
                onChange={(e) =>
                  setParams({ ...params, [key]: Number(e.target.value) })
                }
              />
            </label>
          ))}
        </div>
        <button onClick={run} disabled={!file || busy}>
          {busy ? "Memproses…" : "Terapkan parameter & proses"}
        </button>
        {error && <p role="alert">{error}</p>}
      </section>
      {preview && !result && (
        <img className="scientific" src={preview} alt="Input lab" />
      )}
      {result && (
        <>
          <p>{result.note}</p>
          <div className="gridcards">
            {Object.entries(result.images).map(([name, url]) => (
              <section className="panel" key={name}>
                <h2>{name}</h2>
                <a href={url} target="_blank" rel="noreferrer">
                  <img className="scientific" src={url} alt={name} />
                </a>
                <a href={url} download={`${name}.png`}>
                  Unduh PNG / klik gambar untuk perbesar
                </a>
              </section>
            ))}
          </div>
          <div className="gridcards">
            <section className="panel">
              <Heatmap
                data={result.glcm}
                title="GLCM · intensitas tetangga (probabilitas)"
              />
            </section>
            <section className="panel">
              <Heatmap
                data={result.dct}
                title="Spektrum DCT rata-rata · |koefisien|"
              />
            </section>
            <section className="panel">
              <h2>Histogram RGB</h2>
              <HistogramChart histogram={result.histogram} />
              <svg
                viewBox="0 0 400 200"
                role="img"
                aria-label="Histogram RGB, x intensitas 0–255, y jumlah piksel"
              >
                {Object.entries(result.histogram).map(([key, values]) => {
                  const max = Math.max(
                    ...Object.values(result.histogram).flat(),
                  );
                  return (
                    <polyline
                      key={key}
                      fill="none"
                      stroke={{ r: "#ef4444", g: "#22c55e", b: "#3b82f6" }[key]}
                      strokeWidth="2"
                      points={values
                        .map(
                          (v, i) =>
                            `${(i / (values.length - 1)) * 400},${190 - (v / max) * 180}`,
                        )
                        .join(" ")}
                    />
                  );
                })}
              </svg>
              <p>
                R merah · G hijau · B biru
                <br />
                x: intensitas 0–255 · y: jumlah piksel
              </p>
            </section>
            <section className="panel">
              <h2>Statistik terukur</h2>
              <pre>
                {JSON.stringify(
                  { entropy: result.entropy, residual: result.residual },
                  null,
                  2,
                )}
              </pre>
            </section>
          </div>
          <button onClick={() => download(result, "processing.json")}>
            Unduh semua hasil JSON
          </button>
        </>
      )}
    </main>
  );
}
