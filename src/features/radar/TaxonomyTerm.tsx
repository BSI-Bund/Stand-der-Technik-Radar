import {
  createContext,
  useContext,
  useId,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { Button } from '../../shared/ui/Button';
import type { TaxonomyNode } from '../../domain/types';
import definitions from './taxonomyDefinitions.json';

const ActiveTerm = createContext<{
  active: string | null;
  show: (id: string | null) => void;
} | null>(null);

export function TaxonomyTerms({ children }: { children: ReactNode }) {
  const [active, show] = useState<string | null>(null);
  return <ActiveTerm.Provider value={{ active, show }}>{children}</ActiveTerm.Provider>;
}

export function TaxonomyTerm({
  node,
  selected,
  onSelect,
}: {
  node: TaxonomyNode;
  selected: boolean;
  onSelect: () => void;
}) {
  const { active, show } = useContext(ActiveTerm)!;
  const id = useId();
  const tooltip = useRef<HTMLDivElement>(null);
  const terms: Record<string, string> | undefined =
    node.kind && node.kind !== 'overview' ? definitions[node.kind].terms : undefined;
  const definition = terms?.[node.label];
  const open = active === id;
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  useLayoutEffect(() => {
    const box = tooltip.current;
    if (!open || !box) return;
    const anchor = box.parentElement!;
    const panel = anchor.closest('.taxonomy-navigator')!;
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      const bounds = panel.getBoundingClientRect();
      if (
        rect.bottom <= Math.max(0, bounds.top) ||
        rect.top >= Math.min(window.innerHeight, bounds.bottom)
      ) {
        show(null);
        return;
      }
      const width = document.documentElement.clientWidth;
      const left = rect.left + (rect.width - box.offsetWidth) / 2;
      const above = rect.top - 8;
      const below = window.innerHeight - rect.bottom - 8;
      // Use the full content height even if a small viewport previously limited the box.
      const fitsAbove = above >= box.scrollHeight + 2;
      const useTop = fitsAbove || above >= below;
      box.style.maxHeight = `${Math.max(0, useTop ? above : below)}px`;
      box.style.left = `${Math.max(8, Math.min(left, width - box.offsetWidth - 8))}px`;
      box.style.top = `${useTop ? rect.top - box.offsetHeight : rect.bottom}px`;
    };
    const dismiss = (event: KeyboardEvent) => {
      if (event.key === 'Escape') show(null);
    };
    place();
    const observer = new ResizeObserver(place);
    observer.observe(box);
    observer.observe(anchor);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    document.addEventListener('keydown', dismiss);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('keydown', dismiss);
    };
  }, [open, show]);

  return (
    <div
      className="tree-term"
      onPointerMove={(event) => {
        // A dismissed tooltip may expose a new row under a stationary pointer.
        if (event.pointerType !== 'touch' && !open && timer.current === undefined) {
          timer.current = window.setTimeout(() => show(id), 300);
        }
      }}
      onPointerLeave={() => {
        window.clearTimeout(timer.current);
        timer.current = undefined;
        if (open) show(null);
      }}
    >
      <Button
        className="tree-node"
        aria-current={selected ? 'location' : undefined}
        aria-label={`${node.label}, ${node.counts.total} Inhalte`}
        aria-describedby={definition ? id : undefined}
        onFocus={(event) => {
          if (event.currentTarget.matches(':focus-visible')) show(id);
        }}
        onBlur={() => {
          if (open) show(null);
        }}
        onClick={() => {
          window.clearTimeout(timer.current);
          show(null);
          onSelect();
        }}
      >
        <span>{node.label}</span>
        <small>{node.counts.total} Inhalte</small>
      </Button>
      {definition && (
        <div
          ref={tooltip}
          id={id}
          role="tooltip"
          className="tooltip term-definition"
          hidden={!open}
        >
          <div className="tooltip-title">Definition:</div>
          {definition}
        </div>
      )}
    </div>
  );
}
