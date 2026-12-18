import { useState } from 'react';
import { Sparkles, RefreshCw, Target, Lightbulb, ChevronDown, ChevronUp, ArrowRight } from 'lucide-react';
import ErrorMessage from './ErrorMessage';

export default function AISuggestionsPanel({
  suggestions,
  loading,
  error,
  onRefresh,
  onSelectTask,
}) {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <section className="card ai-panel" aria-label="AI productivity suggestions">
      <div className="ai-panel-head">
        <div className="ai-panel-title-wrap">
          <span className="ai-badge-icon" aria-hidden="true">
            <Sparkles size={17} />
          </span>
          <div>
            <div className="ai-title-row">
              <h2>AI Productivity Assistant</h2>
              {suggestions?.source && (
                <span className="badge ai">
                  {suggestions.source === 'gemini' ? 'Gemini AI' : 'Mock AI'}
                </span>
              )}
            </div>
            <p className="muted">
              Personalized focus recommendations and productivity tips based on your tasks
            </p>
          </div>
        </div>

        <div className="ai-panel-actions">
          <button
            type="button"
            className="btn small"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh AI suggestions"
          >
            <RefreshCw size={14} className={loading ? 'spin-icon' : ''} />
            <span>{loading ? 'Analyzing...' : 'Refresh'}</span>
          </button>
          <button
            type="button"
            className="btn small ghost"
            onClick={() => setCollapsed((c) => !c)}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronDown size={16} /> : <ChevronUp size={16} />}
          </button>
        </div>
      </div>

      {!collapsed && (
        <div className="ai-panel-body">
          <ErrorMessage message={error} />

          {loading && !suggestions ? (
            <div className="ai-loading-state">
              <span className="spinner" aria-hidden="true" />
              <span>Analyzing your task priorities and deadlines...</span>
            </div>
          ) : suggestions ? (
            <>
              <p className="ai-summary">{suggestions.summary}</p>

              <div className="ai-columns">
                <div className="ai-col">
                  <h3>
                    <Target size={15} />
                    <span>Recommended Focus</span>
                  </h3>
                  {suggestions.focusTasks?.length > 0 ? (
                    <ul className="ai-focus-list">
                      {suggestions.focusTasks.map((item) => (
                        <li key={item.taskId || item.title}>
                          <button
                            type="button"
                            className="ai-focus-item"
                            onClick={() => onSelectTask(item.taskId)}
                          >
                            <div className="ai-focus-top">
                              <span className="ai-focus-title">{item.title}</span>
                              <span className={`badge ${item.priority}`}>{item.priority}</span>
                            </div>
                            <div className="ai-focus-meta">
                              <span className="muted">{item.reason}</span>
                              <ArrowRight size={14} className="ai-focus-arrow" />
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="muted">No active tasks to prioritize right now.</p>
                  )}
                </div>

                <div className="ai-col">
                  <h3>
                    <Lightbulb size={15} />
                    <span>Actionable Tips</span>
                  </h3>
                  <ul className="ai-tips-list">
                    {suggestions.tips?.map((tip, idx) => (
                      <li key={idx}>{tip}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </>
          ) : null}
        </div>
      )}
    </section>
  );
}
