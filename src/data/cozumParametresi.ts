// Föydeki karekodla açılan tek çözüm sayfası: ?cozum=<sınıf>-<anahtar> (ör. ?cozum=9-yz-kwd2g)
export function cozumParametresi(): { grade: number; anahtar: string } | null {
  const p = new URLSearchParams(window.location.search).get('cozum') || ''
  const m = /^(9|10|11|12)-(yz-[a-z0-9]{2,12})$/.exec(p)
  return m ? { grade: Number(m[1]), anahtar: m[2] } : null
}
