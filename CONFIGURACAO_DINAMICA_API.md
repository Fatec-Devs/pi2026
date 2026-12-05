# 🌐 Configuração Dinâmica da API Frontend-Backend

## ✅ Problema Resolvido

A URL da API agora é **descoberta automaticamente** em vez de ser um valor fixo no `.env`.

---

## 🎯 Como Funciona

### **Prioridade de Descoberta** (em ordem):

```
1️⃣  Expo Go / Metro Server (DINÂMICO)
     ↓
2️⃣  Variável .env (opcional, para builds/produção)
     ↓
3️⃣  IP padrão do Android Emulator (10.0.2.2:3333)
     ↓
4️⃣  localhost (iOS Simulator ou máquina local)
```

---

## 🚀 Como Usar

### **Cenário: Expo Go (seu caso)**

Quando você roda `npm start`, o Expo Go automaticamente:

1. ✅ Detecta o IP do Metro Server (sua máquina)
2. ✅ Extrai o host da URL do Expo
3. ✅ Conecta na API usando `http://[seu_ip]:3333/api`

**Nenhuma configuração necessária!** 🎉

### **Visualizar qual URL está sendo usada**

No console do Expo Go, você verá:

```
============================================================
🔍 DEBUG: Configuração da API
============================================================
Platform: android (ou ios)
Expo hostUri: 192.168.0.100:19000
Expo host extraído: 192.168.0.100
EXPO_PUBLIC_API_URL (.env): (não definida)

✅ Usando URL descoberta via Expo:
   http://192.168.0.100:3333/api
============================================================
```

---

## 📁 Arquivos Modificados

### **1. `frontend/src/services/api.ts`**
- ✏️ Reordenado prioridade (Expo primeiro)
- ✏️ Comentários explicativos adicionados
- ✏️ Lógica simplificada

**Antes:**
```typescript
// EXPO_PUBLIC_API_URL tinha prioridade (valor fixo)
// getExpoHostUrl() era fallback
```

**Depois:**
```typescript
// getExpoHostUrl() tem prioridade (DINÂMICO)
// EXPO_PUBLIC_API_URL é fallback (builds/produção)
```

### **2. `frontend/.env`**
```env
# Antes: 
EXPO_PUBLIC_API_URL=http://10.123.124.52:3333/api

# Depois:
# EXPO_PUBLIC_API_URL=http://[seu_ip_aqui]:3333/api
```

### **3. `frontend/src/utils/debugApi.ts` (NOVO)**
Função para visualizar qual URL está sendo usada e por quê.

```typescript
import { debugApiUrl } from './src/utils/debugApi';
debugApiUrl(); // Exibe informações de debug
```

### **4. `frontend/index.ts`**
Chama automaticamente `debugApiUrl()` em development.

---

## 🧪 Teste

### **Passo 1: Reiniciar o Metro**

```bash
cd frontend
npm start
```

### **Passo 2: Abrir no Expo Go**

Escaneie o QR code com seu celular.

### **Passo 3: Verificar os logs**

Abra o console do Expo Go (shake ou menu) e procure por:

```
🔍 DEBUG: Configuração da API
✅ Usando URL descoberta via Expo:
   http://[seu_ip]:3333/api
```

### **Passo 4: Testar Conexão**

Vá para Login e tente se conectar. Deve funcionar automaticamente! ✅

---

## 🔧 Configurações Avançadas

### **Forçar uma URL específica (builds/APK)**

Se precisar de uma URL fixa (para produção/builds), descomente no `.env`:

```env
# Para APK de release
EXPO_PUBLIC_API_URL=https://api.seu-dominio.com/api

# Ou para IP estático na rede
EXPO_PUBLIC_API_URL=http://192.168.0.100:3333/api
```

### **Debug avançado**

Para ativar logs detalhados, adicione ao seu código:

```typescript
import { debugApiUrl } from './src/utils/debugApi';

// Quando precisar
debugApiUrl();
```

---

## 🎓 Vantagens

| Aspecto | Antes | Depois |
|--------|-------|--------|
| **IP fixo no .env** | ❌ Precisa atualizar | ✅ Automático |
| **Trocar de rede WiFi** | ❌ Quebra tudo | ✅ Funciona |
| **Mudar de máquina** | ❌ Quebra tudo | ✅ Funciona |
| **Emulador Android** | ⚠️ Fallback | ✅ Fallback automático |
| **iOS Simulator** | ⚠️ Fallback | ✅ Fallback automático |
| **APK/Release** | ✅ Via .env | ✅ Via .env |

---

## ⚡ Resumo

✅ **Frontend descobre o backend automaticamente**
✅ **Funciona em Expo Go, emuladores e builds**
✅ **Sem necessidade de configuração manual**
✅ **Debug visível nos logs do Expo Go**

---

## 📋 Checklist

- [x] `api.ts` - Prioridade reordenada
- [x] `.env` - Limpado (comentário apenas)
- [x] `debugApi.ts` - Função de debug criada
- [x] `index.ts` - Debug automaticamente chamado

**Próximo passo:** Execute `npm start` e teste! 🚀
