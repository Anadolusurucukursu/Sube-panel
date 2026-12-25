# Harita nasıl üretiliyor

`dunya.json`, buradaki betiklerle açık verilerden üretilir. Oyunun çalışması için bu klasöre gerek yoktur.

1. `veri_indir.py <tema> <tür> <x0> <y0> <x1> <y1>`: Overture Maps (OpenStreetMap) verisini `map/` klasörüne indirir. Gereken türler: `transportation segment`, `transportation connector`, `buildings building`, `buildings building_part`, `base land`, `base land_use`, `base infrastructure`.
2. Yükseklik: Copernicus DEM GLO-30, `Copernicus_DSM_COG_10_N41_00_E028_00_DEM.tif` dosyası `map/dem.tif` olarak kaydedilir.
3. `rota.py`: sınav güzergâhını yol ağından çıkarır, `map/route2.json` yazar.
4. `build.py <çıktı>`: yolları, kaldırımları, çizgileri, binaları, levhaları ve trafik yollarını kurar.

Python paketleri: numpy, scipy, shapely, rasterio, pyarrow, mapbox_earcut, matplotlib.

Yerel koordinat: metre, x doğu, y kuzey, başlangıç noktası 41.0535 K, 28.8195 D.

# Tek dosyalık sürüm

`node araclar/tekdosya.mjs <çıktı.html>` oyunu haritası, dokuları ve yazı tipleriyle tek bir HTML dosyasına koyar. Dosya internet ve sunucu olmadan, çift tıklayınca Chrome ya da Edge'de açılır; kurs bilgisayarı ve USB direksiyon seti için düşünüldü. Node 18 ve npm gerekir (esbuild'i npx indirir).

# Araba

`clio/` klasöründeki gövde, teker ve dokular `araclar/clio` içindeki betiklerle üretilir:

- `cd araclar/clio && python uret.py`: gövde ağı ve dokular (yaklaşık bir dakika).
- `python teker.py`: tekerlek.

Gövdenin ölçüleri `nokta*.py` (fotoğraflarda okunan noktalar), `cozum.json` (kamera çözümü) ve `egriler.json` (gövde çizgileri) dosyalarındadır; fotoğrafların kendisi kullanılmaz ve depoda yoktur. Gövde biçimi değişirse önce `egri.py`, sonra `oturt.py` çalıştırılır, `ag.npz` yenilenir. Boya, lamba ve yazılar `boya2.py` ile `far.py` içindedir.

Python paketleri: numpy, scipy, opencv-python-headless, pillow, trimesh, embreex, rtree, fonttools, brotli.

# Blender

`araclar/blender/kopru.py` oyundaki arabayı Blender'a alır ve Blender'daki örgüyü oyunun biçimine geri çevirir. Blender'ı ayrıca kurmak gerekmez, kendisi bir Python paketidir: Python 3.13 ile `pip install bpy==5.3.1`.

- `python kopru.py sina`: arabayı alır, geri yazar, farkı ölçer (0 mm olmalı).
- `python kopru.py resim araba.png 28`: Cycles ile resim. Sayı bakış açısıdır; 0 tam arka, 90 yan, 180 tam ön.
- `python kopru.py blend araba.blend`: Blender programında açılacak dosya.

Kod içinden `oku`, `parca`, `orgu` (oyundan Blender'a) ve `geri` (Blender'dan oyuna) kullanılır.

# Gece ve yağmur

Menüdeki iki seçim (`zaman`, `hava`) `js/ana.js` içindeki `havaKur` ile görüntüye, yolun tutuşuna ve trafiğe birlikte uygulanır.

- `js/hava.js`: sokak lambaları (tepeden bakan ışık haritası), farlar, ıslak yoldaki yansımalar, ışık haleleri ve yağmur. Işıklar three.js ışığı değildir; standart malzemelerin okuduğu ortak değerlerdir, gündüz açık havada hiç çalışmazlar.
- `js/silecek.js`: silecekler ve camdaki damlalar.
- `js/fizik.js` içindeki `ISLAK`: ıslak yolda tutunma. 50 km/sa hızdan tam frenle duruş kuruda yaklaşık 11 m, ıslakta 17 m.
- `js/sinav.js` içindeki `#isikSilecek`: gece ve yağmurda far, yağmurda silecek açık değilse 10 puan.

# Yayalar, kursiyer kayıtları, tekrar

- `js/yaya.js` ve `js/insan.js`: yaya geçitlerinden karşıya geçenler. Geçitlerin yeri `GECIT` listesindedir.
- `js/kursiyer.js`: ad, puan ve hatalar yalnız o tarayıcının `localStorage` alanında durur (`sinav-oyunu-kursiyer`); hiçbir yere gönderilmez, tarayıcı verisi silinirse kaybolur.
- `js/tekrar.js`: hatadan önceki on saniyenin kaydı ve oynatılması.
