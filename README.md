# NEXUS · Yaşayan Mekân

Işıklı uçlar sekiz koldan birini büyütür. Alttaki yön tuşları veya 1–8 ile kol seç. Kolu uzat düz bir parça ekler. Kır ve uzat, seçilen açıyı son doğrultuya ekler. Yükselme her yeni parça için düşey farkı belirler. Bir adım yatayda 5 m ilerler. Her kol sekiz adım alır. Hafıza sayfa açıkken saklanır. Geri al en son eklemeyi kaldırır. Temizle tüm kolları başlangıca döndürür. Dışarıda sürükleyerek döndür ve tekerlekle yaklaş. İçeri gir ile merkezden yürü. Otomatik tur seçili kolu takip eder. Darbe merkezden yayılır.

## Avuç içi menüsü

Quest Browser’da HTTPS ile aç, el takibini etkinleştir ve Enter VR seç. Sol veya sağ elini açıp avucunu yüzüne çevir. Panel avucun 3,5 cm üzerinde belirir. Diğer elinin işaret parmağını panelin önünden düğmeye doğru yaklaştır. Sarı nokta parmak konumunu gösterir. Yeni dokunuş için parmağını panelden yaklaşık 4 cm uzaklaştır. Avucunu çevirerek kapat. Menü açıkken parmak sıkıştırma ile gezinme durur.

Kol değiştir sekiz yön arasında geçiş yapar. Uzat seçilen yolu düz devam ettirir. Kır ve uzat form panelindeki açıyı kullanır. Yükseklik sonraki uzatma için 0, +1,5 ve −1,5 m arasında geçiş yapar. Darbe ışık dalgası gönderir. Geri al son eklemeyi kaldırır.

## GitHub Pages

1. GitHub'da herkese açık bir depo oluştur. ZIP'i açıp içindeki dosyaları doğrudan ana dizine yükle. index.html kökte olmalı. Nexus deposunda dosyalar hazırsa bu adımı atla.
2. Settings → Pages → Deploy from a branch → main → /(root) → Save.
3. Yayın tamamlandığında Visit site bağlantısını kopyala. Nexus için beklenen adres https://mytharrowemjan.github.io/Nexus/
4. Aynı HTTPS adresini bilgisayarda Chrome veya Edge ile, gözlükte Quest Browser ile aç. Derleme gerekmez. Three.js 0.169.0 ve kamera modeli internet üzerinden yüklenir.

## Kullanım ve doğrulama

- W/S veya yukarı/aşağı ile yürü, A/D veya sağ/sol ile dön. Sürükleyerek bak. Ayarlardan hızları ve dalga genliğini değiştir. Konumu sıfırla ile başlangıca dön.
- Kamerayı aç ve izin ver. Önizlemede el noktalarını kontrol et. Kamera görüntüsü tarayıcıda işlenir. Kapat düğmesi akışı sonlandırır.
- Quest 3 ayarlarından el takibini etkinleştir, kumandaları bırak, zemini doğrula ve Enter VR düğmesine bas. El takibi ve yerel zemin desteği gerekir. VR'da kamera kapanır. Başını çevirerek görüşün doğal kaldığını kontrol et. Sistem menüsünden VR'dan çıkınca masaüstüne dönersin.
- Her iki ortamda başparmakla işaret parmağını birleştirerek ilerle, yüzük parmağıyla sola ve serçeyle sağa dön. Bırakınca veya el kaybolunca o elin komutu kesilir. Klavye ve otomatik tur bağımsızdır.
- Önce tutulan temas korunur. Yeni temasta en yakın uç seçilir. Eşitlikte sıra işaret, yüzük, serçedir. Bilek ile orta parmak kökü uzaklığına göre eşikler 0,29 ve 0,42. İki elin çelişen komutları hareketi durdurur.
- Kamera izni alınamazsa site izinlerini ve HTTPS adresini kontrol et. 404 durumunda Pages dalını, kök klasörü ve yayın durumunu kontrol et.

## Ölçek ve model

space.js içinde scale=70 ve eye=1.60. Bir dünya birimi bir metredir. Ölçüler önce 70'e bölünerek maket koordinatlarına yazılır. 1,60 m göz yüksekliği makette 0,02286 birimdir. model grubu 70 ile büyütülür. Yürüyüş şeridi 2,70 m genişliğindedir. 1:70 metre cinsinden GLB/GLTF eklerken GLTFLoader ile yüklenen sahneyi model grubuna ekle. Tam boy metre modelini doğrudan scene içine yerleştir.

Oyuncu grubu model dışında ve gerçek ölçektedir. Masaüstü göz yüksekliği eye ile belirlenir. VR'da local-floor ve gerçek baş pozu kullanılır. Yürüyüş hızı m/s, dönüş °/s cinsindendir. Sanal dönüş başın düşey ekseni etrafındadır. Yürüyüş yatay görüş doğrultusunu izler.

Gerçek Quest 3'te el eklemleri, fiziksel ölçek, performans, oturumdan çıkış ve gerçek masaüstü kamera takibi ayrıca doğrulanmalıdır.
