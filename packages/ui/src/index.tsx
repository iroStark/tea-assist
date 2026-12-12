import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { HugeiconsIcon } from '@hugeicons/react';
import {
  Home01Icon,
  Baby01Icon,
  User02Icon,
  Search01Icon,
  ArrowRight01Icon,
  ArrowLeft01Icon,
  ArrowDown01Icon,
  Add01Icon,
  File01Icon,
  Calendar01Icon,
  Settings01Icon,
  Logout01Icon,
  Mail01Icon,
  LockIcon,
  ViewIcon,
  Cancel01Icon,
  CheckmarkCircle01Icon,
  Alert01Icon,
  School01Icon,
  More01Icon,
  Activity01Icon,
  Shield01Icon,
  Download01Icon,
  Clock01Icon,
  FilterIcon,
  Chart01Icon,
  Edit01Icon,
  Delete01Icon,
  InformationCircleIcon,
  Loading01Icon,
  HeartAddIcon,
} from '@hugeicons/core-free-icons';
import './styles.css';
const icons = {
  home: Home01Icon,
  child: Baby01Icon,
  user: User02Icon,
  search: Search01Icon,
  right: ArrowRight01Icon,
  left: ArrowLeft01Icon,
  down: ArrowDown01Icon,
  plus: Add01Icon,
  file: File01Icon,
  calendar: Calendar01Icon,
  settings: Settings01Icon,
  logout: Logout01Icon,
  mail: Mail01Icon,
  lock: LockIcon,
  eye: ViewIcon,
  close: Cancel01Icon,
  check: CheckmarkCircle01Icon,
  alert: Alert01Icon,
  school: School01Icon,
  more: More01Icon,
  activity: Activity01Icon,
  shield: Shield01Icon,
  download: Download01Icon,
  clock: Clock01Icon,
  filter: FilterIcon,
  chart: Chart01Icon,
  edit: Edit01Icon,
  delete: Delete01Icon,
  info: InformationCircleIcon,
  loading: Loading01Icon,
  heart: HeartAddIcon,
};
export type IconName = keyof typeof icons;
export function Icon({
  name,
  size = 20,
  className = '',
}: {
  name: IconName;
  size?: number;
  className?: string;
}) {
  return (
    <HugeiconsIcon
      icon={icons[name]}
      size={size}
      strokeWidth={1.7}
      aria-hidden="true"
      className={className}
    />
  );
}
export function Button({
  children,
  variant = 'primary',
  icon,
  loading,
  className = '',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  icon?: IconName;
  loading?: boolean;
}) {
  return (
    <button
      {...props}
      type={props.type ?? 'button'}
      disabled={props.disabled || loading}
      className={`btn btn-${variant} ${className}`}
      aria-busy={loading || undefined}
    >
      {(loading || icon) && (
        <Icon name={loading ? 'loading' : icon!} className={loading ? 'spin' : ''} />
      )}
      <span>{children}</span>
    </button>
  );
}
export function IconButton({
  icon,
  label,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { icon: IconName; label: string }) {
  return (
    <button
      {...props}
      type="button"
      aria-label={label}
      title={label}
      className={`icon-btn ${props.className ?? ''}`}
    >
      <Icon name={icon} />
    </button>
  );
}
export function Field({
  label,
  hint,
  error,
  icon = 'edit',
  className = '',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  icon?: IconName;
}) {
  const auto = useId(),
    id = props.id ?? auto;
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>
        {label}
        {props.required && <span className="required"> *</span>}
      </label>
      <div className={`input-wrap ${error ? 'invalid' : ''}`}>
        <Icon name={icon} />
        <input {...props} id={id} aria-invalid={!!error} aria-describedby={`${id}-help`} />
      </div>
      <small id={`${id}-help`} className={error ? 'error-text' : ''}>
        {error || hint}
      </small>
    </div>
  );
}
export function TextArea({
  label,
  hint,
  error,
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string; hint?: string; error?: string }) {
  const id = useId();
  return (
    <div className={`field ${className}`}>
      <label htmlFor={id}>
        {label}
        {props.required ? ' *' : ''}
      </label>
      <div className={`input-wrap textarea-wrap ${error ? 'invalid' : ''}`}>
        <Icon name="edit" />
        <textarea
          {...props}
          id={id}
          aria-invalid={!!error}
          aria-describedby={`${id}-help`}
          maxLength={props.maxLength ?? 4000}
        />
      </div>
      <small id={`${id}-help`} className={error ? 'error-text' : ''}>
        {error || hint}
      </small>
    </div>
  );
}
export function PasswordField({
  label = 'Palavra-passe',
  ...props
}: InputHTMLAttributes<HTMLInputElement> & { label?: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="password-field">
      <Field
        {...props}
        label={label}
        type={show ? 'text' : 'password'}
        icon="lock"
        placeholder="Introduza a palavra-passe"
        hint="Utilize pelo menos 12 caracteres."
      />
      <IconButton
        icon="eye"
        label={show ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
        onClick={() => setShow(!show)}
      />
    </div>
  );
}
export type Option = { value: string; label: string; description?: string };
const normalise = (v: string) =>
  v
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
export function Combobox({
  label,
  value,
  options,
  onChange,
  hint,
  placeholder = 'Pesquisar e seleccionar…',
  disabled,
  required,
  error,
  icon = 'filter',
  onQueryChange,
  loading = false,
}: {
  label: string;
  value: string;
  options: Option[];
  onChange: (v: string) => void;
  hint?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  error?: string;
  icon?: IconName;
  onQueryChange?: (q: string) => void;
  loading?: boolean;
}) {
  const id = useId(),
    root = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false),
    [query, setQuery] = useState(''),
    [active, setActive] = useState(0);
  const selected = options.find((o) => o.value === value),
    filtered = options.filter((o) =>
      normalise(`${o.label} ${o.description ?? ''}`).includes(normalise(query)),
    );
  useEffect(() => {
    const close = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  function pick(v: string) {
    onChange(v);
    setOpen(false);
    setQuery('');
    input.current?.focus();
  }
  return (
    <div ref={root} className="field combobox">
      <label htmlFor={id}>
        {label}
        {required ? ' *' : ''}
      </label>
      <div className={`input-wrap ${error ? 'invalid' : ''}`}>
        <Icon name={icon} />
        <input
          ref={input}
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={`${id}-options`}
          aria-autocomplete="list"
          aria-activedescendant={open && filtered[active] ? `${id}-${active}` : undefined}
          aria-required={required}
          aria-invalid={!!error}
          aria-describedby={`${id}-help`}
          disabled={disabled}
          autoComplete="off"
          value={open ? query : (selected?.label ?? '')}
          placeholder={selected && open ? selected.label : placeholder}
          onFocus={() => {
            setOpen(true);
            setQuery('');
            onQueryChange?.('');
            setActive(0);
          }}
          onClick={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            onQueryChange?.(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onBlur={(e) => {
            if (!root.current?.contains(e.relatedTarget as Node)) setOpen(false);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              setOpen(false);
              e.stopPropagation();
            }
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              setOpen(true);
              setActive((a) =>
                Math.max(0, Math.min(filtered.length - 1, a + (e.key === 'ArrowDown' ? 1 : -1))),
              );
            }
            if (e.key === 'Enter' && open) {
              e.preventDefault();
              if (filtered[active]) pick(filtered[active].value);
            }
          }}
        />
        <Icon name="down" />
      </div>
      {open && (
        <div id={`${id}-options`} role="listbox" aria-label={label} className="combo-options">
          {filtered.map((o, i) => (
            <div
              key={o.value}
              id={`${id}-${i}`}
              role="option"
              aria-selected={value === o.value}
              className={`combo-option ${active === i ? 'active' : ''}`}
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pick(o.value)}
              onMouseMove={() => setActive(i)}
            >
              <span>
                {o.label}
                {o.description && <small>{o.description}</small>}
              </span>
              {value === o.value && <Icon name="check" size={18} />}
            </div>
          ))}
          {!filtered.length && (
            <div className="combo-empty">
              {loading ? 'A pesquisar…' : 'Nenhum resultado encontrado.'}
            </div>
          )}
        </div>
      )}
      <small id={`${id}-help`} className={error ? 'error-text' : ''}>
        {error || hint}
      </small>
    </div>
  );
}
export function Alert({
  children,
  tone = 'info',
}: {
  children: ReactNode;
  tone?: 'info' | 'warning' | 'error' | 'success';
}) {
  return (
    <div className={`alert alert-${tone}`} role={tone === 'error' ? 'alert' : 'status'}>
      <Icon name={tone === 'error' ? 'alert' : tone === 'success' ? 'check' : 'info'} />
      <div>{children}</div>
    </div>
  );
}
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: string }) {
  return (
    <span className={`badge badge-${tone}`}>
      <span className="badge-dot" />
      {children}
    </span>
  );
}
export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <header className="page-header">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action && <div className="header-action">{action}</div>}
    </header>
  );
}
export function Card({
  children,
  title,
  description,
  action,
  className = '',
}: {
  children: ReactNode;
  title?: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {title && (
        <div className="card-heading">
          <div>
            <h2>{title}</h2>
            {description && <p>{description}</p>}
          </div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}
export function EmptyState({
  title = 'Ainda não existem registos',
  description = 'Os registos aparecerão aqui quando forem adicionados.',
  action,
  icon = 'file',
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  icon?: IconName;
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icon name={icon} size={30} />
      </div>
      <h3>{title}</h3>
      <p>{description}</p>
      {action}
    </div>
  );
}
export function Loading() {
  return (
    <div className="skeleton-stack" role="status" aria-label="A carregar">
      <div className="skeleton" />
      <div className="skeleton tall" />
      <div className="skeleton" />
    </div>
  );
}
export function Modal({
  open,
  onClose,
  title,
  children,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useEffect(() => {
    if (open) ref.current?.showModal();
    else ref.current?.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      className="modal"
      onCancel={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
      aria-labelledby={id}
    >
      <div className="modal-heading">
        <h2 id={id}>{title}</h2>
        <IconButton icon="close" label="Fechar" onClick={onClose} />
      </div>
      {children}
    </dialog>
  );
}
export type Column<T> = { key: string; label: string; render: (row: T) => ReactNode };
export function DataTable<T extends { id: string }>({
  columns,
  rows,
  empty,
  caption = 'Registos',
  pagination,
}: {
  columns: Column<T>[];
  rows: T[];
  empty?: ReactNode;
  caption?: string;
  pagination?: {
    page: number;
    total: number;
    size: number;
    onPage: (p: number) => void;
    onSize: (n: number) => void;
  };
}) {
  return (
    <>
      {!rows.length ? (
        (empty ?? <EmptyState />)
      ) : (
        <>
          <div className="table-scroll">
            <table className="data-table">
              <caption className="sr-only">{caption}</caption>
              <thead>
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} scope="col">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    {columns.map((c) => (
                      <td key={c.key}>{c.render(r)}</td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="data-cards">
            {rows.map((r) => (
              <article key={r.id} className="data-card">
                {columns.map((c, i) => (
                  <div key={c.key} className={i === 0 ? 'data-card-title' : 'data-card-item'}>
                    {i > 0 && <span className="data-card-label">{c.label}</span>}
                    <div>{c.render(r)}</div>
                  </div>
                ))}
              </article>
            ))}
          </div>
        </>
      )}
      {pagination && (
        <div className="table-footer">
          <span>{pagination.total} registos</span>
          <Combobox
            label="Por página"
            value={String(pagination.size)}
            options={[10, 25, 50].map((n) => ({ value: String(n), label: String(n) }))}
            onChange={(v) => pagination.onSize(Number(v))}
          />
          <div className="pagination">
            <IconButton
              icon="left"
              label="Página anterior"
              disabled={pagination.page === 1}
              onClick={() => pagination.onPage(pagination.page - 1)}
            />
            <span>
              {pagination.page} / {Math.max(1, Math.ceil(pagination.total / pagination.size))}
            </span>
            <IconButton
              icon="right"
              label="Página seguinte"
              disabled={pagination.page * pagination.size >= pagination.total}
              onClick={() => pagination.onPage(pagination.page + 1)}
            />
          </div>
        </div>
      )}
    </>
  );
}
export function Avatar({ name, small = false }: { name: string; small?: boolean }) {
  return (
    <span className={`avatar ${small ? 'small' : ''}`} aria-hidden="true">
      {name
        .split(' ')
        .filter(Boolean)
        .slice(0, 2)
        .map((s) => s[0])
        .join('')}
    </span>
  );
}
export function SectionHeading({
  number,
  title,
  description,
}: {
  number?: string;
  title: string;
  description?: string;
}) {
  return (
    <div className="section-heading">
      {number && <span>{number}</span>}
      <div>
        <h2>{title}</h2>
        {description && <p>{description}</p>}
      </div>
    </div>
  );
}

export function AsyncCombobox({
  loadOptions,
  selectedOption,
  ...props
}: Omit<Parameters<typeof Combobox>[0], 'options' | 'onQueryChange'> & {
  selectedOption?: Option;
  loadOptions: (query: string, signal: AbortSignal) => Promise<Option[]>;
}) {
  const [query, setQuery] = useState(''),
    [options, setOptions] = useState<Option[]>([]),
    [loading, setLoading] = useState(false),
    [error, setError] = useState('');
  const selected = useRef<Option | undefined>(undefined);
  const loader = useRef(loadOptions);
  loader.current = loadOptions;
  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setLoading(true);
      setError('');
      loader
        .current(query, controller.signal)
        .then((items) => {
          if (controller.signal.aborted) return;
          setOptions(items);
        })
        .catch((e) => {
          if (!controller.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 300);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [query]);
  const current = options.find((o) => o.value === props.value);
  if (current) selected.current = current;
  if (selectedOption?.value === props.value) selected.current = selectedOption;
  const merged =
    selected.current && !options.some((o) => o.value === selected.current!.value)
      ? [selected.current, ...options]
      : options;
  return (
    <Combobox
      {...props}
      options={merged}
      onQueryChange={setQuery}
      loading={loading}
      error={error || props.error}
    />
  );
}
