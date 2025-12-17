# React + Vite + TypeScript Implementation

## Network Tensor System for Modern Web Applications

This folder contains the production-grade React implementation of the Network Tensor system, built with TypeScript, Vite, and React hooks.

---

## 📁 Structure

```
react-vite/
└── src/
    └── network-tensor/
        ├── types/              # TypeScript type definitions
        │   ├── index.ts
        │   ├── request.types.ts
        │   ├── response.types.ts
        │   ├── transform.types.ts
        │   ├── error.types.ts
        │   └── state.types.ts
        ├── core/               # Core execution classes
        │   ├── NetworkTensorExecutor.ts
        │   ├── RequestBuilder.ts
        │   ├── ResponseTransformer.ts
        │   ├── ErrorHandler.ts
        │   └── StateManager.ts
        ├── hooks/              # React hooks
        │   └── index.ts
        ├── context/            # React context
        │   ├── NetworkTensorContext.ts
        │   └── NetworkTensorProvider.tsx
        ├── config/             # Configuration
        │   └── defaultConfig.ts
        └── index.ts            # Main exports
```

---

## 🚀 Quick Start

### Installation

```bash
# Copy the network-tensor folder to your project
cp -r react-vite/src/network-tensor your-project/src/

# Install peer dependencies (if not already installed)
npm install react
```

### Basic Usage

```tsx
import { NetworkTensorProvider, useQuery } from './network-tensor';

// Wrap your app
function App() {
  return (
    <NetworkTensorProvider>
      <UserList />
    </NetworkTensorProvider>
  );
}

// Use in components
function UserList() {
  const { data, isLoading, error } = useQuery('/api/users');

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;

  return (
    <ul>
      {data?.map(user => (
        <li key={user.id}>{user.name}</li>
      ))}
    </ul>
  );
}
```

---

## 📖 API Reference

### Hooks

#### `useQuery<T>(input, options?)`

Fetches data and manages loading/error states.

```tsx
const {
  data,           // T | undefined
  error,          // NetworkTensorError | null
  isLoading,      // boolean
  isFetching,     // boolean
  isError,        // boolean
  isSuccess,      // boolean
  isStale,        // boolean
  status,         // 'idle' | 'loading' | 'error' | 'success'
  refetch,        // () => Promise<ExecutionResult<T>>
  remove,         // () => void
} = useQuery<User[]>('/api/users', {
  enabled: true,
  refetchInterval: 30000,
  refetchOnWindowFocus: true,
  staleTime: 60000,
  onSuccess: (data) => console.log('Loaded:', data),
  onError: (error) => console.error('Failed:', error),
});
```

#### `useMutation<TData, TVariables>(mutationFn, options?)`

Handles data mutations (POST, PUT, DELETE).

```tsx
const {
  data,           // TData | undefined
  error,          // NetworkTensorError | null
  isLoading,      // boolean
  isError,        // boolean
  isSuccess,      // boolean
  mutate,         // (variables: TVariables) => void
  mutateAsync,    // (variables: TVariables) => Promise<TData>
  reset,          // () => void
} = useMutation(
  (user: CreateUserInput) => ({
    url: '/api/users',
    method: 'POST',
    body: user,
  }),
  {
    onSuccess: (data) => {
      // Invalidate and refetch
    },
  }
);

// Usage
mutate({ name: 'John', email: 'john@example.com' });
```

#### `useLazyQuery<T>(input, options?)`

Query that doesn't execute until triggered.

```tsx
const [search, { data, isLoading }] = useLazyQuery('/api/search');

// Execute on demand
<button onClick={() => search()}>Search</button>
```

#### `useNetworkState()`

Access network metrics and state.

```tsx
const {
  totalRequests,
  successCount,
  errorCount,
  consecutiveErrors,
  averageLatency,
  cacheHitRate,
  circuitBreakerOpen,
} = useNetworkState();
```

---

### Provider Configuration

```tsx
<NetworkTensorProvider
  config={{
    request: {
      resource: {
        baseUrl: 'https://api.example.com',
      },
      authentication: {
        type: 'bearer',
        token: 'your-token',
      },
    },
    transport: {
      timing: {
        timeout: 10000,
        maxRetries: 2,
      },
    },
    cache: {
      enabled: true,
      defaultTtl: 300000,
    },
  }}
>
  <App />
</NetworkTensorProvider>
```

---

## 🔧 Configuration

### API Configuration

```tsx
import { createApiConfig } from './network-tensor';

const config = createApiConfig('https://api.example.com', 'bearer-token');

<NetworkTensorProvider config={config}>
  ...
</NetworkTensorProvider>
```

### Scraping Configuration

```tsx
import { createScrapingConfig } from './network-tensor';

const config = createScrapingConfig([
  { name: 'title', pattern: '<title>([^<]+)</title>', flags: 'i' },
  { name: 'price', pattern: '\\$([\\d.]+)', flags: 'g' },
]);
```

---

## 📊 TypeScript Support

Full TypeScript support with comprehensive type definitions:

```tsx
import type {
  NetworkTensorConfig,
  ExecutionResult,
  UseQueryOptions,
  UseMutationResult,
} from './network-tensor';

// Generic type inference
const { data } = useQuery<User[]>('/api/users');
// data is User[] | undefined

// Mutation with types
const mutation = useMutation<User, CreateUserInput>(
  (input) => ({ url: '/api/users', method: 'POST', body: input })
);
// mutation.mutate expects CreateUserInput
// mutation.data is User | undefined
```

---

## 🔬 Advanced Usage

### Custom Interceptors

```tsx
const { addInterceptor } = useNetworkTensor();

// Add auth token to all requests
useEffect(() => {
  const removeInterceptor = addInterceptor('request', (request, config) => ({
    ...request,
    headers: {
      ...request.headers,
      'X-Custom-Header': 'value',
    },
  }));

  return removeInterceptor;
}, []);
```

### Direct Executor Access

```tsx
const { executor } = useNetworkTensor();

// Execute directly without hooks
const result = await executor.execute({
  url: '/api/endpoint',
  method: 'POST',
  body: { data: 'value' },
});
```

### Conditional Fetching

```tsx
const [userId, setUserId] = useState<number | null>(null);

const { data } = useQuery(`/api/users/${userId}`, {
  enabled: userId !== null, // Only fetch when userId is set
});
```

---

## 🔗 Related

- [Main Documentation](../README.md)
- [Network Tensor Theory](../docs/NETWORK_TENSOR_THEORY.md)
- [Google Apps Script Implementation](../google-apps-script/README.md)
