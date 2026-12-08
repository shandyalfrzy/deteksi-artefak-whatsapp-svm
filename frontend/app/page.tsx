"use client";
import Link from "next/link";
import {
  ArrowUpRight,
  ScanLine,
  Grid2X2,
  Layers3,
  MoveRight,
  Microscope,
  Fingerprint,
} from "lucide-react";
import { useEffect, useState } from "react";

const tools = [
  {
    number: "01",
    title: "Image Analyzer",
    text: "Ekstrak fitur citra. Baca karakteristik kompresinya.",
    href: "/analyzer",
    icon: ScanLine,
    color: "yellow",
  },
  {
    number: "02",
    title: "Processing Lab",
    text: "Bongkar citra sampai ke piksel dan frekuensi.",
    href: "/lab",
    icon: Grid2X2,
    color: "blue",
  },
  {
    number: "03",
    title: "Image Comparison",
    text: "Dua citra. Satu tampilan untuk menelusuri perubahan.",
    href: "/compare",
    icon: Layers3,
    color: "pink",
  },
];
function PixelSpecimen() {
  return (
    <div
      className="specimen"
      aria-label="Ilustrasi blok piksel dan alur analisis, bukan hasil pengukuran"
    >
      <div className="specimen-label">
        <span>FIG. 01 / THE PIXEL SPECIMEN</span>
        <ScanLine size={19} />
      </div>
      <div className="specimen-stage">
        <div className="pixel-art">
          {Array.from({ length: 64 }, (_, i) => (
            <span
              key={i}
              style={{
                background: [
                  "#171717",
                  "#fde047",
                  "#60a5fa",
                  "#f5f4ee",
                  "#f9a8d4",
                ][(Math.floor(i / 8) * 3 + (i % 8) + Math.floor(i / 19)) % 5],
              }}
            />
          ))}
        </div>
        <div className="specimen-callout">
          LOOK
          <br />
          CLOSER.
          <ArrowUpRight size={28} />
        </div>
        <span className="specimen-axis">8 × 8 / JPEG BLOCK GRID</span>
      </div>
      <div className="specimen-footer">
        <span>PIXELS → FEATURES → CLASSIFICATION</span>
        <span>ILUSTRASI</span>
      </div>
    </div>
  );
}
export default function Overview() {
  const [status, setStatus] = useState({
    backend: "Menghubungkan",
    models: "—",
    mode: "—",
  });
  useEffect(() => {
    const base =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    fetch(`${base}/health`)
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((d) =>
        setStatus({
          backend: "Terhubung",
          models: String(d.models?.length || 0),
          mode: d.mode === "simulated" ? "Simulasi" : "Data asli",
        }),
      )
      .catch(() => setStatus({ backend: "Offline", models: "—", mode: "—" }));
  }, []);
  return (
    <main className="overview content">
      <section className="hero-grid">
        <div className="hero-copy">
          <p className="eyebrow">
            <span className="tiny-square" /> DIGITAL IMAGE FORENSICS / LOCAL
            FIRST
          </p>
          <h1>
            Every image
            <br />
            leaves a <span className="marker">trace.</span>
          </h1>
          <p className="hero-description">
            Baca jejak kompresi yang tak terlihat. Telusuri tekstur, warna, dan
            frekuensi citra melalui pengolahan citra digital.
          </p>
          <div className="hero-actions">
            <Link className="brutal-button" href="/analyzer">
              Analisis citra <ArrowUpRight size={22} />
            </Link>
            <Link className="text-link" href="/methodology">
              Kenali metodenya <MoveRight size={20} />
            </Link>
          </div>
          <div className="hero-note">
            <Fingerprint size={19} />
            <span>Diproses di perangkatmu. Tanpa unggahan ke cloud.</span>
          </div>
        </div>
        <PixelSpecimen />
      </section>
      <div className="research-strip">
        <span>
          <Microscope size={20} /> HANDCRAFTED FEATURES
        </span>
        <b>GLCM</b>
        <span className="strip-star">✳</span>
        <b>ENTROPY</b>
        <span className="strip-star">✳</span>
        <b>RGB</b>
        <span className="strip-star">✳</span>
        <b>DCT</b>
        <span className="strip-star">✳</span>
        <b>RESIDUAL</b>
      </div>
      <section className="tools-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">THE WORKBENCH</p>
            <h2>Mulai penelusuranmu.</h2>
          </div>
          <span className="mono-label">03 TOOLS / ONE WORKSPACE</span>
        </div>
        <div className="tool-grid">
          {tools.map((tool) => (
            <Link
              href={tool.href}
              className={`tool-card ${tool.color}`}
              key={tool.number}
            >
              <div className="tool-top">
                <span className="tool-number">{tool.number}</span>
                <tool.icon size={30} strokeWidth={1.7} />
              </div>
              <h3>{tool.title}</h3>
              <p>{tool.text}</p>
              <span className="tool-link">
                Buka workspace <ArrowUpRight size={24} />
              </span>
            </Link>
          ))}
        </div>
      </section>
      <section className="overview-bottom">
        <div className="research-card">
          <span className="tag">RESEARCH IN PROGRESS</span>
          <h2>
            Kompresi punya pola.
            <br />
            Keaslian butuh konteks.
          </h2>
          <p>
            TracePix membandingkan fitur statistik dengan SVM, KNN, dan Random
            Forest. Dataset WhatsApp asli masih perlu dikumpulkan; hasil
            simulasi hanya untuk menguji alur aplikasi.
          </p>
          <Link className="text-link" href="/performance">
            Lihat hasil eksperimen <ArrowUpRight size={20} />
          </Link>
        </div>
        <div className="system-card">
          <div className="section-heading">
            <h3>System check</h3>
            <span className="status-dot" />
          </div>
          <dl>
            <div>
              <dt>BACKEND</dt>
              <dd>{status.backend}</dd>
            </div>
            <div>
              <dt>MODEL TERSEDIA</dt>
              <dd>{status.models}</dd>
            </div>
            <div>
              <dt>DATASET MODE</dt>
              <dd>{status.mode}</dd>
            </div>
          </dl>
          <Link href="/dataset" className="text-link">
            Jelajahi dataset <MoveRight size={20} />
          </Link>
        </div>
      </section>
      <footer className="overview-footer">
        <span>TRACEPIX / EVERY IMAGE LEAVES A TRACE.</span>
        <p>
          Hasil analisis merupakan skrining karakteristik kompresi, bukan bukti
          mutlak asal atau keaslian isi citra.
        </p>
      </footer>
    </main>
  );
}
