"use client";
/* eslint-disable @next/next/no-img-element */
import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  Upload,
  Image as ImageIcon,
  ScanLine,
  Download,
  SlidersHorizontal,
} from "lucide-react";
type Analysis = {
  width: number;
  height: number;
  features: Record<string, number>;
  prediction: null | { label: number; mode: string; raw_score: number | null };
  processing_ms: number;
};
type Comparison = {
  difference: Record<string, number>;
  mse: number | null;
  ssim: number | null;
  psnr_db: number | null;
  identical: boolean;
  alignment: string;
};
const api =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
function usePreview(file: File | null) {
  const [url, setUrl] = useState("");
  useEffect(() => {
    if (!file) {
      setUrl("");
      return;
    }
    const value = URL.createObjectURL(file);
    setUrl(value);
    return () => URL.revokeObjectURL(value);
  }, [file]);
  return url;
}
function save(content: string, name: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
export default function Analyzer() {
  const compare = usePathname() === "/compare";
  const [file, setFile] = useState<File | null>(null),
    [second, setSecond] = useState<File | null>(null),
    [model, setModel] = useState("svm");
  const preview = usePreview(file),
    candidate = usePreview(second);
  const [result, setResult] = useState<Analysis | null>(null),
    [comparison, setComparison] = useState<Comparison | null>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(false),
    [slider, setSlider] = useState(50),
    [group, setGroup] = useState("all");
  function changeFile(value: File | null, secondFile = false) {
    if (secondFile) setSecond(value);
    else setFile(value);
    setResult(null);
    setComparison(null);
    setError("");
  }
  async function submit() {
    if (!file) return;
    setLoading(true);
    setError("");
    setResult(null);
    setComparison(null);
    const form = new FormData();
    form.append(compare ? "reference" : "file", file);
    if (compare && second) form.append("candidate", second);
    try {
      const response = await fetch(
        `${api}/${compare ? "compare" : "analyze"}?model=${model}`,
        { method: "POST", body: form },
      );
      const json = await response.json();
      if (!response.ok)
        throw Error(
          typeof json.detail === "string"
            ? json.detail
            : "Analisis gagal. Periksa format dan ukuran citra.",
        );
      if (compare) setComparison(json);
      else setResult(json);
    } catch (e) {
      setError(
        e instanceof TypeError
          ? "Backend tidak dapat dihubungi. Jalankan FastAPI pada port 8000."
          : e instanceof Error
            ? e.message
            : "Analisis gagal",
      );
    } finally {
      setLoading(false);
    }
  }
  const rows = result?.features || comparison?.difference;
  return (
    <main className="content analyzer">
      <div className="workspace-heading">
        <div>
          <p className="eyebrow">WORKSPACE / {compare ? "03" : "01"}</p>
          <h1>
            {compare
              ? "Two images. One closer look."
              : "Look beyond the image."}
          </h1>
          <p className="muted">
            {compare
              ? "Telusuri perubahan fitur dan kualitas pada dua citra."
              : "Ekstrak jejak statistik piksel dan frekuensi. Semua diproses secara lokal."}
          </p>
        </div>
        <span className={`workspace-stamp ${compare ? "pink" : "yellow"}`}>
          {compare ? <SlidersHorizontal size={32} /> : <ScanLine size={32} />}
          <span>
            {compare ? "COMPARE" : "ANALYZE"}
            <br />
            PIXEL BY PIXEL
          </span>
        </span>
      </div>
      <div className="analyzer-grid">
        <section className="panel input-panel">
          <div className="panel-heading">
            <span className="mono-label">01 / INPUT CITRA</span>
            <span className="tag">JPG / PNG</span>
          </div>
          <label
            className="upload-zone"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              changeFile(e.dataTransfer.files[0] || null);
            }}
          >
            <div className="upload-icon">
              <Upload size={27} />
            </div>
            <strong>{file ? file.name : "Pilih atau jatuhkan citra"}</strong>
            <span>
              {compare ? "Citra referensi" : "Mulai dengan satu citra"} · maks.
              20 MB
            </span>
            <input
              aria-label="Unggah citra"
              type="file"
              accept="image/png,image/jpeg"
              onChange={(e) => changeFile(e.target.files?.[0] || null)}
            />
          </label>
          {compare ? (
            <label className="second-upload">
              <span className="mono-label">02 / CITRA PEMBANDING</span>
              <input
                aria-label="Unggah pembanding"
                type="file"
                accept="image/png,image/jpeg"
                onChange={(e) => changeFile(e.target.files?.[0] || null, true)}
              />
              {second && <small>{second.name}</small>}
            </label>
          ) : (
            <label className="model-field">
              <span className="mono-label">CLASSIFICATION MODEL</span>
              <select
                value={model}
                onChange={(e) => {
                  setModel(e.target.value);
                  setResult(null);
                }}
              >
                <option value="svm">SVM / RBF Kernel</option>
                <option value="knn">K-Nearest Neighbors</option>
                <option value="random_forest">Random Forest</option>
              </select>
              <small>
                Model yang belum dilatih tetap mengembalikan fitur tanpa
                prediksi.
              </small>
            </label>
          )}
          <button
            className="run-button"
            disabled={!file || loading || (compare && !second)}
            onClick={submit}
          >
            {loading
              ? "Memproses…"
              : compare
                ? "Bandingkan citra"
                : "Analisis citra"}
            <ArrowUpRight size={22} />
          </button>
          {error && <p role="alert">{error}</p>}
          <div className="input-footnote">
            <span className="tiny-square" /> NATIVE RESOLUTION · LOCAL
            PROCESSING
          </div>
        </section>
        <section className="panel preview-panel">
          <div className="panel-heading">
            <span className="mono-label">
              {compare ? "VISUAL COMPARISON" : "IMAGE PREVIEW"}
            </span>
            <span className="mono-label">
              {file ? `${(file.size / 1024 / 1024).toFixed(2)} MB` : "NO IMAGE"}
            </span>
          </div>
          <div className={`preview-stage ${preview ? "has-image" : ""}`}>
            {preview ? (
              <>
                <img src={preview} alt="Pratinjau citra referensi" />
                {compare && candidate && (
                  <img
                    className="overlay-image"
                    src={candidate}
                    alt="Pratinjau citra pembanding"
                    style={{ clipPath: `inset(0 ${100 - slider}% 0 0)` }}
                  />
                )}
                {compare && candidate && (
                  <span
                    className="slider-guide"
                    style={{ left: `${slider}%` }}
                  />
                )}
              </>
            ) : (
              <div className="preview-empty">
                <ImageIcon size={48} strokeWidth={1} />
                <strong>A closer look starts here.</strong>
                <p>
                  Unggah citra untuk melihat pratinjau
                  <br />
                  dan mulai menelusuri jejaknya.
                </p>
              </div>
            )}
          </div>
          {compare && candidate ? (
            <label className="comparison-control">
              <span>PEMBANDING</span>
              <input
                aria-label="Posisi slider perbandingan"
                type="range"
                min="0"
                max="100"
                value={slider}
                onChange={(e) => setSlider(Number(e.target.value))}
              />
              <span>REFERENSI</span>
            </label>
          ) : (
            <div className="preview-caption">
              <span>NO RESIZE BEFORE FEATURE EXTRACTION</span>
              <span>↗ PIXEL SPACE</span>
            </div>
          )}
        </section>
      </div>
      {(rows || loading) && (
        <section className="results-section">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE FINDINGS</p>
              <h2>
                {comparison ? "Perbedaan fitur" : "Hasil ekstraksi fitur"}
              </h2>
            </div>
            {rows && (
              <button
                onClick={() =>
                  save(
                    JSON.stringify(result || comparison, null, 2),
                    "tracepix-result.json",
                  )
                }
              >
                <Download size={16} /> Unduh JSON
              </button>
            )}
          </div>
          {loading && (
            <p aria-live="polite">Memproses citra dan menghitung fitur…</p>
          )}
          {result && (
            <div className="result-summary">
              <div>
                <span className="mono-label">RESOLUSI</span>
                <strong>
                  {result.width} × {result.height}
                </strong>
              </div>
              <div>
                <span className="mono-label">FITUR TERHITUNG</span>
                <strong>{Object.keys(result.features).length}</strong>
              </div>
              <div>
                <span className="mono-label">WAKTU PROSES</span>
                <strong>{result.processing_ms.toFixed(0)} ms</strong>
              </div>
              <div className="prediction-tile">
                <span className="mono-label">HASIL KLASIFIKASI</span>
                <strong>
                  {result.prediction
                    ? result.prediction.label === 1
                      ? "Compression-like"
                      : "Reference-like"
                    : "Model belum tersedia"}
                </strong>
                <small>
                  {result.prediction?.mode === "simulated"
                    ? "SIMULATION ONLY"
                    : result.prediction
                      ? "Kemiripan terhadap dataset penelitian"
                      : "Fitur tetap dapat digunakan untuk eksplorasi"}
                </small>
              </div>
            </div>
          )}
          {comparison && (
            <section
              className="quality-grid"
              aria-label="Perbandingan kualitas citra"
            >
              <h3>Perbandingan kualitas citra</h3>
              <p>
                MSE: {comparison.mse?.toFixed(4) ?? "Dimensi berbeda"} · SSIM:{" "}
                {comparison.ssim?.toFixed(4) ?? "Tidak dihitung"} · PSNR:{" "}
                {comparison.identical
                  ? "∞ (identik)"
                  : (comparison.psnr_db?.toFixed(2) ?? "Tidak dihitung")}{" "}
                dB
              </p>
              <small>
                Metrik mengasumsikan koordinat piksel bersesuaian. Tidak ada
                registrasi atau resize otomatis.
              </small>
            </section>
          )}
          {rows && (
            <section className="panel feature-results">
              <div className="feature-toolbar">
                <label className="mono-label">
                  FEATURE GROUP{" "}
                  <select
                    value={group}
                    onChange={(e) => setGroup(e.target.value)}
                  >
                    {["all", "glcm", "entropy", "rgb", "dct", "noise"].map(
                      (g) => (
                        <option key={g} value={g}>
                          {g === "all" ? "Semua fitur" : g.toUpperCase()}
                        </option>
                      ),
                    )}
                  </select>
                </label>
                <button
                  onClick={() =>
                    save(
                      "feature,value\n" +
                        Object.entries(rows)
                          .map(([k, v]) => `${k},${v}`)
                          .join("\n"),
                      "features.csv",
                      "text/csv",
                    )
                  }
                >
                  Unduh CSV
                </button>
              </div>
              <div className="feature-table">
                {Object.entries(rows)
                  .filter(
                    ([key]) => group === "all" || key.startsWith(group + "_"),
                  )
                  .map(([key, value]) => (
                    <div key={key}>
                      <span>{key}</span>
                      <strong>{value.toFixed(4)}</strong>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </section>
      )}
      <footer className="analysis-disclaimer">
        <span className="tag">READ WITH CONTEXT</span>
        <p>
          Hasil analisis menunjukkan kemiripan karakteristik kompresi
          berdasarkan dataset penelitian. Hasil ini bukan bukti mutlak bahwa
          citra berasal dari WhatsApp, telah dimanipulasi, atau merupakan
          dokumen palsu.
        </p>
      </footer>
    </main>
  );
}
