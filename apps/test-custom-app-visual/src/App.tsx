import { useState } from 'react';

const fran = (window as unknown as { __FRAN_API__?: {
  showNotification: (opts: { title: string; message: string }) => void;
  closeWindow: () => void;
} }).__FRAN_API__;

declare const __APP_ID__: string;
const APP_ID = __APP_ID__;

function App() {
  const [count, setCount] = useState(0);

  return (
    <div style={{ padding: '2rem', fontFamily: 'sans-serif' }}>
      <h1>{APP_ID}</h1>
      <p>Edit <code>src/App.tsx</code> to get started.</p>
      <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem' }}>
        <button onClick={() => setCount(c => c + 1)}>
          Count: {count}
        </button>
        <button onClick={() => fran?.showNotification({ title: APP_ID, message: `Count is ${count}` })}>
          Notify count
        </button>
        <button onClick={() => fran?.closeWindow()}>
          Close window
        </button>
      </div>
    </div>
  );
}

export default App;
