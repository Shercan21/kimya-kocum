import { useState } from 'react'
import Icon from './Icon'
import VideoLesson from './VideoLesson'
import { cozumVideosu, yaziliCozumAnahtari } from '../data/content'

// Yazılı senaryo sorusunun altında “Çözümü izle” düğmesi; o sorunun çözüm videosu panelden yüklenmişse görünür.
export default function YaziliCozumVideosu({ grade, baglam }: { grade: number; baglam: string }) {
  const [acik, setAcik] = useState(false)
  const video = cozumVideosu(grade, yaziliCozumAnahtari(baglam))
  if (!video) return null
  return acik ? (
    <div className="cozum-video yazili-cozum-video">
      <VideoLesson video={video} />
      <button type="button" className="btn-secondary" onClick={() => setAcik(false)}>Videoyu kapat</button>
    </div>
  ) : (
    <button type="button" className="video-watch-button" onClick={() => setAcik(true)}>
      <Icon name="play" size={14} /> Çözümü izle
    </button>
  )
}
