import { useEffect, useRef, useState, type FormEvent } from 'react';
import { orderSchema, orderStatusSchema } from '@cafeteria/shared';
import { isAxiosError, type AxiosInstance } from 'axios';

type Product = { id: number; name: string; price: string };
type Customer = { id: number; name: string };
type Status = keyof typeof labels;
type Order = {
  id: number;
  status: Status;
  customer: Customer;
  items: { id: number; product: Product; quantity: number }[];
};
const labels = {
  PENDING: 'Pendente',
  CONFIRMED: 'Confirmado',
  COMPLETED: 'Concluído',
  CANCELLED: 'Cancelado',
};
const money = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function Orders({ api, products, customers }: {
  api: AxiosInstance; products: Product[]; customers: Customer[];
}) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editId, setEditId] = useState<number>();
  const dialog = useRef<HTMLDialogElement>(null);
  const items = products.filter(product => quantities[product.id] > 0);
  const total = items.reduce((sum, product) =>
    sum + Math.round(Number(product.price) * 100) * quantities[product.id], 0);

  useEffect(() => {
    let active = true;
    api.get<Order[]>('/orders').then(({ data }) => {
      if (active) setOrders(data);
    }).catch(() => {
      if (active) setError('Não foi possível carregar os pedidos.');
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => { active = false; };
  }, [api]);

  async function save(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = orderSchema.safeParse({
        customerId: Number(customerId),
        items: items.map(product => ({ productId: product.id, quantity: quantities[product.id] })),
      });
      if (!result.success) {
        setError(result.error.issues.map(issue => issue.path.join('.') + ': ' + issue.message).join(' · '));
        return;
      }
      const { data } = editId === undefined
        ? await api.post<Order>('/orders', result.data)
        : await api.put<Order>('/orders/' + editId, result.data);
      setOrders(previous => editId === undefined ? [data, ...previous] : previous.map(order => order.id === editId ? data : order));
      dialog.current?.close();
      setQuantities({});
      setCustomerId('');
    } catch (cause) {
      setError(isAxiosError(cause) ? cause.response?.data?.message ?? 'Falha ao salvar o pedido.' : 'Falha ao salvar o pedido.');
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(id: number, status: Status) {
    setBusy(true);
    setError('');
    try {
      const result = orderStatusSchema.safeParse({ status });
      if (!result.success) { setError('Status inválido.'); return; }
      const { data } = await api.patch<Pick<Order, 'status'>>('/orders/' + id + '/status', result.data);
      setOrders(previous => previous.map(order => order.id === id ? { ...order, status: data.status } : order));
    } catch {
      setError('Não foi possível alterar o status.');
    } finally {
      setBusy(false);
    }
  }

  async function remove(id: number) {
    if (!window.confirm('Excluir o pedido #' + id + '?')) return;
    setBusy(true);
    setError('');
    try {
      await api.delete('/orders/' + id);
      setOrders(previous => previous.filter(order => order.id !== id));
    } catch {
      setError('Não foi possível excluir o pedido.');
    } finally {
      setBusy(false);
    }
  }

  return <>
    {error && <p role="alert" className="error">{error}</p>}
    <section className="workspace">
      <dialog ref={dialog}>
        <h2>{editId === undefined ? 'Novo pedido' : 'Editar pedido'}</h2>
        {error && <p className="error" role="alert">{error}</p>}
        {(!products.length || !customers.length) && <p>Cadastre um cliente e um produto para começar.</p>}
        <form onSubmit={save}>
          <label>Cliente
            <select required value={customerId} onChange={event => setCustomerId(event.target.value)}>
              <option value="">Selecione o cliente</option>
              {customers.map(customer => <option key={customer.id} value={customer.id}>{customer.name}</option>)}
            </select>
          </label>
          {products.map(product => <label key={product.id}>
            {product.name} · {money.format(Number(product.price))}
            <input type="number" min="0" max="999" step="1" value={quantities[product.id] ?? ''}
              onChange={event => setQuantities({ ...quantities, [product.id]: Number(event.target.value) })} />
          </label>)}
          <strong>Total estimado {money.format(total / 100)}</strong>
          <button className="primary" disabled={busy || loading || !customerId || !items.length}>Salvar pedido</button>
          <button type="button" disabled={busy} onClick={() => dialog.current?.close()}>Cancelar</button>
        </form>
      </dialog>
      <div>
        <h2>Pedidos recentes</h2>
        <button disabled={busy} onClick={() => {
          setEditId(undefined);
          setCustomerId('');
          setQuantities({});
          setError('');
          dialog.current?.showModal();
        }}>Novo pedido</button>
        {loading ? <p>Carregando…</p> : !orders.length && !error && <p>Nenhum pedido cadastrado.</p>}
        {orders.map(order => <article key={order.id} className="order">
          <h3>Pedido #{order.id} · {order.customer.name}</h3>
          <ul>{order.items.map(item => <li key={item.id}>{item.quantity} × {item.product.name}</li>)}</ul>
          <button disabled={busy} onClick={() => {
            setEditId(order.id);
            setCustomerId(String(order.customer.id));
            setQuantities(Object.fromEntries(order.items.map(item => [item.product.id, item.quantity])));
            setError('');
            dialog.current?.showModal();
          }}>Editar</button>{' '}
          <button disabled={busy} onClick={() => void remove(order.id)}>Excluir</button>
          <label>Status do pedido #{order.id}
            <select disabled={busy} value={order.status}
              onChange={event => void changeStatus(order.id, event.target.value as Status)}>
              {Object.entries(labels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </article>)}
      </div>
    </section>
  </>;
}
