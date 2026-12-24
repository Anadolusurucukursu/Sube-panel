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
