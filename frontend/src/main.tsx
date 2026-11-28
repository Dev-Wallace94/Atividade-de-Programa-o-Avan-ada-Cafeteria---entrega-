import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import axios from 'axios';
import { api } from './services/api';
import { loginSchema, registerSchema } from '@cafeteria/shared';
import { Orders } from './Orders';
import { Records } from './Records';
import './style.css';
type Category={id:number;name:string}; type Product={id:number;name:string;price:string;category:Category}; type Customer={id:number;name:string;email:string}; type User={id:number;name:string;email:string};
function Login({ onLogin }: { onLogin: (user: User) => void }) {
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setMessage('');
    const result = (registering ? registerSchema : loginSchema).safeParse({ name, email, password });
    if (!result.success) {
      setMessage(result.error.issues.map(issue => issue.path.join('.') + ': ' + issue.message).join(' · '));
      return;
    }
    setBusy(true);
    try {
      if (registering) {
        await api.post('/auth/register', result.data);
        setRegistering(false);
        setPassword('');
        setMessage('Conta criada. Faça login.');
      } else {
        const { data } = await api.post<{ token: string; user: User }>('/auth/login', result.data);
        localStorage.setItem('cafeteria_token', data.token);
        onLogin(data.user);
      }
    } catch (error) {
      setMessage(axios.isAxiosError(error) ? error.response?.data?.message ?? 'API indisponível.' : 'Falha ao enviar.');
    } finally {
      setBusy(false);
    }
  }
  return <main className="login-page"><section className="login-card">
    <h1>{registering ? 'Criar conta' : 'Entrar na cafeteria'}</h1>
    <form noValidate onSubmit={submit}>
      {registering && <label>Nome<input value={name} onChange={event => setName(event.target.value)} /></label>}
      <label>E-mail<input type="email" value={email} onChange={event => setEmail(event.target.value)} /></label>
      <label>Senha<input type="password" autoComplete={registering ? 'new-password' : 'current-password'}
        value={password} onChange={event => setPassword(event.target.value)} /></label>
      {message && <p role="status">{message}</p>}
      <button className="primary" disabled={busy}>{registering ? 'Cadastrar' : 'Entrar'}</button>
      <button type="button" disabled={busy} onClick={() => {
        setRegistering(!registering);
        setMessage('');
        setPassword('');
      }}>{registering ? 'Voltar ao login' : 'Criar conta'}</button>
    </form>
  </section></main>;
}
function Dashboard({user,onLogout}:{user:User;onLogout:()=>void}){const[tab,setTab]=useState('dashboard');const[products,setProducts]=useState<Product[]>([]);const[categories,setCategories]=useState<Category[]>([]);const[customers,setCustomers]=useState<Customer[]>([]);const load=()=>Promise.all([api.get('/products'),api.get('/categories'),api.get('/customers')]).then(([p,c,u])=>{setProducts(p.data);setCategories(c.data);setCustomers(u.data)});useEffect(()=>{load()},[]);return <main><header><div><span>CAFETERIA</span><h1>Painel de gestão</h1><p>Olá, {user.name}. Cardápio, clientes e pedidos em um só lugar.</p></div><div className="header-actions"><div className="cup">☕</div><button className="logout" onClick={onLogout}>Sair</button></div></header><nav>{[['dashboard','Visão geral'],['products','Produtos'],['customers','Clientes'],['categories','Categorias'],['orders','Pedidos']].map(([key,label])=><button className={tab===key?'active':''} onClick={()=>setTab(key)} key={key}>{label}</button>)}</nav>{tab==='orders'&&<Orders api={api} products={products} customers={customers}/>}{tab==='dashboard'&&<><div className="stats"><div><small>Produtos</small><strong>{products.length}</strong></div><div><small>Categorias</small><strong>{categories.length}</strong></div><div><small>Clientes</small><strong>{customers.length}</strong></div></div><section className="welcome"><h2>Bem-vindo ao painel</h2><p>Use o menu acima para cadastrar dados da cafeteria.</p></section><section><h2>Cardápio atual</h2><div className="grid">{products.map(p=><article key={p.id}><small>{p.category.name}</small><h3>{p.name}</h3><strong>R$ {Number(p.price).toFixed(2)}</strong></article>)}</div></section></>}{tab==='categories'&&<Records key="categories" api={api} resource="/categories" title="Categorias" rows={categories} reload={load} fields={[{key:'name',label:'Nome',value:row=>row.name}]}/>}
 {tab==='products'&&<Records key="products" api={api} resource="/products" title="Produtos" rows={products} reload={load} fields={[{key:'name',label:'Nome',value:row=>row.name},{key:'price',label:'Preço',type:'number',value:row=>row.price},{key:'categoryId',label:'Categoria',options:categories,value:row=>String(row.category.id)}]}/>}
 {tab==='customers'&&<Records key="customers" api={api} resource="/customers" title="Clientes" rows={customers} reload={load} fields={[{key:'name',label:'Nome',value:row=>row.name},{key:'email',label:'E-mail',type:'email',value:row=>row.email}]}/>}</main>}
function App(){const[user,setUser]=useState<User|null>(null);useEffect(()=>{const token=localStorage.getItem('cafeteria_token');if(token)api.get('/auth/me',{headers:{Authorization:`Bearer ${token}`}}).then(r=>setUser(r.data)).catch(()=>localStorage.removeItem('cafeteria_token'))},[]);if(!user)return <Login onLogin={setUser}/>;return <Dashboard user={user} onLogout={()=>{localStorage.removeItem('cafeteria_token');setUser(null)}}/>}createRoot(document.getElementById('root')!).render(<StrictMode><App/></StrictMode>);
