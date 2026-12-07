import { formatINR, formatShortINR } from '../utils/finance';

export function SplitDonutChart({ snapshot }) {
  const { netSalary, bucketTotals, targets } = snapshot;
  const totalActual =
    bucketTotals.needs + bucketTotals.wants + bucketTotals.savings || 1;

  const segments = [
    {
      key: 'needs',
      label: 'EMI, Loan, Rent & Shopping',
      actual: bucketTotals.needs,
      target: targets.needs,
      color: '#0f765b',
    },
    {
      key: 'wants',
      label: 'Personal: Food, Tea & Petrol',
      actual: bucketTotals.wants,
      target: targets.wants,
      color: '#f59e0b',
    },
    {
      key: 'savings',
      label: 'Savings & Services',
      actual: bucketTotals.savings,
      target: targets.savings,
      color: '#2563eb',
    },
  ];

  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
      <div style={{ position: 'relative', width: 152, height: 152, flexShrink: 0 }}>
        <svg viewBox="0 0 152 152" width="152" height="152">
          <circle
            cx="76"
            cy="76"
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="16"
          />
          {segments.map((seg) => {
            const fraction = seg.actual / totalActual;
            const dash = fraction * circumference;
            const offset = -cumulative * circumference;
            cumulative += fraction;
            return (
              <circle
                key={seg.key}
                cx="76"
                cy="76"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="16"
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                transform="rotate(-90 76 76)"
                style={{ transition: 'stroke-dasharray 0.35s ease' }}
              />
            );
          })}
        </svg>
        <div
          style={{
            position: 'absolute',
            inset: 0,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)', fontWeight: 700 }}>
            NET SALARY
          </span>
          <span className="mono" style={{ fontSize: '0.96rem', fontWeight: 800 }}>
            {formatShortINR(netSalary)}
          </span>
        </div>
      </div>

      <div style={{ flex: 1, minWidth: 210, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {segments.map((seg) => {
          const pctOfTarget =
            seg.target > 0 ? Math.min(130, Math.round((seg.actual / seg.target) * 100)) : 0;
          const over = seg.key !== 'savings' && seg.actual > seg.target;
          return (
            <div key={seg.key}>
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: '0.82rem',
                  marginBottom: 4,
                  gap: 8,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 700 }}>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 3,
                      background: seg.color,
                      display: 'inline-block',
                    }}
                  />
                  {seg.label}
                </span>
                <span className="mono" style={{ fontWeight: 700 }}>
                  {formatINR(seg.actual)}{' '}
                  <span style={{ color: 'var(--text-muted)', fontWeight: 500 }}>
                    / {formatINR(seg.target)}
                  </span>
                </span>
              </div>
              <div className="progress-track">
                <div
                  className="progress-fill"
                  style={{
                    width: `${Math.min(100, pctOfTarget)}%`,
                    background: over ? 'var(--brand-red)' : seg.color,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function SalaryWaterfallBar({ snapshot }) {
  const {
    netSalary,
    groupTotals,
    totalRechargesMonthly,
    totalAssetMonthlySave,
    totalPlannedSavings,
    monthlyVariablePool,
  } = snapshot;

  const base = netSalary > 0 ? netSalary : 1;
  const slices = [
    { label: 'EMIs & House Loan', value: groupTotals.emi, color: '#ef4444' },
    { label: 'House Rent', value: groupTotals.rent || 0, color: '#10b981' },
    { label: 'House & Bills', value: groupTotals.house, color: '#0f765b' },
    {
      label: 'Shopping & Other',
      value: groupTotals.shopping + groupTotals.travel + groupTotals.food + groupTotals.other,
      color: '#14b8a6',
    },
    { label: 'Recharges', value: totalRechargesMonthly, color: '#8b5cf6' },
    { label: 'Bike/Car Sinking Fund', value: totalAssetMonthlySave, color: '#f59e0b' },
    { label: 'Core Savings & SIP', value: totalPlannedSavings, color: '#2563eb' },
    { label: 'Daily Spend Pool', value: monthlyVariablePool, color: '#10b981' },
  ].filter((s) => s.value > 0);

  if (netSalary <= 0) {
    return (
      <div
        style={{
          padding: 18,
          borderRadius: 12,
          background: 'var(--bg-surface-muted)',
          border: '1px dashed var(--border-strong)',
          textAlign: 'center',
          fontSize: '0.85rem',
          color: 'var(--text-muted)',
        }}
      >
        Enter your monthly salary above to see your automatic salary breakdown.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="waterfall-bar" title="Salary Rupee Flow">
        {slices.map((s) => {
          const pct = Math.max(1.5, (s.value / base) * 100);
          return (
            <div
              key={s.label}
              className="waterfall-seg"
              style={{ width: `${pct}%`, background: s.color }}
              title={`${s.label}: ${formatINR(s.value)} (${Math.round((s.value / base) * 100)}%)`}
            />
          );
        })}
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))',
          gap: 10,
        }}
      >
        {slices.map((s) => (
          <div
            key={s.label}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 10px',
              borderRadius: 10,
              background: 'var(--bg-surface-muted)',
              border: '1px solid var(--border-subtle)',
              fontSize: '0.8rem',
            }}
          >
            <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
              <span
                style={{
                  width: 9,
                  height: 9,
                  borderRadius: 99,
                  background: s.color,
                  flexShrink: 0,
                }}
              />
              {s.label}
            </span>
            <span className="mono" style={{ fontWeight: 700 }}>
              {formatINR(s.value)}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function DailySpendBarChart({ dailyTrend, activeDailyLimit }) {
  const maxVal = Math.max(
    activeDailyLimit * 1.25,
    ...dailyTrend.map((d) => d.spent),
    100
  );
  const limitY = 120 - Math.min(115, (activeDailyLimit / maxVal) * 110);

  return (
    <div style={{ width: '100%' }}>
      <svg viewBox="0 0 560 155" style={{ width: '100%', height: 'auto', overflow: 'visible' }}>
        {/* Baseline */}
        <line
          x1="12"
          y1="122"
          x2="548"
          y2="122"
          stroke="var(--border-strong)"
          strokeWidth="1"
        />

        {/* Daily Limit Dashed Line */}
        {activeDailyLimit > 0 && (
          <>
            <line
              x1="12"
              y1={limitY}
              x2="548"
              y2={limitY}
              stroke="#ef4444"
              strokeWidth="1.5"
              strokeDasharray="5 4"
            />
            <text
              x="546"
              y={Math.max(12, limitY - 5)}
              textAnchor="end"
              fill="#ef4444"
              fontSize="10"
              fontWeight="700"
            >
              Daily Limit {formatINR(activeDailyLimit)}
            </text>
          </>
        )}

        {dailyTrend.map((d, idx) => {
          const barW = 24;
          const gap = (536 - barW * dailyTrend.length) / (dailyTrend.length - 1);
          const x = 12 + idx * (barW + gap);
          const h = d.spent > 0 ? Math.max(4, (d.spent / maxVal) * 110) : 2;
          const y = 122 - h;

          let fill = '#10b981';
          if (d.spent === 0) fill = 'var(--border-strong)';
          else if (d.overLimit) fill = '#ef4444';
          else if (d.spent >= activeDailyLimit * 0.8) fill = '#f59e0b';

          return (
            <g key={d.date}>
              <title>{`${d.label}: ${formatINR(d.spent)}${
                d.overLimit ? ' (Over Daily Limit!)' : ''
              }`}</title>
              <rect
                x={x}
                y={y}
                width={barW}
                height={h}
                rx="5"
                fill={fill}
                opacity={d.isToday ? 1 : 0.85}
                stroke={d.isToday ? 'var(--text-primary)' : 'none'}
                strokeWidth={d.isToday ? 1.5 : 0}
              />
              <text
                x={x + barW / 2}
                y="138"
                textAnchor="middle"
                fontSize="10"
                fontWeight={d.isToday ? '800' : '600'}
                fill={d.isToday ? 'var(--text-primary)' : 'var(--text-muted)'}
              >
                {d.isToday ? 'Today' : d.shortDay}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
