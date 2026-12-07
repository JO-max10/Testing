import { formatINR } from '../utils/finance';
import { Icon } from './Icons';

export function CongratsModal({ data, onClose }) {
  if (!data) return null;

  return (
    <div className="modal-backdrop" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="modal-card congrats-modal-card"
        onClick={(e) => e.stopPropagation()}
        style={{ textAlign: 'center', maxWidth: 440 }}
      >
        <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <Icon name="close" size={16} />
          </button>
        </div>

        <div className="congrats-badge" aria-hidden="true">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
            <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
            <path d="M4 22h16" />
            <path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22" />
            <path d="M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22" />
            <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
          </svg>
        </div>

        <h2 style={{ margin: '12px 0 4px', fontSize: '1.28rem', fontWeight: 800 }}>
          Congratulations!
        </h2>
        <p style={{ margin: '0 0 14px', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
          {data.subtitle ||
            'You decreased your expenses and saved extra money this month!'}
        </p>

        {data.extraDelta > 0 && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 12,
              background: 'var(--brand-emerald-soft)',
              border: '1px solid rgba(16, 185, 129, 0.35)',
              color: 'var(--brand-primary)',
              fontWeight: 800,
              fontSize: '0.94rem',
              marginBottom: 14,
            }}
          >
            +{formatINR(data.extraDelta)} Extra Money Saved!
          </div>
        )}

        <div
          style={{
            padding: 14,
            borderRadius: 14,
            background: 'var(--bg-surface-muted)',
            border: '1px solid var(--border-subtle)',
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            textAlign: 'left',
            marginBottom: 16,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Fixed Monthly Savings</span>
            <strong className="mono">{formatINR(data.lockedSavings)}</strong>
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.84rem' }}>
            <span style={{ color: 'var(--text-secondary)' }}>Extra Saved From Expenses</span>
            <strong className="mono" style={{ color: 'var(--brand-primary)' }}>
              +{formatINR(data.savedFromExpenses)}
            </strong>
          </div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              fontSize: '0.98rem',
              paddingTop: 8,
              borderTop: '1px solid var(--border-subtle)',
            }}
          >
            <strong style={{ color: 'var(--text-primary)' }}>Total Saved This Month</strong>
            <strong className="mono" style={{ color: 'var(--brand-primary)', fontSize: '1.1rem' }}>
              {formatINR(data.totalMonthlySaved)}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%' }}
          onClick={onClose}
        >
          Awesome, Keep Saving!
        </button>
      </div>
    </div>
  );
}
