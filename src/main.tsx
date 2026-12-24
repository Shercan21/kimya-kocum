import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import DomainMigration from './components/DomainMigration'
import { loadPublishedCurriculum } from './data/content'
import { startCloud } from './data/cloud'
import CozumSayfasi from './components/CozumSayfasi'
import { cozumParametresi } from './data/cozumParametresi'

// Hesaptan başka cihazın verisi geldiyse uygulama yeni veriyle yeniden açılır.
startCloud(() => window.location.reload())

// Föy karekodu (?cozum=…) yalnız o sorunun çözüm videosunu açar; uygulamanın geri kalanı yüklenmez.
const cozum = cozumParametresi()
void loadPublishedCurriculum().then(() => createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {cozum ? <CozumSayfasi grade={cozum.grade} anahtar={cozum.anahtar} /> : (
      <>
        <DomainMigration />
        <App />
      </>
    )}
  </StrictMode>,
))

// Service worker yalnızca derlenmiş sürümde (npm run build / preview)
// çalışır; geliştirme sırasında eski dosyaların önbellekte kalmasını önler.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Kayıt başarısız olsa da uygulama normal çalışmaya devam eder.
    })
  })
}

// Videolarda sağ tık menüsünü (“Videoyu farklı kaydet”) kapat: ders ve kısa videolar indirilemesin.
document.addEventListener('contextmenu', e => {
  const t = e.target as Element | null
  if (t && t.closest && t.closest('video, .video-frame, .kisa-cerceve, .kisa-kapak')) e.preventDefault()
}, { capture: true })
