'use client';

import { useEffect, useId, useRef, useState } from 'react';
import type { KeyboardEvent } from 'react';
import { IconCheck, IconChevronDown } from '@tabler/icons-react';

type DropdownOption = { value: string; label: string };
type DropdownProps = {
  label: string;
  value: string;
  options: DropdownOption[];
  onChange: (value: string) => void;
  disabled?: boolean;
};

export default function Dropdown({ label, value, options, onChange, disabled = false }: DropdownProps) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const search = useRef({ text: '', time: 0 });
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [upward, setUpward] = useState(false);
  const selected = options.findIndex((option) => option.value === value);

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    }
    function reposition() {
      const bounds = trigger.current?.getBoundingClientRect();
      if (!bounds) return;
      const dialogBottom = trigger.current?.closest('dialog')?.getBoundingClientRect().bottom ?? window.innerHeight;
      const menuHeight = Math.min(options.length * 46 + 12, 248);
      setUpward(
        Math.min(dialogBottom, window.innerHeight) - bounds.bottom < menuHeight + 12 && bounds.top > menuHeight,
      );
    }
    reposition();
    document.addEventListener('pointerdown', outside);
    window.addEventListener('resize', reposition);
    document.addEventListener('scroll', reposition, true);
    return () => {
      document.removeEventListener('pointerdown', outside);
      window.removeEventListener('resize', reposition);
      document.removeEventListener('scroll', reposition, true);
    };
  }, [open, options.length]);

  useEffect(() => {
    if (!open || !list.current) return;
    const option = list.current.children[active] as HTMLElement | undefined;
    if (!option) return;
    const top = option.offsetTop;
    if (top < list.current.scrollTop) list.current.scrollTop = top;
    else if (top + option.offsetHeight > list.current.scrollTop + list.current.clientHeight) {
      list.current.scrollTop = top + option.offsetHeight - list.current.clientHeight;
    }
  }, [open, active]);

  function show(index = Math.max(selected, 0)) {
    if (disabled || !options.length) return;
    setActive(index);
    search.current = { text: '', time: 0 };
    setOpen(true);
  }

  function choose(index: number) {
    const option = options[index];
    if (!option || disabled) return;
    onChange(option.value);
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>) {
    if (!options.length) return;
    if (event.key === 'Escape' && open) {
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
    } else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      if (!open) show();
      else setActive((index) => (index + (event.key === 'ArrowDown' ? 1 : -1) + options.length) % options.length);
    } else if (event.key === 'Home' || event.key === 'End') {
      event.preventDefault();
      const index = event.key === 'Home' ? 0 : options.length - 1;
      if (!open) show(index);
      else setActive(index);
    } else if (event.key === 'Enter' || (event.key === ' ' && (!open || !search.current.text))) {
      event.preventDefault();
      if (open) choose(active);
      else show();
    } else if (event.key === 'Tab') {
      setOpen(false);
    } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      const now = Date.now();
      const text = (now - search.current.time < 700 ? search.current.text : '') + event.key.toLowerCase();
      search.current = { text, time: now };
      const index = options.findIndex(
        (option) =>
          option.label.toLowerCase().startsWith(text) ||
          option.label
            .toLowerCase()
            .split(/\s+/)
            .some((word) => word.startsWith(text)),
      );
      if (index >= 0) {
        if (!open) show(index);
        else setActive(index);
        search.current = { text, time: now };
      }
    }
  }

  return (
    <div className="dropdown-field">
      <label id={`${id}-label`} htmlFor={`${id}-trigger`}>
        {label}
      </label>
      <div
        ref={root}
        className="custom-dropdown"
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setOpen(false);
        }}
      >
        <button
          ref={trigger}
          id={`${id}-trigger`}
          type="button"
          role="combobox"
          aria-labelledby={`${id}-label`}
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-activedescendant={open ? `${id}-option-${active}` : undefined}
          className="dropdown-trigger"
          disabled={disabled || !options.length}
          onClick={() => (open ? setOpen(false) : show())}
          onKeyDown={onKeyDown}
        >
          <span>{options[selected]?.label ?? 'Choose an option'}</span>
          <IconChevronDown
            size={18}
            aria-hidden="true"
            className={open ? 'dropdown-chevron open' : 'dropdown-chevron'}
          />
        </button>
        {open && (
          <ul
            ref={list}
            id={`${id}-list`}
            role="listbox"
            aria-labelledby={`${id}-label`}
            className={`dropdown-list${upward ? ' opens-up' : ''}`}
          >
            {options.map((option, index) => (
              <li
                key={option.value}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={option.value === value}
                className={`dropdown-option${active === index ? ' highlighted' : ''}`}
                onPointerMove={() => setActive(index)}
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(index)}
              >
                <span>{option.label}</span>
                {option.value === value && <IconCheck size={17} aria-hidden="true" />}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
