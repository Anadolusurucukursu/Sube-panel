# Direksiyon sınavı oyunu: çalışma özeti

Düzenlemeden önce yalnız bunu oku; eski sohbeti ve bütün kodu taramaya gerek yok. Haritanın, arabanın ve dokuların nasıl üretildiği `araclar/OKU.md` içindedir, yalnız gerekirse aç.

**Oyun:** İstanbul'daki gerçek bir sınav güzergâhında (6,5 km) Clio 4 ile 3B sürüş ve sınav. three.js r170, derleme adımı yok. Telefon, bilgisayar ve USB direksiyon seti; iç ve dış kamera; günün her saati ve on bir hava durumu.
**Durum (26 Aralık 2026):** İstenen işler bitti. Dal: `claude/clever-noether-4vvg2t`. `main`'e gönderme, istenmeden PR açma.
**Canlı sayfa = commit `093453d`** (sayfayı her güncellediğinde bu satırı yenile).

## Kurallar

- Türkçe yaz, "sen" de. Token tutumlu çalış: kısa yaz, tek betik, az ve küçük resim, alt ajan yok.
- Güzergâhın orta çizgisi ve sınav alanları yerinden oynamaz.
- Oyuna ve depoya gerçek firma, marka, okul, belediye, kişi adı, plaka, telefon, karekod girmez. Büyük yapılarda yalnız "AVM" ve "üniversite" yazar, biçimleri aynı kalır. Yol levhaları, sokak ve semt adları serbest.
- Kullanıcının fotoğraf ve videoları yalnız bakıp ölçmek içindir; oyuna ve depoya konmaz. Depo herkese açıktır: kişisel bilgi yazma.
- Trafik az. Kaldırım kenarında duran araç çoğalmaz. Paralel park alanının yanındaki şeritten araç geçmez.
- Uyarılar ekranın ortasına gelmez, telefonda üstte boşluk kalmaz, gölge titremez, aynalar akıcıdır.
- Eğitmen tuşu yok. Kursiyer kayıtları yalnız tarayıcıda durur.
- Kullanıcının Drive'ında arama yapma. Ücretli üretim araçlarını istenmeden kullanma.

## Güzergâh (s: baştan metre, o: orta çizgiden sağa + metre)

