import './style.css';

function basla() {
  const tarih = new Date().toLocaleDateString('tr-TR', { weekday: 'long', day: 'numeric', month: 'long' });
  document.getElementById('tarih').textContent = tarih;
}

basla();
