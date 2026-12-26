# Satırlar çok uzun olduğu için dosyayı okumadan metin değiştirir. Her eski metin tam bir kez (ya da verilen sayıda) geçmeli; biri bile tutmazsa hiçbir şey yazılmaz.
#   python3 - <<'S'
#   import sys; sys.path.insert(0, 'araclar/deneme'); from degistir import degistir
#   degistir('js/yama_ordu.js', [('eski', 'yeni'), ('eski2', 'yeni2', 3)])
#   S
from pathlib import Path
KOK = Path(__file__).resolve().parents[2]


def degistir(dosya, liste):
    p = KOK / dosya
    t = p.read_text(encoding='utf8')
    hata = []
    for eski, yeni, *n in liste:
        n = n[0] if n else 1
        c = t.count(eski)
        if c != n:
            hata.append(f'{dosya}: {c}/{n} kez: {eski[:90]!r}')
        t = t.replace(eski, yeni)
    if hata:
        raise SystemExit('\n'.join(hata))
    p.write_text(t, encoding='utf8')
    print(dosya, len(liste), 'değişiklik')
