import VideoLesson from './VideoLesson'
import { cozumVideosu } from '../data/content'

export default function CozumSayfasi({ grade, anahtar }: { grade: number; anahtar: string }) {
  const video = cozumVideosu(grade, anahtar)
  const ana = import.meta.env.BASE_URL
  return (
    <main className="cozum-sayfa">
      <header className="cozum-sayfa-ust">
        <img src={`${ana}shercan-logo.png`} alt="" />
        <div><b>Kimya Koçum</b><span>{grade}. sınıf · Yazılı hazırlık çözümü</span></div>
      </header>
      {video ? (
        <section className="cozum-sayfa-video">
          <h1>{video.baslik ?? 'Çözüm videosu'}</h1>
          <VideoLesson video={video} />
        </section>
      ) : (
        <section className="cozum-sayfa-yok"><p>Bu sorunun çözüm videosu bulunamadı.</p></section>
      )}
      <a className="btn-primary cozum-sayfa-devam" href={ana}>Kimya Koçum'da çalışmaya devam et ›</a>
    </main>
  )
}
