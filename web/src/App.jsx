import './App.css'
import { Routes, Route } from 'react-router-dom';

import NotFound from './pages/System/NotFound';

function HomeTeste() {
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>Argo Goblin 🪙</h1>
      <p>Bem-vindo ao ecossistema de gestão comercial para RPGs.</p>
      <p>Fundo Branco Perolado e Detalhes em Prata em breve!</p>
    </div>
  );
}

function App() {

  return (
    <Routes>
      <Route path="/" element={<HomeTeste />} />
      <Route path="*" element={<NotFound />} /> 
    </Routes>
  )
}

export default App
