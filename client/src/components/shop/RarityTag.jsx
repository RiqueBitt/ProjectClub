import { isRarity, RARITY_LABEL } from '../../utils/shopRarity';
import '../../styles/rarity-tag.css';

// Letreiro da raridade (Comum, Raro, Épico, Mítico, Lendário, Ultra
// Lendário): texto de verdade com degradê e sombra, nítido em qualquer
// tamanho (no lugar das imagens). `size`: tamanho da letra em px.
export default function RarityTag({ rarity, size = 16, className = '' }) {
  if (!isRarity(rarity)) return null;
  return (
    <span className={`rarity-tag r-${rarity}${className ? ` ${className}` : ''}`} style={{ '--rt-size': `${size}px` }} title={`Raridade: ${RARITY_LABEL[rarity]}`}>
      {RARITY_LABEL[rarity]}
    </span>
  );
}
