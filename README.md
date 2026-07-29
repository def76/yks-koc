# YKS Koçu — Prototip

## Kurulum
```bash
npm install
npm run dev
```

Tarayıcıda http://localhost:5173 açılır.

## Sonraki adım: backend bağlantısı
`src/App.jsx` içindeki `SAMPLE_UNIVERSITIES` sabiti şu an örnek/temsili veri.
Gerçek YÖK Atlas verisiyle çalışan bir backend kurduğunda, `Universiteler`
bileşenindeki bu sabiti bir `fetch()` çağrısıyla değiştir.
