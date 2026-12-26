#!/bin/bash
# Denetim, resim ve sınav araçları. Çıktılar $GECICI klasörüne yazılır (verilmezse /tmp/sinav-oyunu).
#   dene.sh basla | bitir                 sayfa sunucusu (8123) ve iki çekim sunucusu (8131, 8132); bitir yalnız bunları kapatır
#   dene.sh nerede s0 s1 [o0 o1]          o aralıkta ne var, hangi kod koymuş (dosya:satır:sütun)
#   dene.sh cek ad s:o:açı ...            sözdizimi ve veri denetimi, sayfayı yenile, resimleri çek, tek sayfada topla ($GECICI/ad.jpg). ic@s:o:açı araç içi, dis@s:o:açı dışarıdan
#   dene.sh sinav "tohum:araç:saat:hava ..."   tarayıcısız tam sınavlar, dördü birden (hava: acik parcali kapali ruzgar sis ciseleme yagmur saganak firtina dolu kar)
#   dene.sh trafik s [o] [sn]             oyuncu orada dururken çevredeki trafik: binişme, takılma, yol dışına taşma
#   dene.sh tam                           gerçek sayfada örnek sürücüyle tam sınav (yaklaşık bir dakika)
#   dene.sh yuk s ...                     o noktalarda çizim çağrısı ve bin üçgen
#   dene.sh lint | tek                    eslint; tek dosyalık sürümü üretip ağ kapalıyken açma denemesi
B=$(cd "$(dirname "$0")" && pwd); export GECICI=${GECICI:-/tmp/sinav-oyunu} NODE_PATH=${NODE_PATH:-$(npm root -g)}; mkdir -p "$GECICI"; cd "$GECICI" || exit 1; is=$1; shift
iste() { curl -s -m "${SURE:-110}" --data-binary "${3:-}" "http://localhost:$1/$2"; }
denetle() { for f in "$B"/../../js/*.js; do node --check "$f" || return 1; done; node "$B/denetle.mjs"; }
case $is in
  basla) for q in "sunucu sunucu.mjs" "8131 foto.mjs 8131" "8132 foto.mjs 8132"; do read -r ad b p <<< "$q"; kill -0 "$(cat "$ad.pid" 2>/dev/null)" 2>/dev/null && continue; nohup node "$B/$b" $p > "$ad.log" 2>&1 & echo $! > "$ad.pid"; done
    for p in 8131 8132; do for _ in $(seq 60); do iste $p '' | grep -q hazır && break; sleep 1; done; cat $p.log; done ;;
  bitir) for p in 8131 8132; do iste $p son; echo; done; p=$(cat sunucu.pid 2>/dev/null); ps -p "${p:-0}" -o cmd= | grep -q deneme/sunucu.mjs && kill "$p" && echo "sayfa sunucusu kapandı"; rm -f ./*.pid ;;
  nerede) node "$B/nerede.mjs" "$@" ;;
  cek) denetle || exit 1; ad=$1; shift; n=$(( ($# + 1) / 2 )); (iste 8131 ac "${AYAR:-}"; iste 8131 gor "${ad}_a ${*:1:n}") > a.txt 2>&1 & (iste 8132 ac "${AYAR:-}"; [ $# -gt $n ] && iste 8132 gor "${ad}_b ${*:n+1}") > b.txt 2>&1 & wait; cat a.txt b.txt | cut -c1-300
    iste 8131 topla "$ad ${SUTUN:-2} ${EN:-900} $(ls "$ad"_a_*.png "$ad"_b_*.png 2>/dev/null | tr '\n' ' ')"; rm -f "$ad"_[ab]_*.png; echo "$GECICI/$ad.jpg" ;;
  sinav) mkdir -p sinav; rm -f sinav/*.txt; printf '%s\n' $1 | xargs -P 4 -I{} bash -c 'IFS=: read -r t n s h <<< "{}"; KOSUL=$s:$h timeout 58 node "'"$B"'/sinav.mjs" - "$t" "$n" > "sinav/${h}_${s}_$t.txt" 2>&1'
    for f in sinav/*.txt; do echo "$(basename "$f" .txt): $(tail -n 1 "$f" | cut -c1-200)"; grep -E '"t":"(hata|elendi)|TAKILDI|Error' "$f" | head -n 4 | cut -c1-300; done ;;
  trafik) node "$B/trafik.mjs" 4 18 "$1" "${2:--20}" "${3:-300}" ;;
  tam) node "$B/tamsinav.mjs" ic az ;;
  yuk) iste 8131 yuk "$*" ;;
  lint) cd "$B/../.." && npx --yes eslint@9 -c araclar/deneme/eslint.config.mjs js ;;
  tek) node "$B/../tekdosya.mjs" "$GECICI/direksiyon-sinavi.html" && node "$B/tek.mjs" "$GECICI/direksiyon-sinavi.html" ;;
  *) sed -n 2,12p "$B/dene.sh" ;;
esac
