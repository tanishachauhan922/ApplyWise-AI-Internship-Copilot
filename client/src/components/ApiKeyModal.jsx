import React, { useState } from 'react';
import { Key, CheckCircle2, ExternalLink } from 'lucide-react';
import Modal from './Modal';
import { useApiKey } from '../context/ApiKeyContext';

export const ApiKeyModal = ({ isOpen, onClose }) => {
  const { geminiKey, saveKey, removeKey } = useApiKey();
  const [inputVal, setInputVal] = useState(geminiKey);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    saveKey(inputVal);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 700);
  };

  const handleClear = () => {
    removeKey();
    setInputVal('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Gemini API Settings">
      <form onSubmit={handleSave} className="space-y-4">
        <p className="text-xs text-slate-500 leading-relaxed">
          ApplyWise uses the Google Gemini API to analyze job descriptions and generate tailored interview prep. You can save your key here or add it to <code>server/.env</code>.
        </p>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1.5">
            API Key
          </label>
          <div className="relative">
            <input
              type="password"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-slate-800 focus:ring-1 focus:ring-slate-800"
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Need a key? Get a free one at{' '}
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-blue-600 hover:underline font-medium inline-flex items-center gap-0.5"
            >
              Google AI Studio <ExternalLink className="w-3 h-3" />
            </a>
          </p>
        </div>

        {savedSuccess && (
          <div className="flex items-center gap-1.5 text-emerald-600 text-xs font-medium py-1">
            <CheckCircle2 className="w-4 h-4" />
            Key saved successfully
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-slate-100">
          {geminiKey ? (
            <button
              type="button"
              onClick={handleClear}
              className="text-xs text-rose-600 hover:text-rose-700 font-medium"
            >
              Remove key
            </button>
          ) : (
            <span />
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition shadow-sm"
            >
              Save
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
};

export default ApiKeyModal;
