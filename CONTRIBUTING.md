# Katkıda Bulunma

[Türkçe](#katkıda-bulunma) | [English](#contributing)

Katkılarınızı memnuniyetle karşılıyoruz. Hata bildirimi, iyileştirme önerisi veya kod değişikliği göndermeden önce lütfen aşağıdaki adımları izleyin.

## Hata bildirme ve öneriler

- Yeni bir bildirim açmadan önce mevcut bildirimleri kontrol edin.
- Sorunu yeniden oluşturmak için gereken adımları ve beklenen davranışı açıklayın.
- Tarayıcı ve sürümünü, eklenti sürümünü ve ilgili Shorts sayfası davranışını belirtin.
- Tanılama bilgileri yardımcı olabilir; paylaşmadan önce kişisel veya hassas bilgileri kaldırın.

## Değişiklik gönderme

1. Depoyu fork'layın ve değişiklikleriniz için ayrı bir dal oluşturun.
2. Değişikliği mümkün olduğunca dar kapsamlı tutun ve mevcut kod biçimini izleyin.
3. Yeni bağımlılık eklemeden önce bunun gerçekten gerekli olduğundan emin olun.
4. Değişikliği yerel olarak doğrulayın:
   - Eklentiyi `chrome://extensions` üzerinden yeniden yükleyin.
   - YouTube Shorts sayfasını yenileyin.
   - Eklentinin açma/kapama, anahtar kelime kaydetme ve tanılama işlevlerini kontrol edin.
   - Algılama değişikliklerinde resmi etiket, eşleşen kelime, eşleşme olmayan içerik ve sonraki videoya geçiş davranışını deneyin.
5. Değişikliğin amacını, kullanıcıya etkisini ve yaptığınız kontrolleri pull request açıklamasında belirtin.

Bu depoda şu anda otomatik test komutu tanımlı değildir. Doğruladığınız adımları pull request açıklamasında açıkça yazın.

## Kod ve iletişim ilkeleri

- Mevcut davranışları koruyun; istekle ilgisiz düzenlemelerden kaçının.
- Kullanıcıya görünen metinleri Türkçe ve kısa tutun.
- AI algılamasının kusursuz olmadığını göz önünde bulundurun; doğrulanmamış kesinlik iddiaları eklemeyin.
- Pull request'leri küçük, anlaşılır ve incelenebilir tutun.

Katkı göndererek, katkınızın proje [MIT Lisansı](LICENSE) kapsamında dağıtılmasını kabul etmiş olursunuz.

---

# Contributing

Contributions are welcome. Before reporting a bug, suggesting an improvement, or submitting a code change, please follow the guidance below.

## Bug reports and suggestions

- Check existing reports before opening a new one.
- Describe the steps needed to reproduce the issue and the expected behavior.
- Include your browser and version, extension version, and relevant behavior on the Shorts page.
- Diagnostics may be useful; remove personal or sensitive information before sharing them.

## Submitting changes

1. Fork the repository and create a separate branch for your changes.
2. Keep changes focused and follow the existing code style.
3. Make sure a new dependency is necessary before adding it.
4. Verify your changes locally:
   - Reload the extension from `chrome://extensions`.
   - Refresh a YouTube Shorts page.
   - Check the enable/disable, keyword saving, and diagnostics features.
   - For detection changes, test official labels, matching keywords, non-matching content, and advancing to the next video.
5. In your pull request, explain the purpose and user impact of the change, and list the checks you performed.

There is currently no automated test command configured in this repository. Clearly describe the steps you verified in your pull request.

## Code and communication

- Preserve existing behavior and avoid unrelated changes.
- Keep user-facing text concise and in Turkish.
- Remember that AI detection is imperfect; do not make unsupported claims of certainty.
- Keep pull requests small, clear, and easy to review.

By submitting a contribution, you agree that it may be distributed under the project's [MIT License](LICENSE).
