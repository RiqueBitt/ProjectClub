import { useNavigate } from 'react-router-dom';
import BlackoutFeature from '../components/games/BlackoutFeature.jsx';

// Aba do BLACKOUT (dez/2026, pedido do dono): o RPG do clube saiu do Game Hub
// e ganhou lugar próprio na barra lateral. Aqui: abrir mesa, compêndio e as
// suas mesas (o compêndio em si continua em /compendio-blackout).
export default function BlackoutHubPage() {
  const navigate = useNavigate();
  return (
    <div className="bo-hub-page" style={{ padding: '24px clamp(12px, 3vw, 32px) 40px', overflowY: 'auto', height: '100%', boxSizing: 'border-box' }}>
      <BlackoutFeature navigate={navigate} />
    </div>
  );
}
