import { api } from './client';

// Fase 8: mascote pinguim, Loja dos criadores (a Praça tem API própria: /api/plaza).

// ---- Mascote pinguim ----
export const getPetCatalog = () => api.get('/pets/catalog').then((r) => r.data);
export const getMyPet = () => api.get('/pets/me').then((r) => r.data);
export const updateMyPet = (data) => api.patch('/pets/me', data).then((r) => r.data);
export const careForPet = () => api.post('/pets/me/care').then((r) => r.data);
export const buyPetAccessory = (id) => api.post(`/pets/me/accessories/${encodeURIComponent(id)}/buy`).then((r) => r.data);
export const equipPetAccessory = (slot, accessoryId) => api.post('/pets/me/equip', { slot, accessoryId }).then((r) => r.data);
export const getUserPet = (userId) => api.get(`/pets/user/${encodeURIComponent(userId)}`).then((r) => r.data);

// ---- Criações compradas (a Loja dos criadores saiu em dez/2026; o que já foi
// comprado continua: figurinhas no seletor e emojis no chat) ----
export const listCreatorStickers = () => api.get('/creator-shop/stickers').then((r) => r.data);
export const getCreatorEmojiMap = () => api.get('/creator-shop/emoji-map').then((r) => r.data);
