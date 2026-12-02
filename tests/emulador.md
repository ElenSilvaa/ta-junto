# Testes no emulador local

Tudo aqui roda só no seu computador (projeto `demo-ta-junto`). Nada vai para o Firebase real.

## Regras de segurança (automático)

```powershell
npm run test:rules
```

## App no emulador (manual)

Em dois terminais:

```powershell
npm run emulators
```

```powershell
npm run dev:emulador
```

Abra http://localhost:5174. Os dados somem quando o emulador é fechado.

Contas de teste usadas nos testes manuais (existem só no emulador):

| Papel | E-mail | Senha |
|---|---|---|
| Prestadora (Design) | bia.prestadora@teste.local | teste123 |
| Cliente | ana.cliente@teste.local | teste123 |
