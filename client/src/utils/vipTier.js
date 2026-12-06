import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../store/useStore';

// Plano de assinatura "efetivo" na sua tela: o de verdade, ou "Grátis" quando
// o Modo desenvolvedor está vendo o servidor como não assinante.
export function useVipTier() {
  const { user } = useAuth();
  const asFree = useStore((s) => s.devAsFree);
  const real = user?.supporterTier || 'NONE';
  return asFree ? 'NONE' : real;
}
export const isVip = (tier) => tier === 'SUBSCRIBER' || tier === 'SUPER';
