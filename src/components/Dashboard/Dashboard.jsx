import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import CareerFitCard from '../Common/CareerFitCard';
import { 
  Trophy, 
  MessageSquare, 
  FileText, 
  Award, 
  Flame, 
  Sparkles, 
  ArrowRight,
  Clock,
  CheckCircle2,
  BookOpen,
  TrendingUp,
  Megaphone,
  Target,
  X
} from 'lucide-react';

function Dashboard({ setActiveTab }) {
  const { user, apiFetch } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dismissedAnnIds, setDismissedAnnIds] = useState([]);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await apiFetch('/api/user/dashboard');
        setData(res);
      } catch (err) {
        console.error('Failed to fetch dashboard:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const metrics = data?.metrics || {
    totalInterviews: 0,
    totalQuizzes: 0,
    totalResumes: 0,
    totalStarStories: 0,
    avgInterviewScore: 0,
    avgQuizScore: 0,
    practiceStreakDays: 0
  };
  const weeklyActivity = data?.weeklyActivity || [];
  const todayCompleted = weeklyActivity.some((day) => day.isToday && day.active);
  const roadmap = data?.roadmap || [];
  const careerFit = data?.careerFit || null;
  const announcements = (data?.announcements || []).filter(
    (a) => !dismissedAnnIds.includes(a.id || a._id)
  );

  return (
    <div className="dashboard-container">
      {/* Admin Announcements Banner */}
      {announcements.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginBottom: '1.25rem' }}>
          {announcements.map((ann) => {
            const annId = ann.id || ann._id;
            const badgeStyle =
              ann.type === 'important'
                ? { bg: 'rgba(239, 68, 68, 0.14)', border: 'rgba(239, 68, 68, 0.35)', color: '#fca5a5', label: 'IMPORTANT' }
                : ann.type === 'event'
                  ? { bg: 'rgba(245, 158, 11, 0.14)', border: 'rgba(245, 158, 11, 0.35)', color: '#fcd34d', label: 'EVENT' }
                  : { bg: 'rgba(56, 189, 248, 0.12)', border: 'rgba(56, 189, 248, 0.35)', color: '#7dd3fc', label: 'NOTICE' };
            return (
              <div
                key={annId}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: '1rem',
                  padding: '0.9rem 1.15rem',
                  borderRadius: '12px',
                  background: badgeStyle.bg,
                  border: `1px solid ${badgeStyle.border}`
                }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem' }}>
                  <Megaphone size={18} style={{ color: badgeStyle.color, marginTop: '2px', flexShrink: 0 }} />
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.2rem' }}>
                      <span style={{ fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.04em', color: badgeStyle.color }}>
                        {badgeStyle.label}
                      </span>
                      <strong style={{ color: '#f8fafc', fontSize: '0.95rem' }}>{ann.title}</strong>
                      {ann.createdAt && (
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          • {new Date(ann.createdAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p style={{ margin: 0, fontSize: '0.85rem', color: '#e2e8f0' }}>{ann.message}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDismissedAnnIds((prev) => [...prev, annId])}
                  style={{ background: 'transparent', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: '0.2rem' }}
                  title="Dismiss notice"
                >
                  <X size={16} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Welcome Banner */}
      <div className="welcome-banner">
        <div className="welcome-content">
          <div className="badge-pill">
            <Sparkles size={14} /> AI-Powered Interview Coach
          </div>
          <h1>Welcome back, {user?.name || 'PrepAI User'}! 👋</h1>
          <p>
            Track your progress, simulate realistic AI technical interviews, scan your resume for ATS optimization, and test your knowledge.
          </p>
        </div>
        <div className="streak-card" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <Flame size={32} className="flame-icon" />
            <div className="streak-info">
              <span className="streak-num">
                {metrics.practiceStreakDays} {metrics.practiceStreakDays === 1 ? 'Day' : 'Days'}
              </span>
              <span className="streak-label">Active Streak</span>
            </div>
          </div>

          {weeklyActivity.length > 0 && (
            <>
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }} title="Last 7 days activity">
                {weeklyActivity.map((day) => (
                  <div
                    key={day.date}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '0.2rem'
                    }}
                  >
                    <span
                      style={{
                        width: '22px',
                        height: '22px',
                        borderRadius: '6px',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        background: day.active
                          ? 'linear-gradient(135deg, #f59e0b, #ea580c)'
                          : 'rgba(255, 255, 255, 0.08)',
                        color: day.active ? '#fff' : '#64748b',
                        border: day.isToday ? '1px solid #fbbf24' : '1px solid transparent'
                      }}
                    >
                      {day.active ? '✓' : '·'}
                    </span>
                    <span style={{ fontSize: '0.62rem', color: day.isToday ? '#fbbf24' : '#94a3b8' }}>
                      {day.label}
                    </span>
                  </div>
                ))}
              </div>
              <span
                style={{
                  fontSize: '0.72rem',
                  color: todayCompleted ? '#34d399' : '#94a3b8',
                  maxWidth: '215px',
                  lineHeight: 1.35
                }}
              >
                {todayCompleted
                  ? "Today's activity completed!"
                  : 'Complete a mock interview, quiz, or study activity to update today'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Metrics Row */}
      <div className="metrics-grid">
        <div className="metric-card card-purple">
          <div className="metric-icon">
            <MessageSquare size={24} />
          </div>
          <div className="metric-details">
            <h3>{metrics.totalInterviews}</h3>
            <p>Mock Interviews</p>
          </div>
        </div>

        <div className="metric-card card-indigo">
          <div className="metric-icon">
            <Trophy size={24} />
          </div>
          <div className="metric-details">
            <h3>{metrics.avgInterviewScore}%</h3>
            <p>Avg Interview Score</p>
          </div>
        </div>

        <div className="metric-card card-cyan">
          <div className="metric-icon">
            <Award size={24} />
          </div>
          <div className="metric-details">
            <h3>{metrics.totalQuizzes}</h3>
            <p>Quizzes Completed</p>
          </div>
        </div>

        <div className="metric-card card-pink">
          <div className="metric-icon">
            <FileText size={24} />
          </div>
          <div className="metric-details">
            <h3>{metrics.totalResumes}</h3>
            <p>Resume ATS Scans</p>
          </div>
        </div>
      </div>

      {/* Recommended Career Field Based on Performance, Study Hub & Resume */}
      {!loading && (
        <CareerFitCard careerFit={careerFit} onNavigate={setActiveTab} />
      )}

      {/* Personalized Readiness Roadmap */}
      {!loading && roadmap.length > 0 && (
        <div style={{ marginBottom: '2rem' }}>
          <div className="section-header" style={{ marginBottom: '1rem' }}>
            <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Target size={20} style={{ color: 'var(--primary)' }} /> Personalized Readiness Roadmap
            </h2>
            <p>Recommended next steps tailored from your recent scores and ATS gaps</p>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
            {roadmap.map((item) => {
              const prioColor =
                item.priority === 'high'
                  ? '#f87171'
                  : item.priority === 'medium'
                    ? '#fbbf24'
                    : '#34d399';
              return (
                <div
                  key={item.id}
                  className="admin-card"
                  style={{
                    padding: '1.15rem 1.25rem',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '0.85rem'
                  }}
                >
                  <div>
                    <span
                      style={{
                        fontSize: '0.68rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        letterSpacing: '0.05em',
                        color: prioColor
                      }}
                    >
                      {item.priority} priority
                    </span>
                    <h3 style={{ fontSize: '1rem', margin: '0.3rem 0 0.4rem', color: '#f8fafc' }}>{item.title}</h3>
                    <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', margin: 0 }}>{item.reason}</p>
                  </div>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => setActiveTab(item.targetTab)}
                    style={{ alignSelf: 'flex-start', fontSize: '0.82rem', padding: '0.45rem 0.85rem' }}
                  >
                    {item.actionLabel} <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Quick Launchers Section */}
      <div className="section-header">
        <h2>Practice Suite Tools</h2>
        <p>Select a specialized AI module to start your preparation session</p>
      </div>

      <div className="tools-grid">
        {/* Mock Interview */}
        <div className="tool-card" onClick={() => setActiveTab('interview')}>
          <div className="tool-header">
            <div className="tool-icon icon-purple">
              <MessageSquare size={24} />
            </div>
            <span className="tool-badge">Popular</span>
          </div>
          <h3>AI Mock Interview Simulator</h3>
          <p>Practice realistic role-based technical questions with instant speech evaluation and STAR scoring.</p>
          <button className="tool-btn">
            Start Simulator <ArrowRight size={16} />
          </button>
        </div>

        {/* Quiz Generator */}
        <div className="tool-card" onClick={() => setActiveTab('quiz')}>
          <div className="tool-header">
            <div className="tool-icon icon-cyan">
              <Award size={24} />
            </div>
            <span className="tool-badge">Interactive</span>
          </div>
          <h3>AI Tech Quiz Generator</h3>
          <p>Generate timed technical multiple-choice quizzes on React, System Design, Algorithms, and Node.js.</p>
          <button className="tool-btn">
            Take a Quiz <ArrowRight size={16} />
          </button>
        </div>

        {/* Resume ATS Analyzer */}
        <div className="tool-card" onClick={() => setActiveTab('resume')}>
          <div className="tool-header">
            <div className="tool-icon icon-pink">
              <FileText size={24} />
            </div>
            <span className="tool-badge font-mono">ATS 90+</span>
          </div>
          <h3>Resume & ATS Match Scanner</h3>
          <p>Scan your resume text against target job descriptions to identify missing keywords and formatting gaps.</p>
          <button className="tool-btn">
            Analyze Resume <ArrowRight size={16} />
          </button>
        </div>

        {/* STAR Story Builder */}
        <div className="tool-card" onClick={() => setActiveTab('star')}>
          <div className="tool-header">
            <div className="tool-icon icon-amber">
              <Sparkles size={24} />
            </div>
            <span className="tool-badge">Behavioral</span>
          </div>
          <h3>STAR Method Story Polish</h3>
          <p>Transform raw experiences into compelling Situation-Task-Action-Result interview narratives.</p>
          <button className="tool-btn">
            Build Story <ArrowRight size={16} />
          </button>
        </div>

        {/* Study Hub & Resources */}
        <div className="tool-card" onClick={() => setActiveTab('study')}>
          <div className="tool-header">
            <div className="tool-icon icon-indigo" style={{ background: 'rgba(99, 102, 241, 0.15)', color: '#818cf8' }}>
              <BookOpen size={24} />
            </div>
            <span className="tool-badge" style={{ background: 'rgba(99, 102, 241, 0.2)', color: '#c7d2fe' }}>PDF Library</span>
          </div>
          <h3>Study Hub & Technical Cheatsheets</h3>
          <p>Access curated reference manuals, interview cheat sheets, and verified PDF guides for open study or download.</p>
          <button className="tool-btn">
            Open Study Hub <ArrowRight size={16} />
          </button>
        </div>

        {/* Peer Performance & Leaderboard Benchmark */}
        <div className="tool-card" onClick={() => setActiveTab('compare')} style={{ borderColor: 'rgba(99, 102, 241, 0.3)' }}>
          <div className="tool-header">
            <div className="tool-icon icon-cyan" style={{ background: 'rgba(6, 182, 212, 0.15)', color: '#22d3ee' }}>
              <TrendingUp size={24} />
            </div>
            <span className="tool-badge" style={{ background: 'rgba(6, 182, 212, 0.2)', color: '#67e8f9' }}>Leaderboard</span>
          </div>
          <h3>Performance & Peer Comparison</h3>
          <p>Compare your exam scores, quiz accuracy, and interview ratings against other candidates across PrepAI.</p>
          <button className="tool-btn">
            Compare Standings <ArrowRight size={16} />
          </button>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="section-header" style={{ marginTop: '2.5rem' }}>
        <h2>Recent Practice History</h2>
      </div>

      <div className="history-card">
        {data?.recentSessions && data.recentSessions.length > 0 ? (
          <div className="history-list">
            {data.recentSessions.map((sess) => (
              <div key={sess.id} className="history-item">
                <div className="history-info">
                  <div className="history-type-badge">
                    {sess.type === 'interview' && <MessageSquare size={16} />}
                    {sess.type === 'quiz' && <Award size={16} />}
                    {sess.type === 'resume' && <FileText size={16} />}
                    {sess.type === 'star' && <Sparkles size={16} />}
                    <span>{sess.type.toUpperCase()}</span>
                  </div>
                  <div>
                    <h4 className="history-title">{sess.title}</h4>
                    <span className="history-time">
                      <Clock size={12} /> {new Date(sess.timestamp).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="history-score">
                  <span className="score-num">{sess.score}%</span>
                  <span className="score-label">Score</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <CheckCircle2 size={40} className="empty-icon" />
            <p>No practice sessions saved yet. Start a Mock Interview or Quiz above!</p>
          </div>
        )}
      </div>
    </div>
  );
}

export default Dashboard;
