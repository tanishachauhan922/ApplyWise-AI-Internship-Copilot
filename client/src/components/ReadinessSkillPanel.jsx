import React, { useState } from 'react';
import { CheckCircle, AlertTriangle, Plus, Trash2, X } from 'lucide-react';
import { getApiErrorMessage } from '../api/client';

const VARIANT_STYLES = {
  emerald: {
    Icon: CheckCircle,
    iconClass: 'text-emerald-600',
    headerClass: 'text-emerald-800',
    chipClass: 'text-emerald-800 border-emerald-200',
    prefix: '✓',
  },
  amber: {
    Icon: AlertTriangle,
    iconClass: 'text-amber-600',
    headerClass: 'text-amber-800',
    chipClass: 'text-amber-800 border-amber-200',
    prefix: '•',
  },
};

export const ReadinessSkillPanel = ({
  title,
  type,
  skills = [],
  emptyText,
  variant = 'emerald',
  onAddSkill,
  onRemoveSkill,
  pendingKey,
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [inputValue, setInputValue] = useState('');
  const [localError, setLocalError] = useState('');

  const styles = VARIANT_STYLES[variant] || VARIANT_STYLES.emerald;
  const HeaderIcon = styles.Icon;
  const isSubmittingAdd = pendingKey === `${type}:add`;

  const handleOpenAdd = () => {
    setLocalError('');
    setInputValue('');
    setIsAdding(true);
  };

  const handleCancelAdd = () => {
    setLocalError('');
    setInputValue('');
    setIsAdding(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();

    if (!trimmed) {
      setLocalError('Please enter a skill name.');
      return;
    }
    if (trimmed.length > 80) {
      setLocalError('Skill name must be 80 characters or fewer.');
      return;
    }
    if (skills.some((item) => item.toLowerCase() === trimmed.toLowerCase())) {
      setLocalError(`"${trimmed}" is already in ${title}.`);
      return;
    }

    setLocalError('');
    try {
      await onAddSkill(type, trimmed);
      setInputValue('');
      setIsAdding(false);
    } catch (err) {
      setLocalError(getApiErrorMessage(err, 'Failed to add skill.'));
    }
  };

  const handleDelete = async (skill) => {
    setLocalError('');
    try {
      await onRemoveSkill(type, skill);
    } catch (err) {
      setLocalError(getApiErrorMessage(err, 'Failed to remove skill.'));
    }
  };

  return (
    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2.5">
          <span
            className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1 ${styles.headerClass}`}
          >
            <HeaderIcon className={`w-3.5 h-3.5 ${styles.iconClass}`} />
            {title} ({skills.length})
          </span>

          {!isAdding && (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-100/70 text-[11px] font-medium text-slate-700 transition"
            >
              <Plus className="w-3 h-3" />
              <span>Add Skill</span>
            </button>
          )}
        </div>

        {isAdding && (
          <form onSubmit={handleSubmit} className="mb-2.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={inputValue}
                onChange={(e) => {
                  setInputValue(e.target.value);
                  if (localError) setLocalError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') handleCancelAdd();
                }}
                placeholder="e.g. Docker, GraphQL"
                maxLength={80}
                autoFocus
                disabled={isSubmittingAdd}
                className="flex-1 min-w-0 px-2.5 py-1 bg-white border border-slate-300 rounded-md text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-900 focus:ring-1 focus:ring-slate-900 disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={isSubmittingAdd}
                className="px-2.5 py-1 rounded-md bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-[11px] font-medium transition shrink-0"
              >
                {isSubmittingAdd ? 'Saving...' : 'Add'}
              </button>
              <button
                type="button"
                onClick={handleCancelAdd}
                disabled={isSubmittingAdd}
                aria-label="Cancel adding skill"
                className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        {localError && (
          <p className="text-[11px] text-rose-600 mb-2 font-medium">{localError}</p>
        )}

        {skills.length > 0 ? (
          <div className="flex flex-wrap gap-1.5 max-h-28 overflow-y-auto pr-0.5">
            {skills.map((skill) => {
              const isRemoving = pendingKey === `${type}:remove:${skill.toLowerCase()}`;
              return (
                <span
                  key={skill}
                  className={`inline-flex items-center gap-1 text-[10px] font-medium pl-2 pr-1 py-0.5 rounded bg-white border ${styles.chipClass}`}
                >
                  <span>
                    {styles.prefix} {skill}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(skill)}
                    disabled={isRemoving}
                    aria-label={`Delete ${skill}`}
                    title={`Remove ${skill}`}
                    className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-40 transition"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </span>
              );
            })}
          </div>
        ) : (
          <p className="text-[11px] text-slate-500">{emptyText}</p>
        )}
      </div>
    </div>
  );
};

export default ReadinessSkillPanel;
