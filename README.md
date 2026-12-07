# NEXUS · Yaşayan Geçit

Dalgalanan yüzeyin 3, 7, 11 ve 17 frekanslı bileşenleri geçit boyunca yayılır. Darbe düğmesi bulunduğun noktadan çekirdeğe doğru bir dalga yollar. Otomatik tur başlangıçtan çekirdeğe ilerler. Ortam sessizdir.

## GitHub Pages

1. GitHub'da herkese açık bir depo oluştur. ZIP'i açıp içindeki dosyaları doğrudan ana dizine yükle. index.html kökte olmalı. P-ano deposunda dosyalar hazırsa bu adımı atla.
2. Settings → Pages → Deploy from a branch → main → /(root) → Save.
3. Yayın tamamlandığında Visit site bağlantısını kopyala. P-ano için beklenen adres https://mytharrowemjan.github.io/P-ano/
4. Aynı HTTPS adresini bilgisayarda Chrome veya Edge ile, gözlükte Quest Browser ile aç. Derleme gerekmez. Three.js 0.169.0 ve kamera modeli internet üzerinden yüklenir.

## Kullanım ve doğrulama

- W/S veya yukarı/aşağı ile yürü, A/D veya sağ/sol ile dön. Sürükleyerek bak. Ayarlardan hızları ve dalga genliğini değiştir. Konumu sıfırla ile başlangıca dön.
- Kamerayı aç ve izin ver. Önizlemede el noktalarını kontrol et. Kamera görüntüsü tarayıcıda işlenir. Kapat düğmesi akışı sonlandırır.
- Quest 3 ayarlarından el takibini etkinleştir, kumandaları bırak, zemini doğrula ve Enter VR düğmesine bas. El takibi ve yerel zemin desteği gerekir. VR'da kamera kapanır. Başını çevirerek görüşün doğal kaldığını kontrol et. Sistem menüsünden VR'dan çıkınca masaüstüne dönersin.
- Her iki ortamda başparmakla işaret parmağını birleştirerek ilerle, yüzük parmağıyla sola ve serçeyle sağa dön. Bırakınca veya el kaybolunca o elin komutu kesilir. Klavye ve otomatik tur bağımsızdır.
- Önce tutulan temas korunur. Yeni temasta en yakın uç seçilir. Eşitlikte sıra işaret, yüzük, serçedir. Bilek ile orta parmak kökü uzaklığına göre eşikler 0,29 ve 0,42. İki elin çelişen komutları hareketi durdurur.
- Kamera izni alınamazsa site izinlerini ve HTTPS adresini kontrol et. 404 durumunda Pages dalını, kök klasörü ve yayın durumunu kontrol et.

## Ölçek ve model

space.js içinde scale=70 ve eye=1.60. Bir dünya birimi bir metredir. Ölçüler önce 70'e bölünerek maket koordinatlarına yazılır. 1,60 m göz yüksekliği makette 0,02286 birimdir. model grubu 70 ile büyütülür. 1 m zemin ızgarası ve kapıdaki 10 cm işaretler referanstır. 1:70 metre cinsinden GLB/GLTF eklerken GLTFLoader ile yüklenen sahneyi model grubuna ekle. Tam boy metre modelini doğrudan scene içine yerleştir.

Oyuncu grubu model dışında ve gerçek ölçektedir. Masaüstü göz yüksekliği eye ile belirlenir. VR'da local-floor ve gerçek baş pozu kullanılır. Yürüyüş hızı m/s, dönüş °/s cinsindendir. Sanal dönüş başın düşey ekseni etrafındadır. Yürüyüş yatay görüş doğrultusunu izler.

Gerçek Quest 3'te el eklemleri, fiziksel ölçek, performans, oturumdan çıkış ve gerçek masaüstü kamera takibi ayrıca doğrulanmalıdır.
