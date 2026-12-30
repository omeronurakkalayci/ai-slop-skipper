# AI Slop Skipper — YouTube Shorts

[Türkçe](#ai-slop-skipper--youtube-shorts) | [English](#ai-slop-skipper--youtube-shorts-1)

YouTube Shorts'ta AI üretimi olma ihtimali bulunan videoları algılayıp atlamaya yardımcı olan bir tarayıcı eklentisi.

Eklenti; YouTube'un resmi AI etiketlerini, video sayfasındaki bilgileri ve düzenleyebileceğiniz anahtar kelimeleri kullanır. Eşleşme bulduğunda videoda kısa bir **AI SLOP** uyarısı gösterir ve sonraki Short'a geçer.

## Özellikler

- Eklentiyi açıp kapatma
- YouTube'un resmi AI etiketlerini kontrol etme
- Başlık, açıklama ve kanal bilgilerinde özelleştirilebilir anahtar kelime eşleştirmesi
- İsteğe bağlı deneysel sayfa verisi kontrolü
- **Yukarı kaydırma (geri dönüş) koruması:** Az önce otomatik atladığınız bir videoya yukarı kaydırarak (veya yukarı ok tuşuyla) dönerseniz eklenti bu videoyu tekrar otomatik olarak atlamaz; videoyu inceleyebilirsiniz. Sadece manuel olarak yeni bir videoya geçtiğinizde normal algılama devam eder.
- **Kırmızı uyarı çerçevesini açıp kapatma:** Anahtarı kapattığınızda AI videosu algılandığında kırmızı çerçeve ve "AI SLOP" bildirimi gösterilmeden sessizce ve doğrudan sonraki videoya geçilir (sessiz atlama modu).
- **Video bitince otomatik sonraki Short'a geçme (Auto-Advance):** Aktif oynatılan videonun süresi doğal olarak bittiğinde (döngüye girmeden hemen önce veya `ended` anında) bir sonraki Short'a geçer. Videoyu duraklattıysanız veya ortasından geri sardıysanız tetiklenmez; video başına yalnızca bir kez geçiş yapılır.
- **Kanal Beyaz Listesi (Whitelist) ve Kara Liste (Blacklist):** Aktif Short'un kanalını tek tıkla listeden birine ekleyebilirsiniz. Beyaz listedeki kanalların videolarında AI kelimesi veya etiketi geçse bile **asla** atlama yapılmaz; kara listedeki kanalların videoları kelime/etiket beklemeden **doğrudan** atlanır. Listeler altta etiket (chip) olarak görünür ve `×` ile kaldırılır.
- **Dışlama (istisna) kelimeleri:** Belirlediğiniz kelimelerden biri başlık, açıklama veya etiketlerde tam kelime olarak geçiyorsa, algılama kelimeleri geçse bile video **atlanmaz**. Resmi YouTube AI etiketi varsa yine de atlanır.
- **Son atlanan 5 video geçmişi:** Tanılama bölümünün altında başlığını, neden atlandığını (`Etiket: AI`, `Kelime: #yapayzeka`, `Kara Liste: @kanal`…) gösteren kompakt bir liste. Başlığa tıkladığınızda ilgili Short yeni sekmede açılır.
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
- Kırmızı uyarı çerçevesini açıp kapatabilir (kapalıyken sessiz atlama modu),
- Video bitince otomatik olarak sonraki Short'a geçmeyi açıp kapatabilir,
- Deneysel sayfa verisi kontrolünü etkinleştirip devre dışı bırakabilir,
- Algılama kelimelerini düzenleyip kaydedebilir,
- Dışlama kelimelerini düzenleyip kaydedebilir,
- Aktif Short'un kanalını **Kanalı Hariç Tut (Beyaz Liste)** veya **Kanalı Her Zaman Atla (Kara Liste)** butonuyla ekleyebilir, listeden çıkarabilir,
- Son atlanan 5 videoyu görüntüleyebilir, başlığa tıklayarak yeni sekmede açabilir veya `×` ile kaydı silebilir,
- Atlanan video sayacını sıfırlayabilir,
- Aktif Short için tanılama durumunu inceleyebilirsiniz.

Anahtar kelimeler satır veya virgülle ayrılabilir. Eşleşme tam kelime/ifade bazında yapılır; örneğin `ai`, `AI video` ifadesinde eşleşir ancak `openai` içinde eşleşmez. Dışlama kelimeleri de aynı tam kelime kuralıyla çalışır: listeden bir kelime metinde geçiyorsa atlama yapılmaz (resmi YouTube AI etiketi bu kuralı aşar).

Beyaz liste, kara listeden önce değerlendirilir ve geri dönüş (yukarı kaydırma) koruması her iki listenin de önündedir: incelemek için döndüğünüz bir video, listede olsa bile o ziyaret boyunca otomatik olarak atlanmaz.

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
- **Scroll-up (go-back) protection:** if you return to a video that was just skipped automatically by scrolling up (or pressing the up arrow), the extension will not skip it again, so you can inspect it. Normal detection resumes only when you manually move on to a new video.
- **Toggle the red warning frame:** with the switch off, no red frame or "AI SLOP" badge is shown — the extension advances to the next Short silently and directly (silent skip mode).
- **Auto-advance when a video ends:** when the active video reaches the end of its natural playback (just before it loops, or on the `ended` event), the extension moves to the next Short. It does not trigger if you paused the video or rewound it manually, and it fires only once per video.
- **Channel whitelist and blacklist:** add the active Short's channel to either list with one click. Videos from whitelisted channels are **never** skipped even when they contain AI words or labels, while videos from blacklisted channels are skipped **immediately**, without waiting for keyword or label detection. Lists appear as chips below and can be removed with `×`.
- **Exclusion (exception) keywords:** if one of the words you define appears as a whole word in the title, description, or tags, the video is **not** skipped even when detection keywords match. Videos with an official YouTube AI label are still skipped.
- **Recent 5 skipped videos:** a compact list under the diagnostics section showing each video's title and why it was skipped (`Label: AI`, `Keyword: #ai`, `Blacklist: @channel`…). Click a title to open that Short in a new tab.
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
- Toggle the red warning frame (turning it off enables silent skip mode).
- Toggle auto-advance to the next Short when a video ends.
- Toggle the experimental page-data check.
- Edit and save detection keywords.
- Edit and save exclusion keywords.
- Add the active Short's channel to the **Whitelist** or **Blacklist**, or remove it from a list.
- Review the last 5 skipped videos, click a title to open it in a new tab, or clear an entry with `×`.
- Reset the skipped-video counter.
- Review diagnostics for the active Short.

Keywords can be separated by new lines or commas. Matching uses whole words/phrases; for example, `ai` matches `AI video` but not `openai`. Exclusion keywords follow the same whole-word rule: if a word from the list appears in the text, no skip is performed (an official YouTube AI label still overrides this rule).

The whitelist is evaluated before the blacklist, and scroll-up protection takes precedence over both: a video you returned to in order to inspect it is not skipped automatically during that visit, even if it is on a list.

## Privacy and permissions

The extension stores settings and the counter in Chrome's local/synced storage. The basic check uses information visible on the YouTube page. When the experimental page-data check is enabled, the extension makes an additional request to the relevant YouTube Shorts page. The source code does not include a third-party analytics or telemetry service.

The manifest requests only the `storage` permission; the content script runs on YouTube pages.

## Contributing

For bug reports, feature suggestions, or code contributions, see [CONTRIBUTING.md](CONTRIBUTING.md).

## License

This project is licensed under the [MIT License](LICENSE).
