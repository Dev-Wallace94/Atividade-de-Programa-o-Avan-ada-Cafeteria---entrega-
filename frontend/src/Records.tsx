import { useRef, useState, type FormEvent } from 'react';
import { categorySchema, productSchema, customerSchema } from '@cafeteria/shared';
import { isAxiosError, type AxiosInstance } from 'axios';

type Row = { id: number; name: string };
type Field<T> = { key: string; label: string; value: (row: T) => string; type?: string; options?: Row[]; optional?: boolean };

export function Records<T extends Row>({ api, resource, title, rows, fields, reload }: {
  api: AxiosInstance; resource: string; title: string; rows: T[];
  fields: Field<T>[]; reload: () => Promise<void>;
}) {
  const [editId, setEditId] = useState<number>();
  const [form, setForm] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const dialog = useRef<HTMLDialogElement>(null);
  const [search, setSearch] = useState('');
  const filteredRows = rows.filter(row =>
    row.name.toLocaleLowerCase('pt-BR').includes(search.trim().toLocaleLowerCase('pt-BR')));
  function reset() { setEditId(undefined); setForm({}); }

  async function run(action: () => Promise<unknown>) {
    setBusy(true);
    setError('');
    try {
      await action();
      await reload();
    } catch (cause) {
      setError(isAxiosError(cause) ? cause.response?.data?.message ?? 'Falha ao consultar a API.' : 'Falha ao atualizar o painel.');
    } finally {
      setBusy(false);
    }
  }

  function save(event: FormEvent) {
    event.preventDefault();
    const data = Object.fromEntries(fields.map(field => [field.key, form[field.key] ?? '']));
    const schema = resource === '/categories' ? categorySchema : resource === '/products' ? productSchema : customerSchema;
    const result = schema.safeParse(data);
    if (!result.success) {
      setError(result.error.issues.map(issue => issue.path.join('.') + ': ' + issue.message).join(' · '));
      return;
    }
    void run(async () => {
      if (editId === undefined) await api.post(resource, result.data);
      else await api.put(resource + '/' + editId, result.data);
      reset();
      dialog.current?.close();
    });
  }

  return <section className="workspace">
    <dialog ref={dialog} onClose={reset}>
      <h2>{editId === undefined ? 'Cadastrar' : 'Editar'} · {title}</h2>
      {error && <p className="error" role="alert">{error}</p>}
      <form onSubmit={save}>
        {fields.map(field => {
          const value = form[field.key] ?? '';
          const update = (next: string) => setForm(previous => ({ ...previous, [field.key]: next }));
          return <label key={field.key}>{field.label}
            {field.options ? <select required value={value} onChange={event => update(event.target.value)}>
              <option value="">Selecione</option>
              {field.options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
            </select> : <input type={field.type ?? 'text'} required={!field.optional}
              min={field.type === 'number' ? '0.01' : undefined} step={field.type === 'number' ? '0.01' : undefined}
              value={value} onChange={event => update(event.target.value)} />}
          </label>;
        })}
        <button className="primary" disabled={busy}>Salvar</button>
        <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
      </form>
    </dialog>
    <div>
      <h2>{title}</h2>
      <button onClick={() => { reset(); setError(''); dialog.current?.showModal(); }}>Novo cadastro</button>
      {error && <p className="error" role="alert">{error}</p>}
      <label>Buscar por nome
        <input type="search" value={search} onChange={event => setSearch(event.target.value)} />
      </label>
      {!filteredRows.length && <p>{search.trim() ? 'Nenhum resultado.' : 'Nenhum registro cadastrado.'}</p>}
      {filteredRows.map(row => <article className="row" key={row.id}>
        <div><strong>{row.name}</strong>
          {fields.filter(field => field.key !== 'name').map(field => {
            const value = field.value(row);
            return value && <small key={field.key}>{field.label}: {field.options?.find(option => String(option.id) === value)?.name ?? value}</small>;
          })}
        </div>
        <div>
          <button disabled={busy} onClick={() => {
            setError('');
            setEditId(row.id);
            setForm(Object.fromEntries(fields.map(field => [field.key, field.value(row)])));
            dialog.current?.showModal();
          }}>Editar</button>{' '}
          <button disabled={busy} onClick={() => {
            if (!window.confirm('Excluir ' + row.name + '?')) return;
            void run(async () => {
              await api.delete(resource + '/' + row.id);
              if (editId === row.id) reset();
            });
          }}>Excluir</button>
        </div>
      </article>)}
    </div>
  </section>;
}
