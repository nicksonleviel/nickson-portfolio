/** Daily page-view trend as a server-rendered SVG (no client JS). Colors come from tokens. */
export function DailyChart({ data }: { data: { date: string; views: number }[] }) {
  const W = 720;
  const H = 240;
  const pad = { l: 40, r: 12, t: 12, b: 28 };
  const max = Math.max(1, ...data.map((d) => d.views));
  const niceMax = Math.ceil(max / 10) * 10;
  const iw = W - pad.l - pad.r;
  const ih = H - pad.t - pad.b;
  const x = (i: number) => pad.l + (data.length <= 1 ? iw / 2 : (i / (data.length - 1)) * iw);
  const y = (v: number) => pad.t + ih - (v / niceMax) * ih;

  const line = data.map((d, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)} ${y(d.views).toFixed(1)}`).join(" ");
  const area = `${line} L${x(data.length - 1).toFixed(1)} ${pad.t + ih} L${x(0).toFixed(1)} ${pad.t + ih} Z`;
  const ticks = [0, niceMax / 2, niceMax];
  const labelIdx = [0, Math.floor((data.length - 1) / 2), data.length - 1];
  const short = (iso: string) => iso.slice(5).replace("-", "/");

  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Daily page views" className="h-auto w-full">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="stroke-border" strokeDasharray={t === 0 ? undefined : "2 4"} />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="fill-muted font-mono text-[10px]">
              {t}
            </text>
          </g>
        ))}
        <path d={area} className="fill-accent-soft" />
        <path d={line} fill="none" className="stroke-accent" strokeWidth="1.75" strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (
          <circle key={d.date} cx={x(i)} cy={y(d.views)} r={data.length > 14 ? 2 : 3} className="fill-background stroke-accent" strokeWidth="1.25">
            <title>{`${d.date}: ${d.views} views`}</title>
          </circle>
        ))}
        {labelIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} className="fill-muted font-mono text-[10px]">
            {short(data[i].date)}
          </text>
        ))}
      </svg>
      <details className="mt-3 text-[0.8125rem] text-muted">
        <summary className="cursor-pointer select-none py-1 hover:text-foreground">View data table</summary>
        <div className="scroll-thin mt-2 max-h-56 overflow-auto rounded-md border border-border">
          <table className="w-full text-left">
            <caption className="sr-only">Page views per day</caption>
            <thead className="sticky top-0 bg-surface text-xs uppercase tracking-wider">
              <tr>
                <th scope="col" className="px-3 py-2 font-medium">Date</th>
                <th scope="col" className="px-3 py-2 text-right font-medium">Views</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.date} className="border-t border-border">
                  <td className="px-3 py-1.5 font-mono text-xs">{d.date}</td>
                  <td className="px-3 py-1.5 text-right font-mono text-xs text-foreground">{d.views}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </figure>
  );
}
