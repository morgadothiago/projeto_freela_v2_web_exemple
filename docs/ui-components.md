# Componentes UI - FreeLa Web v2

Este documento lista todos os componentes reutilizáveis criados para o projeto, seguindo as melhores práticas de desenvolvimento frontend com TypeScript, React e Tailwind CSS.

---

## 📁 Estrutura

```
src/
├── components/
│   ├── ui/                    # Componentes base (shadcn-ui style)
│   │   ├── button.tsx
│   │   ├── input.tsx
│   │   ├── card.tsx
│   │   ├── label.tsx
│   │   ├── alert.tsx
│   │   ├── spinner.tsx
│   │   ├── avatar.tsx
│   │   ├── badge.tsx
│   │   ├── checkbox.tsx
│   │   ├── password-input.tsx
│   │   └── index.ts           # Barrel exports
│   │
│   └── shared/               # Componentes compartilhados do projeto
│       ├── data-row.tsx
│       ├── step-indicator.tsx
│       └── index.ts
│
└── lib/
    └── utils.ts               # Funções utilitárias (cn)
```

---

## 🎨 Componentes UI

### Button
```tsx
import { Button } from "@/components/ui"

<Button variant="default" size="lg">Enviar</Button>
<Button variant="outline" size="sm">Cancelar</Button>
<Button loading>Carregando...</Button>
```

**Variantes:** `default`, `destructive`, `outline`, `secondary`, `ghost`, `link`, `primary`, `success`, `warning`, `blue`

**Tamanhos:** `sm`, `default`, `lg`, `xl`, `icon`, `full`

---

### Input
```tsx
import { Input } from "@/components/ui"

<Input 
  icon={<Mail size={20} />}
  error="Email inválido"
  placeholder="seu@email.com"
/>
```

---

### PasswordInput
```tsx
import { PasswordInput } from "@/components/ui"

<PasswordInput 
  error="Senha obrigatória"
  placeholder="Mínimo 8 caracteres"
/>
```

---

### Card
```tsx
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from "@/components/ui"

<Card>
  <CardHeader>
    <CardTitle>Título</CardTitle>
  </CardHeader>
  <CardContent>
    Conteúdo
  </CardContent>
  <CardFooter>
    Rodapé
  </CardFooter>
</Card>
```

---

### Alert
```tsx
import { Alert, AlertTitle, AlertDescription } from "@/components/ui"

<Alert variant="success">
  <AlertTitle>Sucesso!</AlertTitle>
  <AlertDescription>Sua ação foi concluída.</AlertDescription>
</Alert>
```

**Variantes:** `default`, `success`, `destructive`, `warning`, `info`

---

### Spinner
```tsx
import { Spinner } from "@/components/ui"

<Spinner size="lg" />
```

**Tamanhos:** `sm`, `md`, `lg`, `xl`

---

### Avatar
```tsx
import { Avatar, UserAvatar } from "@/components/ui"

<Avatar src="/photo.jpg" alt="João" size="lg" />
<UserAvatar size="md" />
```

**Tamanhos:** `sm`, `md`, `lg`, `xl`

---

### Badge
```tsx
import { Badge } from "@/components/ui"

<Badge variant="success">Ativo</Badge>
<Badge variant="orange">Novo</Badge>
<Badge variant="blue">Em andamento</Badge>
```

**Variantes:** `default`, `secondary`, `destructive`, `outline`, `success`, `warning`, `info`, `orange`, `blue`, `green`, `red`, `purple`

---

### Checkbox
```tsx
import { Checkbox } from "@/components/ui"

<Checkbox 
  label="Aceito os termos"
  error="Você deve aceitar os termos"
/>
```

---

### Label
```tsx
import { Label, Input } from "@/components/ui"

<Label htmlFor="email">Email</Label>
<Input id="email" />
```

---

## 🔧 Componentes Compartilhados

### DataRow
```tsx
import { DataRow } from "@/components/ui"

<DataRow 
  icon={<Mail size={15} />} 
  label="Email" 
  value="joao@exemplo.com" 
  mono 
/>
```

---

### StepIndicator
```tsx
import { StepIndicator } from "@/components/ui"

<StepIndicator current={2} total={3} />
```

---

## 🛠️ Funções Utilitárias

### cn (classnames)
```tsx
import { cn } from "@/lib/utils"

<Button className={cn(
  "flex items-center",
  isActive && "bg-orange-500"
)} />
```

Combina classes do Tailwind com suporte a condicionais.

---

## 📝 Padrões de Uso

### Boas Práticas

1. **Sempre usar TypeScript** - Todos os componentes são tipados
2. **Usar barrel exports** - Importar de `@/components/ui`
3. **Composição** - Componentes são compostos, não estendidos
4. **Props opcionais** - Sempre fornecer defaults razoáveis
5. **Acessibilidade** - Componentes incluem ARIA e keyboard support

### Exemplo de Uso

```tsx
import { 
  Button, 
  Input, 
  Card, 
  CardHeader, 
  CardTitle, 
  CardContent,
  Alert,
  Spinner,
  Label
} from "@/components/ui"

export function Example() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Cadastro</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <Label htmlFor="name">Nome</Label>
            <Input id="name" placeholder="Seu nome" />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="seu@email.com" />
          </div>
          <Alert variant="info">
            Preencha todos os campos obrigatórios.
          </Alert>
          <Button loading={false}>
            Enviar
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}
```

---

## 🔄 Próximos Passos

1. **Refatorar componentes existentes** - Substituir estilos inline pelos novos componentes
2. **Criar mais componentes** - Select, Textarea, Dialog, Modal, etc.
3. **Adicionar testes** - Jest + React Testing Library
4. **Documentação interativa** - Storybook
5. **Atomic Design** - Considerar separar em atoms, molecules, organisms