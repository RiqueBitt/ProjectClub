import { useEffect, useMemo } from 'react';

// Link "blob:" pra prévia de um arquivo local, criado UMA vez por arquivo e
// liberado quando o arquivo troca ou o componente sai. (Chamar
// URL.createObjectURL direto no corpo do componente cria um link novo a
// cada render e nunca solta a memória da imagem.)
export default function useObjectUrl(file) {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return url;
}
