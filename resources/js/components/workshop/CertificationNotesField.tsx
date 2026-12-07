import React, { useState, useMemo } from 'react';
import { Textarea } from '../ui/textarea';
import { Tag, X } from 'lucide-react';

interface CertificationNotesFieldProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  placeholder?: string;
  rows?: number;
}

const TAG_LINE_REGEX = /^\[Tags:\s*([^\]]*)\]\s*\n?/;

function parseCertificationNotes(raw: string): { tags: string[]; text: string } {
  if (!raw) return { tags: [], text: '' };
  const match = raw.match(TAG_LINE_REGEX);
  if (!match) return { tags: [], text: raw };
  const tags = match[1]
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean);
  const text = raw.slice(match[0].length);
  return { tags, text };
}

function serializeCertificationNotes(tags: string[], text: string): string {
  const cleanTags = tags.map((t) => t.trim()).filter(Boolean);
  if (cleanTags.length === 0) return text;
  const tagHeader = `[Tags: ${cleanTags.join(', ')}]`;
  return text ? `${tagHeader}\n${text}` : tagHeader;
}

export const CertificationNotesField: React.FC<CertificationNotesFieldProps> = ({
  value,
  onChange,
  disabled = false,
  placeholder = 'Tuliskan detail sertifikasi, spesialisasi keahlian, atau catatan keterangan...',
  rows = 3,
}) => {
  const [tagInput, setTagInput] = useState('');

  const { tags, text } = useMemo(() => parseCertificationNotes(value), [value]);

  const addTag = (rawTag: string) => {
    const normalized = rawTag
      .trim()
      .toLowerCase()
      .replace(/^#+/, '')
      .replace(/\s+/g, '-');
    if (!normalized) return;
    if (tags.includes(normalized)) {
      setTagInput('');
      return;
    }
    const nextTags = [...tags, normalized];
    onChange(serializeCertificationNotes(nextTags, text));
    setTagInput('');
  };

  const removeTag = (tagToRemove: string) => {
    const nextTags = tags.filter((t) => t !== tagToRemove);
    onChange(serializeCertificationNotes(nextTags, text));
  };

  const handleTagKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addTag(tagInput);
    } else if (e.key === 'Backspace' && !tagInput && tags.length > 0) {
      e.preventDefault();
      removeTag(tags[tags.length - 1]);
    }
  };

  const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onChange(serializeCertificationNotes(tags, e.target.value));
  };

  return (
    <div className="space-y-2">
      {/* GitHub-style Topic Tags Input */}
      <div className="rounded-lg border border-stone-200 bg-white px-2.5 py-2 focus-within:ring-2 focus-within:ring-ring focus-within:border-ring transition-shadow">
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 rounded-full bg-flush-orange-50 text-flush-orange-700 border border-flush-orange-200 px-2.5 py-0.5 text-xs font-medium"
            >
              <Tag className="w-3 h-3 shrink-0" strokeWidth={1.75} />
              <span>{tag}</span>
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeTag(tag)}
                  className="ml-0.5 rounded-full p-0.5 hover:bg-flush-orange-200/60 text-flush-orange-700 transition-colors"
                  aria-label={`Hapus tag ${tag}`}
                >
                  <X className="w-3 h-3" strokeWidth={2} />
                </button>
              )}
            </span>
          ))}
          <input
            type="text"
            value={tagInput}
            disabled={disabled}
            onChange={(e) => setTagInput(e.target.value)}
            onKeyDown={handleTagKeyDown}
            onBlur={() => {
              if (tagInput.trim()) addTag(tagInput);
            }}
            placeholder={tags.length === 0 ? 'Tambah tag topik (cth: ac-mobil, obd2) — tekan Enter' : 'Tambah tag...'}
            className="flex-1 min-w-[140px] bg-transparent text-xs text-foreground placeholder:text-muted-foreground focus:outline-none py-0.5"
          />
        </div>
      </div>

      {/* Detailed Notes Textarea */}
      <Textarea
        rows={rows}
        value={text}
        disabled={disabled}
        onChange={handleTextChange}
        placeholder={placeholder}
        className="text-xs resize-none"
      />
    </div>
  );
};
