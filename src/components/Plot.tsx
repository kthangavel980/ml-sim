import { useEffect, useRef } from 'react';
import Plotly from 'plotly.js-basic-dist-min';

interface Props {
  data: any[];
  layout?: Record<string, any>;
  height?: number;
}

/** Thin wrapper around Plotly.react so charts update in place when props change. */
export default function Plot({ data, layout = {}, height = 360 }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;
    Plotly.react(
      ref.current,
      data as any,
      {
        height,
        margin: { l: 50, r: 20, t: 30, b: 45 },
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(0,0,0,0)',
        font: { family: 'Inter, system-ui, sans-serif', size: 12, color: '#334155' },
        legend: { orientation: 'h', y: -0.2 },
        xaxis: { gridcolor: '#e2e8f0', zeroline: false },
        yaxis: { gridcolor: '#e2e8f0', zeroline: false },
        ...layout,
      },
      { displayModeBar: false, responsive: true },
    );
  }, [data, layout, height]);

  useEffect(() => {
    const el = ref.current;
    return () => {
      if (el) Plotly.purge(el);
    };
  }, []);

  return <div ref={ref} className="plot" />;
}
