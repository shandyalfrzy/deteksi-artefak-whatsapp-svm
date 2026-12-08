"use client";
import { useEffect, useState } from "react";
type Metric = {
  roc: { fpr: number[]; tpr: number[] };
  test_accuracy: number;
  test_f1: number;
};
export default function ResearchPlots() {
  const [metrics, setMetrics] = useState<Record<string, Metric>>({});
  const [studies, setStudies] = useState<
    Record<string, Record<string, Record<string, number>>>
  >({});
  useEffect(() => {
    const base =
      process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000/api/v1";
    fetch(`${base}/research/metrics`)
      .then((r) => r.json())
      .then((d) => setMetrics(d.data || {}))
      .catch(() => {});
    for (const kind of ["ablation", "robustness"])
      fetch(`${base}/research/${kind}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.data?.results)
            setStudies((s) => ({ ...s, [kind]: d.data.results }));
        })
        .catch(() => {});
  }, []);
  if (!Object.keys(metrics).length) return null;
  return (
    <section className="content">
      <h2>Kurva ROC pada test</h2>
      <div className="panel">
        <svg
          viewBox="0 0 400 240"
          style={{ maxHeight: 340, width: "100%" }}
          role="img"
          aria-label="Kurva ROC model, sumbu x false positive rate dan y true positive rate"
        >
          <line x1="40" x2="370" y1="200" y2="200" stroke="currentColor" />
          <line x1="40" x2="40" y1="20" y2="200" stroke="currentColor" />
          <line
            x1="40"
            y1="200"
            x2="370"
            y2="20"
            stroke="gray"
            strokeDasharray="4"
          />
          {Object.entries(metrics).map(([name, m], i) => (
            <polyline
              key={name}
              fill="none"
              stroke={["#f59e0b", "#3b82f6", "#22c55e"][i]}
              strokeWidth="2"
              points={m.roc.fpr
                .map((v, j) => `${40 + v * 330},${200 - m.roc.tpr[j] * 180}`)
                .join(" ")}
            />
          ))}
          <text x="100" y="230" fill="currentColor" fontSize="12">
            False positive rate (0–1)
          </text>
          <text x="45" y="15" fill="currentColor" fontSize="12">
            True positive rate (0–1)
          </text>
        </svg>
        <p>SVM kuning · KNN biru · Random Forest hijau</p>
      </div>
      <div className="gridcards">
        {Object.entries(studies).map(([name, rows]) => (
          <article className="panel" key={name}>
            <h2>{name}</h2>
            <table>
              <thead>
                <tr>
                  <th>Eksperimen</th>
                  <th>
                    {name === "ablation"
                      ? "Akurasi test"
                      : "Positive rate JPEG kontrol"}
                  </th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(rows).map(([label, values]) => (
                  <tr key={label}>
                    <td>{label}</td>
                    <td>
                      {(
                        (values.test_accuracy ??
                          values.positive_rate_on_non_whatsapp_jpeg) * 100
                      ).toFixed(2)}
                      %
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
        ))}
      </div>
    </section>
  );
}
