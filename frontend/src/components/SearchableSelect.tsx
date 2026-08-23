import { useEffect, useRef, useState } from 'react';

interface Props {
  value: string;
  onChange: (value: string) => void;
  options: string[];
  placeholder?: string;
}

export function SearchableSelect({ value, onChange, options, placeholder }: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filtered = options.filter((o) => o.toLowerCase().includes(search.toLowerCase()));

  function selectOption(option: string) {
    onChange(option);
    setOpen(false);
    setSearch('');
  }

  return (
    <div className="searchable-select" ref={wrapRef}>
      <input
        className="form-control"
        placeholder={placeholder}
        value={open ? search : value}
        onFocus={() => {
          setOpen(true);
          setSearch('');
        }}
        onChange={(e) => setSearch(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setOpen(false);
            setSearch('');
          }
        }}
      />
      {open && (
        <div className="searchable-select-popover">
          {filtered.length === 0 ? (
            <div className="searchable-select-empty">Tidak ada opsi</div>
          ) : (
            filtered.map((option) => (
              <div
                key={option}
                className={`searchable-select-option${option === value ? ' searchable-select-option-active' : ''}`}
                onMouseDown={(e) => {
                  e.preventDefault();
                  selectOption(option);
                }}
              >
                {option}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
