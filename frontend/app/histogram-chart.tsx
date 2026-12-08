"use client";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
} from "recharts";
export default function HistogramChart({
  histogram,
}: {
  histogram: Record<string, number[]>;
}) {
  const data = histogram.r.map((_, i) => ({
    intensity: Math.round((i * 256) / histogram.r.length),
    r: histogram.r[i],
    g: histogram.g[i],
    b: histogram.b[i],
  }));
  return (
    <div style={{ height: 280, width: "100%" }}>
      <ResponsiveContainer>
        <LineChart data={data}>
          <XAxis
            dataKey="intensity"
            label={{
              value: "Intensitas",
              position: "insideBottomRight",
              offset: -5,
            }}
          />
          <YAxis />
          <Tooltip />
          <Legend />
          {(["r", "g", "b"] as const).map((key, i) => (
            <Line
              key={key}
              dataKey={key}
              stroke={["#ef4444", "#22c55e", "#3b82f6"][i]}
              dot={false}
              isAnimationActive={false}
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
