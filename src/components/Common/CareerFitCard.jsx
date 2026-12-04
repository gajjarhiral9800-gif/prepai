import React from 'react';
import {
  Compass,
  Award,
  BookOpen,
  FileText,
  Sparkles,
  Briefcase,
  ArrowRight
} from 'lucide-react';

/**
 * Displays a student's Best-Fit Career Field computed from their
 * Assessment Performance, Study Hub activity, and Resume ATS/skills.
 */
function CareerFitCard({ careerFit, isAdminView = false, onNavigate }) {
  if (!careerFit || !careerFit.primary) {
    if (isAdminView) {
      return (
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.02)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
            borderRadius: '12px',
            padding: '1rem 1.25rem',
            marginBottom: '1.5rem',
            color: 'var(--text-muted)',
            fontSize: '0.86rem'
          }}
        >
          <strong style={{ color: '#e2e8f0' }}>Career Field Fit:</strong> Not enough practice, Study Hub, or resume activity recorded yet to determine a primary field.
        </div>
      );
    }

    return (
      <div
        className="admin-card"
        style={{
          marginBottom: '2rem',
          padding: '1.25rem 1.4rem',
          borderColor: 'rgba(99, 102, 241, 0.28)',
          background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.08), rgba(6, 182, 212, 0.05))'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem', flexWrap: 'wrap' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <Compass size={18} style={{ color: 'var(--cyan)' }} />
              <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#f8fafc' }}>
                Discover Your Best-Fit Career Field
              </h3>
            </div>
            <p style={{ margin: 0, fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Complete a Quiz, Mock Interview, Study Hub guide, or Resume ATS scan—PrepAI will analyze your strengths and recommend which field suits you best.
            </p>
          </div>
          {onNavigate && (
            <button
              type="button"
              className="btn-secondary"
              onClick={() => onNavigate('quiz')}
              style={{ fontSize: '0.82rem', padding: '0.5rem 0.9rem', whiteSpace: 'nowrap' }}
            >
              Take First Quiz <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    );
  }

  const { primary, runnerUp, summary, nextStepTip } = careerFit;

  return (
    <div
      className="admin-card"
      style={{
        marginBottom: isAdminView ? '1.5rem' : '2rem',
        padding: isAdminView ? '1.15rem 1.25rem' : '1.4rem 1.5rem',
        borderColor: 'rgba(6, 182, 212, 0.3)',
        background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.09), rgba(6, 182, 212, 0.06))'
      }}
    >
      {/* Header Row */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.35rem' }}>
            <Compass size={19} style={{ color: '#22d3ee' }} />
            <span style={{ fontSize: '0.74rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#7dd3fc' }}>
              {isAdminView ? 'Student Career Field Fit' : 'Recommended Career Field for You'}
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h2 style={{ margin: 0, fontSize: isAdminView ? '1.15rem' : '1.3rem', color: '#f8fafc' }}>
              {primary.label}
            </h2>
            <span className={`domain-tag ${primary.tagClass || 'general'}`}>
              {primary.fitPercentage}% Fit Match
            </span>
          </div>
        </div>

        {runnerUp && (
          <div
            style={{
              fontSize: '0.78rem',
              color: '#cbd5e1',
              background: 'rgba(255, 255, 255, 0.04)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              padding: '0.4rem 0.75rem',
              borderRadius: '8px'
            }}
          >
            Also strong in: <strong style={{ color: '#f8fafc' }}>{runnerUp.label}</strong> ({runnerUp.fitPercentage}%)
          </div>
        )}
      </div>

      {/* Personalized Explanation */}
      <p style={{ margin: '0 0 0.9rem', fontSize: '0.9rem', color: '#e2e8f0', lineHeight: 1.5 }}>
        {summary}
      </p>

      {/* Suggested Roles */}
      {Array.isArray(primary.roles) && primary.roles.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            <Briefcase size={13} /> Target Roles:
          </span>
          {primary.roles.map((role) => (
            <span
              key={role}
              style={{
                fontSize: '0.76rem',
                fontWeight: 600,
                padding: '0.22rem 0.65rem',
                borderRadius: '999px',
                background: 'rgba(99, 102, 241, 0.16)',
                border: '1px solid rgba(99, 102, 241, 0.35)',
                color: '#c7d2fe'
              }}
            >
              {role}
            </span>
          ))}
        </div>
      )}

      {/* 3-Pillar Evidence Breakdown */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: '0.75rem', marginBottom: nextStepTip ? '0.9rem' : 0 }}>
        <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.74rem', color: '#7dd3fc', fontWeight: 600, marginBottom: '0.25rem' }}>
            <Award size={13} /> Performance
          </div>
          <div style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>{primary.evidence?.performance}</div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.74rem', color: '#c4b5fd', fontWeight: 600, marginBottom: '0.25rem' }}>
            <BookOpen size={13} /> What You Studied
          </div>
          <div style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>{primary.evidence?.study}</div>
        </div>

        <div style={{ background: 'rgba(15, 23, 42, 0.55)', padding: '0.75rem 0.9rem', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.74rem', color: '#f472b6', fontWeight: 600, marginBottom: '0.25rem' }}>
            <FileText size={13} /> Resume Alignment
          </div>
          <div style={{ fontSize: '0.82rem', color: '#e2e8f0' }}>{primary.evidence?.resume}</div>
        </div>
      </div>

      {/* Actionable Tip */}
      {nextStepTip && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.5rem',
            fontSize: '0.82rem',
            color: '#cbd5e1',
            paddingTop: '0.7rem',
            borderTop: '1px solid rgba(255, 255, 255, 0.08)'
          }}
        >
          <Sparkles size={14} style={{ color: '#fbbf24', flexShrink: 0 }} />
          <span>{nextStepTip}</span>
        </div>
      )}
    </div>
  );
}

export default CareerFitCard;
