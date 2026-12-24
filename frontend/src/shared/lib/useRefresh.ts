import { useReducer } from 'react';

// Ma'lumotlar keshi (store) React'dan tashqarida o'zgaradi — saqlangandan keyin sahifani qayta chizish uchun
export const useRefresh = () => useReducer((x: number) => x + 1, 0)[1];