| s | Yer | Ayrıntı dosyası |
| --- | --- | --- |
| 158-240 | Kalkış, Peyami Safa Cd. | |
| 240-800 | Küçük Halkalı Cd., Oğuzhan Sk.; U dönüşü 536-636, L park 618-702 | `yama_tasocagi.js` (700'den sonra) |
| 800-1006 | Ordu Cd. batı ucu | `yama_tasocagi.js` |
| 1006-2850 | Taşocağı Yolu; ışıklar 1100, 1284, 2275; yol çalışması 1644-2196; viyadük 2300-2445; otoyol ayrımı 2710 | `yama_tasocagi.js` |
| 2850-3400 | Otoyol yan yolu | |
| 3404-3922 | Peyami Safa Cd. girişi; ışık 3790 | |
| 3922-4055 | Üniversite göbeği | `yama_safa.js` |
| 4055-4666 | Peyami Safa Cd.; ani fren 4455-4640 | `yama_safa.js` |
| 4666-4766 | Göbek | `yama_ordu.js` |
| 4766-5467 | Ordu Cd.; paralel park 4768-4880, yokuş 5125-5240, geri gidiş 5355-5475 | `yama_ordu.js` |
| 5467-5955 | Göbek, Dilmenler Cd. | `yama_dilmenler.js` |
| 5955-6519 | Üniversite göbeği, Peyami Safa Cd. ikinci geçiş (ilk geçişin s'i + 2050), bitiş 6360-6462 | `yama_safa.js` |

## Hangi istek hangi dosyada

| İstek | Yer |
| --- | --- |
| Bir yerdeki bina, ağaç, levha, duvar, çit | `yama_*.js` (yerleşim); yapının çizimi `tasocagi, ordu, safa, dilmenler, cadde, kuleler, nirengi, universite.js` |
| Trafik miktarı | `ana.js` `TRAFIK`; davranış `trafik.js` |
| Sürüş hissi | `fizik.js` `CLIO`; tuşlar `ayak.js` |
| Sınav kuralı, puan, sesli talimat | `sinav.js` (`DONUS`, görevler); örnek sürücü `oto.js`; yayalar `yaya.js` |
| Menü, gösterge, uyarı, kamera, ayna | `index.html`, `ana.js` |
| Hava ve saat | sayılar `kosul.js`, çizim `hava.js` ve `silecek.js`, panel `secim.js` |
| Kursiyer kaydı, tekrar izleme | `kursiyer.js`, `tekrar.js` |
| Direksiyon seti | `takim.js`, ekranı `kurulum.js` |
| Ses | `ses.js` |
| Clio dışı / içi | `clio.js` + `araclar/clio` / `kabin.js` + `araclar/blender/kabin.py` |
| Levha ve ilan resimleri | `ilan.js`, `doku.js` |
| Zemin, yol çizgisi, köprü, gölge | `dunya.js`, `kaldirim.js`, `golge.js` |

## Çalışma sırası

`dene.sh` = `araclar/deneme/dene.sh`; seçenekler dosyanın başında. Önce `export GECICI=<geçici klasör>`.

1. **Bul:** `dene.sh nerede 2340 2400 -12 14` o aralıktaki her nesneyi ve onu koyan kodu (`dosya:satır:sütun`) verir.
2. **Değiştir:** Satırlar çok uzundur, dosyayı baştan sona okuma. `cut -c` ile sütunun çevresine bak, `araclar/deneme/degistir.py` ile değiştir.
3. **Bak:** `dene.sh basla`, sonra `dene.sh cek ad 2300:0:0 2340:0:20` (s:o:açı, açı sağa +). `EN=700` resmi küçültür, `AYAR='{"saat":21,"hava":"yagmur"}'` koşulu değiştirir.
4. **Dene:** `dene.sh sinav "1:9:13:acik 2:14:20:yagmur"`: 100 puan, elendi false, icice 0, BOZUK 0 olmalı. Yola ya da trafiğe dokunduysan `trafik`, büyük işte `tam`, `yuk`, `lint` da.
5. **Kaydet:** commit, aynı dala push, `dene.sh bitir`.
6. **Sayfayı güncelle:** Kullanıcının gizli sayfası "Direksiyon sınavı güzergâhı". `list_artifacts` (query: Direksiyon) adresini, `get_artifact` sürümünü verir. Küçük değişiklikte `edit_version` yeter (`path: js/x.js`, aynı eski ve yeni metin). Çok dosyada `publish_files`; ondan önce istenen `list_files` çıktısı çok uzundur. Dosyalar: `git diff --name-only <canlı commit> HEAD -- sinav-oyunu | grep -v "araclar/\|CLAUDE.md"`. Kullanıcıya "güncelledim" de.
7. **Bilgisayar dosyası:** istenirse `dene.sh tek`, sonra dosyayı gönder.

## Yerleşim kodu (`yama_*.js`)

Bütün işlevler açıklamalarıyla `js/yama.js` 22-80. satırlardadır; parça adları `js/esya.js` başında, yapı adları `grep -n "^export const [A-Z]* = {" js/*.js` ile çıkar.

- Yön `d`: `PI` bize bakar, `SAG` sağdaki nesne yola bakar, `SOL` soldaki nesne yola bakar, 0 gidiş yönü.
- Ağaç türleri: 0 ıhlamur, 1 sarı akçaağaç, 2 meşe, 3 servi, 4 çalı, 5 kızıl erik, 6 fıstık çamı, 7 ladin, 8 kavak, 9 gürgen, 10 çiçekli, 11 sonbahar çınarı, 12 seyrek.
- `bolge` virajda kendini kesebilir: en çok 100 m'lik parçalar kullan. `yeni` çokgeni saat yönünün tersine sıralanır.
- Renk çarpanı yalnız koyultur ve ekranda daha doygun görünür: açık ton seç. Ton yoksa `undefined` yaz, `null` değil.
- `yama_*.js` three.js kullanan dosyaları içe aktaramaz. Tek satırlık kodda `//` satırın kalanını yutar.
- `W.walls[30]`, `yap(72, …)` gibi sıra numaraları `dunya.json`'a bağlıdır; onu yeniden üretirsen hepsini denetle.
- Bina yüzü atlası (80 katman) doludur.

## Bilinen eksikler

- Gerçek telefonda hız ölçülmedi. En ağır yer Ordu Cd. (s 5200, yaklaşık 4,5 milyon üçgen, "yüksek" ayarda).
- Kayıtlarda net görünmeyen yerler ve bazı bina boyları tahminîdir.
- Kullanıcıdan bilgi gelirse değişecekler (sorup durma): yol çalışması kalktıysa s 1644-2196; U dönüşü hatasının elenme sayılıp sayılmayacağı; direksiyon setinin modeli.
