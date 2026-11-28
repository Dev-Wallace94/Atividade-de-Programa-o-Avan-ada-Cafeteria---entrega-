# Atividade Programação Avançada — Cafeteria

**Vídeo da entrega:** adicionar o link após a gravação pelo grupo.

- **Aluno:** Wallace Paiva Sobral -  RGM: 45428026 - Documentação / Frontend / Senha 
- **Aluno:** Farid Hassanzare - RGM: 04613079-9 - API / Validação / Banco

Projeto full stack para estudo, organizado em três pacotes:

- `shared`: schemas Zod compartilhados.
- `api`: Express, TypeScript, Prisma, PostgreSQL, bcrypt e Swagger.
- `frontend`: React, Vite, TypeScript e Axios.

## Começar

Copie `api/.env.example` para `api/.env` e preencha `JWT_SECRET`
com um segredo aleatório. As rotas de gestão exigem o token retornado pelo login.

```powershell
docker compose up -d
npm install
npm run build --workspace shared
npm run db:migrate
npm run db:seed
npm run dev
```

- Banco em `localhost:5433`.
- API em `http://localhost:3333`.
- Swagger em `http://localhost:3333/docs`.
- Frontend em `http://localhost:5173`.

Para conferir a compilação após configurar o banco e preparar o pacote compartilhado:

```powershell
npm run build -w api
npm run build -w cafeteria-frontend
```

## Dados de demonstração

Use o e-mail `admin@cafeteria.local` e a senha `123456` no ambiente local.

## Como testar

1. Entre no painel e abra **Categorias → Novo cadastro**.
2. Digite `A` no campo **Nome** e clique em **Salvar**. O formulário deve exibir um erro, pois o nome exige pelo menos dois caracteres.
3. Troque o nome para **Bebidas de teste**, salve e use **Buscar por nome** para encontrar a categoria.
4. Edite o nome para **Bebidas frias de teste** e confira a alteração na lista. Depois exclua a categoria de teste e confirme que ela saiu da lista.
5. No Swagger, abra **POST /auth/login**, clique em **Try it out** e envie `{"email":"email-invalido","password":""}`. Em **Server response**, confira o status **400** e a mensagem **Dados inválidos**.

## Tabelas e relações

- `Category` agrupa os registros de `Product`.
- `Product` pertence a uma categoria e pode aparecer em vários itens de pedido.
- `Customer` pode ter vários pedidos.
- `Order` pertence a um cliente e contém itens.
- `OrderItem` liga um pedido a um produto e armazena a quantidade.
- `User` armazena as contas de acesso com hash bcrypt.
