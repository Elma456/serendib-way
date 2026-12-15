// Banner used at the top of the inner pages: contour lines and a dotted travel route
export default function PageHero({ eyebrow, title, subtitle, stats, children }) {
  return (
    <header className="cd-hero">
      <svg className="cd-hero__map" viewBox="0 0 600 220" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
        <g className="cd-hero__contours">
          <path d="M360 -20c-60 50-20 90-80 130s-40 100 10 140" />
          <path d="M420 -20c-70 60-15 95-75 140s-30 90 15 120" />
          <path d="M490 -20c-80 70-5 100-65 150s-20 80 25 110" />
          <ellipse cx="500" cy="90" rx="74" ry="46" />
          <ellipse cx="502" cy="88" rx="48" ry="28" />
          <ellipse cx="504" cy="86" rx="22" ry="12" />
        </g>
        <path className="cd-hero__route" d="M250 190C300 130 350 200 390 130S470 150 500 86" />
        {[[250, 190], [390, 130], [500, 86]].map(([x, y]) => (
          <g key={x} transform={`translate(${x} ${y})`}>
            <path className="cd-hero__pin" d="M0 0C-4-8-11-11-11-19a11 11 0 1 1 22 0C11-11 4-8 0 0Z" />
            <circle cy="-19" r="4" fill="#fff" />
          </g>
        ))}
      </svg>

      <div className="cd-wrap cd-hero__inner">
        <div>
          {eyebrow && <p className="cd-hero__eyebrow">{eyebrow}</p>}
          <h1>{title}</h1>
          {subtitle && <p className="cd-hero__sub">{subtitle}</p>}
          {children && <div className="cd-hero__actions">{children}</div>}
        </div>

        {stats && (
          <dl className="cd-hero__stats">
            {stats.map((s) => (
              <div key={s.label}>
                <dt>{s.label}</dt>
                <dd>{s.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </header>
  );
}
