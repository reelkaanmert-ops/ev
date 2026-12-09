import ecza from './ecza.js';
import yiyecek from './yiyecek.js';
import fatura from './fatura.js';
import gelir from './gelir.js';
import alis from './alis.js';

export const moduller = [ecza, yiyecek, fatura, gelir, alis];
export const modulBul = (id) => moduller.find((m) => m.id === id);
