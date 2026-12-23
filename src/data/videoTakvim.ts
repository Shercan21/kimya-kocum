import { isTeacher, readHesap } from './cloud'

// Ders videolarının açılış takvimi (2026-2027 kimya yıllık planı).
// Video, konunun işlendiği ilk haftanın pazartesi sabahı 06:00'da (Türkiye saati) açılır.
// Listede olmayan videolar yüklendiği anda açıktır. Öğretmen hesabı hepsini her zaman görür.
const ACILIS: Record<string, string> = {
  '9|2.1.4': '2027-01-11',
  '9|2.1.5': '2027-02-08',
  '9|2.1.6-A': '2027-02-15',
  '9|2.1.6-B': '2027-02-15',
  '9|2.2.1-A': '2027-02-22',
  '9|2.2.1-B': '2027-02-22',
  '9|2.2.2': '2027-03-15',
  '9|2.2.3-A': '2027-03-22',
  '9|2.2.3-B': '2027-04-05',
  '9|2.2.3-C': '2027-04-19',
  '9|2.2.3-D': '2027-04-26',
  '9|3.1.1': '2027-05-17',
  '9|3.1.2': '2027-05-31',
  '9|3.1.3': '2027-05-31',
  '10|1.2.4': '2027-01-04',
  '10|2.1.1': '2027-01-11',
  '10|2.1.2': '2027-02-08',
  '10|2.1.3': '2027-02-15',
  '10|2.1.4': '2027-03-01',
  '10|2.1.5': '2027-03-15',
  '10|2.1.6': '2027-03-29',
  '10|2.1.7': '2027-04-12',
  '10|2.1.8': '2027-04-26',
  '10|3.1.1': '2027-05-10',
  '10|3.1.2': '2027-05-31',
  '11|2.1.4': '2027-01-04',
  '11|2.1.5': '2027-01-11',
  '11|2.2.1': '2027-02-15',
  '11|2.2.2': '2027-02-22',
  '11|2.2.3': '2027-02-22',
  '11|2.2.4': '2027-03-15',
  '11|2.2.5': '2027-03-22',
  '11|2.2.6': '2027-04-05',
  '11|2.2.7': '2027-04-12',
  '11|2.3.1': '2027-04-19',
  '11|2.3.2': '2027-04-26',
  '11|3.1.1': '2027-05-10',
  '11|3.1.2': '2027-05-24',
  '11|3.1.3': '2027-05-31',
}

const AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık']

export function videoAcilisi(grade: number, kod: string): Date | null {
  const gun = ACILIS[`${grade}|${kod}`]
  return gun ? new Date(`${gun}T06:00:00+03:00`) : null
}

// Açılış tarihi gelmemişse tarih döner; açıksa (ya da öğretmense) null.
export function videoKilidi(grade: number, kod: string, simdi = Date.now()): Date | null {
  const t = videoAcilisi(grade, kod)
  if (!t || simdi >= t.getTime()) return null
  try { if (isTeacher(readHesap())) return null } catch { /* hesap okunamazsa öğrenci gibi davran */ }
  return t
}

export function acilisYazi(t: Date): string {
  const d = new Date(t.getTime() + 3 * 3600_000)
  return `${d.getUTCDate()} ${AYLAR[d.getUTCMonth()]} Pazartesi`
}
