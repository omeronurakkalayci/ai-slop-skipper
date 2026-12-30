# AI Slop Skipper — YouTube Shorts

[Türkçe](#ai-slop-skipper--youtube-shorts) | [English](#ai-slop-skipper--youtube-shorts-1)

YouTube Shorts'ta AI üretimi olma ihtimali bulunan videoları algılayıp atlamaya yardımcı olan bir tarayıcı eklentisi.

Eklenti; YouTube'un resmi AI etiketlerini, video sayfasındaki bilgileri ve düzenleyebileceğiniz anahtar kelimeleri kullanır. Eşleşme bulduğunda videoda kısa bir **AI SLOP** uyarısı gösterir ve sonraki Short'a geçer.

## Özellikler

- Eklentiyi açıp kapatma
- YouTube'un resmi AI etiketlerini kontrol etme
- Başlık, açıklama ve kanal bilgilerinde özelleştirilebilir anahtar kelime eşleştirmesi
- İsteğe bağlı deneysel sayfa verisi kontrolü
- Atlanan video sayacı ve tanılama bilgileri
- Türkçe ve İngilizce AI etiketi ifadelerini tanıma

> **Not:** Bu eklenti AI üretimini kesin olarak belirleyemez. Resmi etiketlere ve eşleşen metinlere dayanır; yanlış pozitifler veya kaçırılan videolar olabilir. Sayfa verisi kontrolü deneysel bir seçenektir ve her Short için YouTube sayfasına ek bir istek yapar.

## Kurulum

1. Bu depoyu indirin veya klonlayın.
2. Chrome ya da Chromium tabanlı tarayıcınızda `chrome://extensions` sayfasını açın.
3. **Geliştirici modu**nu etkinleştirin.
4. **Paketlenmemiş öğe yükle** seçeneğine tıklayıp bu projenin klasörünü seçin.
5. YouTube Shorts sekmesini yenileyin.

Eklenti güncellendikten sonra `chrome://extensions` sayfasından yeniden yükleyip açık Shorts sekmesini yenilemeniz gerekebilir.

## Kullanım

YouTube'da bir Short açın. Eklenti varsayılan olarak etkindir. Araç çubuğundaki eklenti düğmesinden:

- Eklentiyi açıp kapatabilir,
- Deneysel sayfa verisi kontrolünü etkinleştirip devre dışı bırakabilir,
- Algılama kelimelerini düzenleyip kaydedebilir,
- Atlanan video sayacını sıfırlayabilir,
- Aktif Short için tanılama durumunu inceleyebilirsiniz.

Anahtar kelimeler satır veya virgülle ayrılabilir. Eşleşme tam kelime/ifade bazında yapılır; örneğin `ai`, `AI video` ifadesinde eşleşir ancak `openai` içinde eşleşmez.

## Gizlilik ve izinler

Eklenti, ayarları ve sayaç değerini Chrome'un yerel/senkronize depolama alanlarında tutar. Temel kontrol YouTube sayfasındaki görünür bilgileri kullanır. Deneysel sayfa verisi kontrolü açıkken, ek bilgi kontrolü için ilgili YouTube Shorts sayfasına istek gönderilir. Kaynak kodda üçüncü taraf bir analiz veya telemetri servisi bulunmaz.

Manifestte istenen tek izin `storage` iznidir; içerik betiği YouTube sayfalarında çalışır.

## Katkıda bulunma

Hata bildirimi, özellik önerisi veya kod katkısı için [CONTRIBUTING.md](CONTRIBUTING.md) dosyasına bakın.

## Lisans

Bu proje [MIT Lisansı](LICENSE) ile lisanslanmıştır.

---

# AI Slop Skipper — YouTube Shorts

A browser extension that helps identify and skip potentially AI-generated videos on YouTube Shorts.

The extension checks YouTube's official AI labels, information available on the video page, and customizable keywords. When it finds a match, it briefly displays an **AI SLOP** warning and advances to the next Short.

## Features

- Enable or disable the extension
- Check YouTube's official AI labels
- Match customizable keywords in titles, descriptions, and channel information
- Optional experimental page-data check
- Skipped-video counter and diagnostic information
- Recognition of AI-label phrases in Turkish and English

> **Note:** This extension cannot determine AI-generated content with certainty. It relies on official labels and matching text, so false positives and missed videos are possible. The experimental page-data check makes an additional request to the YouTube page for each Short.

## Installation

1. Download or clone this repository.
2. Open `chrome://extensions` in Chrome or a Chromium-based browser.
3. Enable **Developer mode**.
4. Click **Load unpacked** and select this project's folder.
5. Refresh your YouTube Shorts tab.

After updating the extension, you may need to reload it from `chrome://extensions` and refresh any open Shorts tab.

## Usage

Open a Short on YouTube. The extension is enabled by default. From the extension button in the browser toolbar, you can:

- Enable or disable the extension.
- Toggle the experimental page-data check.
- Edit and save detection keywords.
- Reset the skipped-video counter.
- Review diagnostics for the active Short.

Keywords can be separated by new lines or commas. Matching uses whole words/phrases; for example, `ai` matches `AI video` but not `openai`.

## Privacy and permissions

The extension stores settings and the counter in Chrome's local/synced storage. The basic check uses information visible on the YouTube page. When the experimental page-data check is enabled, the extension makes an additional request to the relevant YouTube Shorts page. The source code does not include a third-party analytics or telemetry service.

The manifest requests only the `storage` permission; the content script runs on YouTube pages.

## Contributing

For bug reports, feature suggestions, or code contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is licensed under the [MIT License](LICENSE).
