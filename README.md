# Niko AI

<p align="center">
  <strong>Türkçe düşünen, kâğıda yazan yapay zekâ asistanı.</strong><br>
  Gemini 2.5 Flash · FastAPI · Supabase PostgreSQL · Vercel
</p>

<p align="center">
  <a href="https://niko-with-gemini.vercel.app"><img alt="Canlı uygulama" src="https://img.shields.io/badge/canl%C4%B1%20uygulama-niko--with--gemini.vercel.app-2145d8?style=for-the-badge"></a>
  <a href="docs/media/niko-showcase.mp4"><img alt="Tanıtım filmi" src="https://img.shields.io/badge/tan%C4%B1t%C4%B1m%20filmi-50%20sn%20%C2%B7%201080p-16181c?style=for-the-badge"></a>
</p>

<p align="center">
  <img alt="sürüm" src="https://img.shields.io/badge/s%C3%BCr%C3%BCm-1.0.2-2145d8">
  <img alt="python" src="https://img.shields.io/badge/Python-3.10-3776AB?logo=python&logoColor=white">
  <img alt="fastapi" src="https://img.shields.io/badge/FastAPI-0.104+-009688?logo=fastapi&logoColor=white">
  <img alt="gemini" src="https://img.shields.io/badge/Gemini-2.5%20Flash-4285F4?logo=google&logoColor=white">
  <img alt="supabase" src="https://img.shields.io/badge/Supabase-PostgreSQL-3ECF8E?logo=supabase&logoColor=white">
  <img alt="vercel" src="https://img.shields.io/badge/Vercel-Serverless-000000?logo=vercel&logoColor=white">
  <img alt="lisans" src="https://img.shields.io/badge/Lisans-MIT-C2432E">
</p>

<p align="center">
  <a href="docs/media/niko-showcase.mp4">
    <img src="docs/media/niko-preview.gif" alt="Niko AI tanıtım filmi" width="720">
  </a>
  <br>
  <sub>Önizleme 13 sn · film 50 sn · 1080p · Türkçe seslendirme: Antalia-2 Mini</sub>
</p>

---

<details>
<summary><strong>İçindekiler</strong></summary>

- [Genel bakış](#genel-bakış)
- [Öne çıkanlar](#öne-çıkanlar)
- [Ekran görüntüleri](#ekran-görüntüleri)
- [Mimari](#mimari)
- [Sohbet akışı](#sohbet-akışı)
- [Kimlik doğrulama](#kimlik-doğrulama)
- [Veri modeli](#veri-modeli)
- [Dağıtım](#dağıtım)
- [API](#api)
- [Yerel kurulum](#yerel-kurulum)
- [Güvenlik ve sınırlar](#güvenlik-ve-sınırlar)
- [Tasarım sistemi](#tasarım-sistemi)
- [Proje yapısı](#proje-yapısı)

</details>

---

## Genel bakış

Niko AI, Google Gemini 2.5 Flash üzerine kurulmuş, tamamen Türkçe bir yapay zekâ asistanıdır. Web arayüzü, yönetici paneli ve Android uygulaması aynı FastAPI backend'ini kullanır; kullanıcılar, sohbet oturumları ve mesajlar Supabase PostgreSQL üzerinde kalıcı olarak saklanır.

Arayüzün adı **Mürekkep & Kâğıt**. Fikir basit: yapay zekâ yanıtları bir sohbet balonuna değil, okunabilir bir sayfaya yazılmış gibi görünsün. Uzun yanıtlar serif, kod blokları monospace, vurgular mürekkep kobaltı. Aynı dil giriş, doğrulama ve yönetim ekranlarında da sürer.

Proje Vercel'de serverless olarak çalışacak şekilde tasarlanmıştır: `api/index.py` yalnızca bir ASGI köprüsüdür, uygulama mantığının tamamı `main.py` içindedir. Böylece aynı kod hem yerelde `python main.py` ile hem de Vercel üzerinde çalışır.

| Konu | Tercih |
|---|---|
| **Model** | Gemini 2.5 Flash (`google-genai`) |
| **Backend** | FastAPI + Uvicorn |
| **Veritabanı** | Supabase PostgreSQL (HTTP üzerinden) |
| **Kimlik doğrulama** | JWT (HS256, 24 saat) + bcrypt |
| **E-posta** | Resend API, 6 haneli kod |
| **Arama** | DuckDuckGo web + haber araması |
| **İstemciler** | Web, PWA, Android (Java) |
| **Dağıtım** | Vercel Serverless Functions |

---

## Öne çıkanlar

### Sohbet deneyimi

- **Gerçek zamanlı akış.** Yanıtlar SSE ile parça parça gelir; kullanıcı beklemez, yazının oluşmasını izler.
- **Türkçe-first.** Sistem istemi, hata mesajları, tarih biçimleri ve örnek diyaloglar Türkçe için yazılmıştır.
- **Markdown + kod.** Başlıklar, listeler, tablolar, satır içi kod ve Prism ile renklendirilmiş kod blokları.
- **Kopyalanabilir kod.** Her kod bloğunun ve her mesajın yanında tek tıkla kopyalama.
- **Görsel desteği.** Base64 görseller Gemini'ye multimodal parça olarak gönderilir.
- **Akıllı arama.** Gerektiğinde DuckDuckGo web ve haber sonuçları bağlama eklenir; sonuçlar 5 dakika önbelleklenir.
- **Sohbet geçmişi.** Oturum listesi, oturum yükleme, tek tek veya toplu silme, Markdown olarak dışa aktarma.
- **Profil.** Görsel yükleme, ad-soyad, e-posta ve şifre güncelleme; kullanıcı adı değişince yeni JWT üretilir.

### Güvenlik ve yönetim

- **JWT oturumları.** `Authorization: Bearer <token>`; token 24 saat geçerlidir.
- **bcrypt hash.** Şifreler bcrypt ile hashlenir.
- **E-posta doğrulama.** 6 haneli kod, 5 dakika geçerlilik, 5 deneme hakkı, 60 saniye yeniden gönderme beklemesi.
- **Sağlayıcı beyaz listesi.** Gmail, Outlook, Yahoo, Yandex, iCloud, ProtonMail ve benzeri popüler servisler.
- **Hız sınırlama.** Uç noktaya göre ayrı kotalar; aşımda `429` ve `Retry-After`.
- **Güvenlik başlıkları.** `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`; üretimde HSTS.
- **Yönetici paneli.** Rol filtresi, sıralama, kullanıcı oluşturma/düzenleme/silme, maskeli şifre görünümü, 5 saniyede bir otomatik yenileme.
- **30 günlük geri alma.** Hesap silme işaretlenir; 30 gün içinde giriş yapılırsa geri açılır, sonra kalıcı olarak temizlenir.

### Arayüz ve erişilebilirlik

- **Açık ve koyu tema.** Tema tercihi `localStorage` içinde tutulur, ilk boyamadan önce uygulanır.
- **Responsive.** Masaüstünde üç sütun, mobilde çekmece menü ve kart düzeni.
- **Erişilebilirlik.** `aria-*` etiketleri, görünür odak halkaları, `prefers-reduced-motion` desteği, atlama bağlantısı.
- **PWA.** Service worker ve uygulama ikonu ile yüklenebilir web deneyimi.
- **Android.** Sesli komut (STT), metin okuma (TTS), arama, WhatsApp, alarm, medya ve sistem kontrolleri.

---

## Ekran görüntüleri

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/chat-thread-light.png" alt="Sohbet ekranı, açık tema" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/chat-thread-dark.png" alt="Sohbet ekranı, koyu tema" width="420"></td>
  </tr>
  <tr>
    <td align="center"><sub>Sohbet · açık tema</sub></td>
    <td align="center"><sub>Sohbet · koyu tema</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/chat-welcome-light.png" alt="Boş sohbet ekranı" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/chat-profile-light.png" alt="Profil penceresi" width="420"></td>
  </tr>
  <tr>
    <td align="center"><sub>Yeni sohbet</sub></td>
    <td align="center"><sub>Profil ve hesap ayarları</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/login-light.png" alt="Giriş ekranı, açık tema" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/login-dark.png" alt="Giriş ekranı, koyu tema" width="420"></td>
  </tr>
  <tr>
    <td align="center"><sub>Giriş · açık tema</sub></td>
    <td align="center"><sub>Giriş · koyu tema</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/signup-light.png" alt="Kayıt ekranı" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/verify-light.png" alt="E-posta doğrulama ekranı" width="420"></td>
  </tr>
  <tr>
    <td align="center"><sub>Kayıt</sub></td>
    <td align="center"><sub>E-posta doğrulama</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/admin-light.png" alt="Yönetici paneli, açık tema" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/admin-dark.png" alt="Yönetici paneli, koyu tema" width="420"></td>
  </tr>
  <tr>
    <td align="center"><sub>Yönetim · açık tema</sub></td>
    <td align="center"><sub>Yönetim · koyu tema</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="50%"><img src="docs/media/screenshots/admin-modal-light.png" alt="Yeni kullanıcı penceresi" width="420"></td>
    <td width="50%"><img src="docs/media/screenshots/admin-mobile-light.png" alt="Yönetici paneli, mobil" width="220"></td>
  </tr>
  <tr>
    <td align="center"><sub>Yeni kullanıcı</sub></td>
    <td align="center"><sub>Yönetim · mobil</sub></td>
  </tr>
</table>

<table>
  <tr>
    <td width="33%"><img src="docs/media/screenshots/chat-thread-mobile.png" alt="Mobil sohbet" width="220"></td>
    <td width="33%"><img src="docs/media/screenshots/login-mobile.png" alt="Mobil giriş" width="220"></td>
    <td width="33%"><img src="docs/media/screenshots/verify-mobile.png" alt="Mobil doğrulama" width="220"></td>
  </tr>
  <tr>
    <td align="center"><sub>Mobil sohbet</sub></td>
    <td align="center"><sub>Mobil giriş</sub></td>
    <td align="center"><sub>Mobil doğrulama</sub></td>
  </tr>
</table>

<sub>Tüm görseller 2× çözünürlükte alınmıştır. Klasör: <a href="docs/media/screenshots">docs/media/screenshots</a></sub>

---

## Bir kullanıcının yolculuğu

```mermaid
journey
    title Niko AI ile ilk sohbet
    section Keşif
      Siteyi aç: 5: Kullanıcı
      Tanıtımı oku: 4: Kullanıcı
    section Hesap
      Kayıt ol: 4: Kullanıcı
      E-postayı doğrula: 3: Kullanıcı, Resend
      Giriş yap: 5: Kullanıcı
    section Sohbet
      Soru sor: 5: Kullanıcı
      Akışlı yanıtı izle: 5: Kullanıcı, Gemini
      Kodu kopyala: 5: Kullanıcı
    section Devam
      Geçmişi aç: 4: Kullanıcı
      Markdown dışa aktar: 4: Kullanıcı
```

---

## Mimari

```mermaid
flowchart TB
    subgraph Clients["İstemciler"]
        WEB["Web arayüzü<br/>HTML · CSS · JS"]
        PWA["PWA<br/>service worker"]
        AND["Android<br/>Java · STT/TTS"]
    end

    subgraph Vercel["Vercel"]
        EDGE["api/index.py<br/>ASGI köprüsü"]
    end

    subgraph App["FastAPI · main.py"]
        MW["Middleware<br/>CORS · güvenlik · hız sınırı"]
        AUTH["AuthService"]
        CHAT["ChatService"]
        SEARCH["SearchService"]
        HIST["HistoryService"]
        ADMIN["AdminService"]
        MAIL["EmailVerificationService"]
        TTS["TTSService"]
    end

    subgraph Cloud["Yönetilen servisler"]
        DB[("Supabase<br/>PostgreSQL")]
        GEM["Google Gemini<br/>2.5 Flash"]
        DDG["DuckDuckGo"]
        RESEND["Resend"]
        SPEECH["Edge TTS"]
        RVC["Applio RVC<br/>opsiyonel"]
    end

    WEB --> EDGE
    PWA --> EDGE
    AND --> EDGE
    EDGE --> MW
    MW --> AUTH
    MW --> CHAT
    MW --> HIST
    MW --> ADMIN
    MW --> MAIL
    AUTH --> DB
    HIST --> DB
    ADMIN --> DB
    MAIL --> DB
    CHAT --> GEM
    CHAT --> SEARCH
    SEARCH --> DDG
    MAIL --> RESEND
    TTS --> SPEECH
    SPEECH --> RVC
```

Katmanların görevleri:

- **`static/`** — sunucu tarafında şablon motoru yoktur; HTML, CSS ve JS doğrudan servis edilir. Tema `tokens.css` içindeki CSS değişkenleriyle yönetilir.
- **`main.py`** — FastAPI uygulaması, Pydantic modelleri, servis sınıfları, middleware'ler ve tüm rotalar.
- **`database.py`** — Supabase REST API'sini saran ince bir veri erişim katmanı: `UserDB`, `ChatDB`, `EmailVerificationDB`.
- **`email_verification.py`** — kod üretimi, HTML e-posta şablonu, süre/deneme kontrolü ve Resend çağrısı.
- **`prompts.py`** — Niko'nun kişiliği, Türkçe dil kuralları, arama bağlamı ve tarih/saat biçimlendirmesi.
- **`api/index.py`** — Vercel'in beklediği `app` nesnesini dışa aktaran ince bir köprü.

---

## Sohbet akışı

```mermaid
sequenceDiagram
    autonumber
    actor U as Kullanıcı
    participant W as Web / Android
    participant API as FastAPI
    participant RL as RateLimiter
    participant H as HistoryService
    participant S as SearchService
    participant G as Gemini 2.5 Flash
    participant DB as Supabase

    U->>W: Mesaj + isteğe bağlı görsel
    W->>API: POST /chat (Bearer JWT)
    API->>RL: chat kotası (100 istek / 60 sn)
    RL-->>API: izin verildi
    API->>DB: Oturum yoksa yeni oturum aç
    API->>H: Kullanıcı mesajını kaydet
    alt Web araması açık veya otomatik algılandı
        API->>S: smart_search(mesaj)
        S-->>API: web + haber bağlamı
    end
    API->>G: generate_content_stream()
    loop Her metin parçası
        G-->>API: chunk
        API-->>W: data: {"type":"content"}
    end
    API->>H: Temizlenmiş bot yanıtını kaydet
    API-->>W: data: {"type":"done"}
    W-->>U: Markdown + kod olarak render
```

Akışın önemli noktaları:

1. **Oturum yönetimi.** `session_id` yoksa veya kullanıcıya ait değilse yeni oturum açılır.
2. **Bağlam zenginleştirme.** Web araması açıksa ya da mesaj güncel bir konuya değiniyorsa DuckDuckGo sonuçları isteme eklenir.
3. **Akış.** Gemini yanıtı SSE ile iletilir; ilk olay `session_id`, son olay `done` olur.
4. **Kalıcılık.** Kullanıcı mesajı istek başında, bot yanıtı akış bittikten sonra Supabase'e yazılır.
5. **Temizlik.** `clean_model_response()` düşünme etiketlerini ve model artefaktlarını ayıklar.

> Akışsız kullanım için aynı uç noktaya `stream: false` gönderilebilir. Bu durumda yanıt `{ reply, thought, audio, id }` biçiminde JSON olarak döner.

---

## Kimlik doğrulama

```mermaid
sequenceDiagram
    autonumber
    actor U as Kullanıcı
    participant W as signup.html
    participant API as FastAPI
    participant E as EmailVerificationService
    participant R as Resend
    participant DB as Supabase

    U->>W: E-posta, kullanıcı adı, şifre
    W->>API: POST /email/send-verification
    API->>E: 6 haneli kod üret
    E->>DB: email_verifications kaydı
    E->>R: HTML e-posta gönder
    R-->>U: Doğrulama kodu
    U->>W: Kodu gir
    W->>API: POST /email/verify
    API->>E: kod + süre + deneme sayısı
    E-->>API: doğrulandı
    W->>API: POST /register
    API->>DB: users kaydı (bcrypt hash)
    API-->>W: Kayıt başarılı
    W->>API: POST /login
    API-->>W: JWT (24 saat)
    W-->>U: Sohbet ekranı
```

Doğrulama kuralları:

| Kural | Değer |
|---|---|
| Kod uzunluğu | 6 hane |
| Geçerlilik | 5 dakika |
| Maksimum deneme | 5 |
| Yeniden gönderme aralığı | 60 saniye |
| Kullanıcı adı | 3–30 karakter, harfle başlar, `a-zA-Z0-9_` |
| Şifre | En az 8 karakter, büyük + küçük harf + rakam |
| Token ömrü | 24 saat |

E-posta alanı opsiyoneldir; ancak girildiğinde format ve sağlayıcı kontrolünden geçer. Desteklenmeyen bir alan adı `400` ile reddedilir.

---

## Veri modeli

```mermaid
erDiagram
    users ||--o{ chat_sessions : "sahip olur"
    chat_sessions ||--o{ chat_messages : "içerir"

    users {
        text username PK
        text password
        text plain_password
        text email UK
        text full_name
        boolean is_admin
        timestamptz created_at
        text profile_image
        timestamptz deleted_at
    }

    chat_sessions {
        uuid id PK
        text username FK
        text title
        timestamptz created_at
    }

    chat_messages {
        bigint id PK
        uuid session_id FK
        text role
        text content
        text thought
        timestamptz created_at
    }

    email_verifications {
        text email PK
        text code
        text username
        timestamptz expires_at
        timestamptz created_at
        integer attempts
        boolean verified
        timestamptz verified_at
    }
```

Tasarım notları:

- `users.username` birincil anahtardır. Kullanıcı adı değişince `ON UPDATE CASCADE` ile oturumlar da güncellenir.
- `chat_sessions` ve `chat_messages` ilişkisi `ON DELETE CASCADE` ile bağlıdır; kullanıcı silinince tüm geçmiş temizlenir.
- `chat_messages.role` yalnızca `user` veya `bot` değerini alabilir (`CHECK` kısıtı).
- `email_verifications` bağımsız bir tablodur; e-posta adresi anahtar olarak kullanılır.
- Sık sorgular için `email`, `username`, `created_at`, `session_id` ve `expires_at` alanlarında indeksler vardır.
- Supabase'e yalnızca backend `service_role` anahtarıyla erişilir; tablolarda RLS kapalıdır.

---

## Hesap yaşam döngüsü

```mermaid
stateDiagram-v2
    state "Aktif hesap" as Active
    state "E-posta doğrulandı" as Verified
    state "Oturum açık" as LoggedIn
    state "Silinmek üzere" as PendingDelete

    [*] --> Active: Kayıt
    Active --> Verified: 6 haneli kod
    Verified --> LoggedIn: /login
    LoggedIn --> Active: /logout
    LoggedIn --> PendingDelete: DELETE /me
    PendingDelete --> LoggedIn: 30 gün içinde giriş
    PendingDelete --> [*]: 30 gün sonra kalıcı silme
```

- `DELETE /me` hesabı hemen silmez; `deleted_at` alanını doldurur.
- 30 gün içinde giriş yapılırsa hesap otomatik olarak geri açılır.
- Süre dolduğunda uygulama başlangıcında `cleanup_deleted_accounts()` çalışır ve CASCADE ile tüm veriler silinir.
- Yönetici hesapları güvenlik nedeniyle kendi hesaplarını silemez.

---

## Akıllı arama

```mermaid
flowchart TD
    M["Kullanıcı mesajı"] --> Q{"web_search açık mı?"}
    Q -->|Evet| S["smart_search"]
    Q -->|Hayır| A{"should_auto_search"}
    A -->|Hayır| G["Gemini'ye doğrudan gönder"]
    A -->|Evet| S
    S --> C{"Sorgu kategorisi"}
    C -->|"finans / spor / haber"| WN["Web + haber araması"]
    C -->|"hava durumu"| W["Web araması · 3 sonuç"]
    C -->|"genel"| W5["Web araması · 5 sonuç"]
    WN --> P["Bağlam istemine ekle"]
    W --> P
    W5 --> P
    P --> G
```

- Selamlama ve kısa sohbetlerde arama atlanır.
- Finans, spor ve haber sorgularında web ve haber aramaları paralel çalışır.
- Sonuçlar 5 dakika, en fazla 100 sorgu boyunca önbelleklenir.
- Arama başarısız olursa sohbet durmaz; bağlam boş bırakılıp Gemini'ye devam edilir.

---

## Dağıtım

```mermaid
flowchart LR
    DEV["Geliştirici"] -->|git push| GH["GitHub"]
    GH -->|otomatik build| VERCEL["Vercel"]
    VERCEL --> STATIC["static/<br/>CDN"]
    VERCEL --> FN["api/index.py<br/>Serverless Function"]
    FN --> SUPA[("Supabase<br/>PostgreSQL")]
    FN --> GEM["Gemini API"]
    FN --> DDG["DuckDuckGo"]
    FN --> RESEND["Resend"]
    USER["Kullanıcı"] --> STATIC
    USER --> FN
```

### Vercel'e dağıtım

1. Depoyu fork edin veya kendi hesabınıza aktarın.
2. [Supabase](https://supabase.com) üzerinde bir proje oluşturun.
3. **SQL Editor** içinde [`setup_supabase.sql`](setup_supabase.sql) dosyasını çalıştırın.
4. Vercel'de **New Project** ile depoyu bağlayın.
5. **Environment Variables** bölümüne aşağıdaki değişkenleri ekleyin.
6. Deploy edin. `vercel.json`, `static/` isteklerini CDN'e, diğerlerini `api/index.py`'ye yönlendirir.

### Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
|---|:---:|---|
| `GEMINI_API_KEY` | ✅ | Google AI Studio anahtarı. Virgülle birden fazla anahtar verilebilir; ilk anahtar kullanılır. |
| `SUPABASE_URL` | ✅ | Supabase proje URL'si (`https://xxxx.supabase.co`). |
| `SUPABASE_SERVICE_KEY` | ✅ | `service_role` anahtarı. Yalnızca sunucuda tutulmalıdır. |
| `JWT_SECRET` | ✅ | Token imzalama anahtarı. Üretimde uzun ve rastgele olmalıdır. |
| `RESEND_API_KEY` | ⬜ | E-posta doğrulama için Resend anahtarı. |
| `SMTP_EMAIL` | ⬜ | Resend yoksa kullanılacak SMTP adresi. |
| `SMTP_PASSWORD` | ⬜ | SMTP şifresi. |
| `PRODUCTION` | ⬜ | `true` olduğunda HSTS başlığı eklenir. |
| `VERCEL` | otomatik | Vercel tarafından sağlanır; yerel dizin oluşturmayı atlar. |

---

## API

Tüm korumalı uç noktalar `Authorization: Bearer <token>` başlığı bekler. Yönetici uç noktaları ayrıca `is_admin` kontrolünden geçer.

### Sayfalar ve sistem

| Yöntem | Yol | Açıklama |
|---|---|---|
| `GET` | `/` | Sohbet arayüzü |
| `GET` | `/login`, `/signup`, `/verify` | Kimlik ekranları |
| `GET` | `/admin` | Yönetici paneli |
| `GET` | `/health` | Sağlık kontrolü |
| `GET` | `/models` | Kullanılabilir modeller (`gemini-2.5-flash`) |
| `GET` | `/search/status` | Arama servisi ve önbellek durumu |

### Kimlik ve profil

| Yöntem | Yol | Açıklama |
|---|---|---|
| `POST` | `/register` | Yeni kullanıcı kaydı |
| `POST` | `/login` | Giriş, JWT döner |
| `POST` | `/logout` | Çıkış onayı (JWT istemcide silinir) |
| `GET` | `/me` | Profil bilgisi |
| `PUT` | `/me` | Profil, şifre veya kullanıcı adı güncelleme |
| `DELETE` | `/me` | Hesabı 30 günlük silme sürecine alır |

### E-posta doğrulama

| Yöntem | Yol | Açıklama |
|---|---|---|
| `POST` | `/email/send-verification` | 6 haneli kod gönderir |
| `POST` | `/email/verify` | Kodu doğrular |
| `POST` | `/email/resend` | Kodu yeniden gönderir (60 sn bekleme) |
| `GET` | `/email/status/{email}` | Bekleyen doğrulama ve kalan deneme sayısı |

### Sohbet ve geçmiş

| Yöntem | Yol | Açıklama |
|---|---|---|
| `POST` | `/chat` | SSE akışlı veya JSON yanıt |
| `GET` | `/history` | Oturum listesi |
| `GET` | `/history/{session_id}` | Oturum mesajları |
| `DELETE` | `/history/{session_id}` | Tek oturumu siler |
| `DELETE` | `/history` | Tüm geçmişi siler |
| `GET` | `/export/{session_id}` | Markdown dışa aktarma |

### Yönetim

| Yöntem | Yol | Açıklama |
|---|---|---|
| `GET` | `/api/admin/users` | Kullanıcıları listeler; `sort_by`, `sort_order`, `filter_admin` |
| `GET` | `/api/admin/users/{username}` | Tek kullanıcı |
| `POST` | `/api/admin/users` | Yeni kullanıcı oluşturur |
| `PUT` | `/api/admin/users/{username}` | Kullanıcıyı günceller |
| `DELETE` | `/api/admin/users/{username}` | Kullanıcıyı siler |

---

## Yerel kurulum

### Gereksinimler

- Python 3.10+
- Supabase hesabı ve PostgreSQL projesi
- Google AI Studio'dan bir Gemini API anahtarı
- (Opsiyonel) Resend hesabı

### Adımlar

```bash
git clone https://github.com/Memati8383/niko-with-gemini.git
cd niko-with-gemini

python -m venv venv

# Windows
venv\Scripts\activate
# macOS / Linux
source venv/bin/activate

python -m pip install -r requirements.txt
```

Proje kökünde `.env` dosyası oluşturun:

```dotenv
GEMINI_API_KEY=AIzaSy...
SUPABASE_URL=https://xxxxxxxxxxxx.supabase.co
SUPABASE_SERVICE_KEY=eyJhbGci...
JWT_SECRET=uzun-ve-rastgele-bir-anahtar
RESEND_API_KEY=re_...
PRODUCTION=false
```

Supabase şemasını uygulayın:

```bash
# Supabase Dashboard → SQL Editor → setup_supabase.sql içeriğini çalıştırın
```

Uygulamayı başlatın:

```bash
python main.py
# veya Windows'ta tünel ve süreç yönetimi için:
sistemi_baslat.bat
```

Ardından `http://localhost:8001` adresini açın.

> **Not:** Eski `users.json` / `history/*.json` dosyaları yalnızca geçiş dönemi içindir. Güncel sürümde tüm veriler Supabase üzerinde tutulur. Mevcut JSON verilerini taşımak için `database.py` içindeki `migrate_json_to_supabase()` fonksiyonunu kullanabilirsiniz.

---

## Güvenlik ve sınırlar

### Hız sınırları

| Kapsam | Sınır | Pencere |
|---|---|---|
| Genel | 200 istek | 60 saniye |
| Giriş (`/login`) | 20 istek | 300 saniye |
| Kayıt (`/register`) | 10 istek | 3600 saniye |
| Sohbet (`/chat`) | 100 istek | 60 saniye |

Sayaçlar süreç başına bellekte tutulur. Serverless ortamda her soğuk başlangıçta sıfırlanabilir; kalıcı ve dağıtık bir kota için Redis benzeri bir depo önerilir.

### Alınan önlemler

- Şifreler bcrypt ile hashlenir; doğrulama bcrypt'in sabit zamanlı karşılaştırmasıyla yapılır.
- JWT `HS256` ile imzalanır ve 24 saat sonra geçersiz olur.
- E-posta kodları 5 dakika yaşar, 5 yanlış denemeden sonra kapanır.
- Doğrulama e-postaları yalnızca beyaz listedeki sağlayıcılara gönderilir.
- Tüm yanıtlara `X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection` ve `Referrer-Policy` eklenir.
- Üretimde `PRODUCTION=true` ile HSTS etkinleştirilir.
- Kullanıcı silme işlemi 30 gün geri alınabilir; kalıcı silme CASCADE ile yapılır.

### Üretim kontrol listesi

- [ ] `JWT_SECRET` varsayılan değerden değiştirildi.
- [ ] `SUPABASE_SERVICE_KEY` yalnızca sunucu ortamında; istemciye sızmıyor.
- [ ] CORS `allow_origins` listesi kendi alan adınızla sınırlandı.
- [ ] `PRODUCTION=true` ve HTTPS zorunlu.
- [ ] Resend alan adı doğrulandı; `from` adresi güncellendi.
- [ ] Yönetici hesapları için güçlü ve benzersiz şifreler kullanıldı.
- [ ] Yönetim panelindeki şifre görünürlüğü ve `plain_password` alanı üretim politikasına göre kaldırıldı.
- [ ] Hata günlükleri kişisel veri içermeyecek şekilde filtrelendi.

---

## Tasarım sistemi

Arayüzün tamamı [`static/tokens.css`](static/tokens.css) içindeki tek bir token katmanından beslenir. `Mürekkep & Kâğıt` adı, kâğıt dokusunu andıran nötr yüzeyler ile mürekkep kobaltını birleştirir.

| Token | Açık tema | Koyu tema | Kullanım |
|---|---|---|---|
| `--paper` | `#f2f2ed` | `#111317` | Sayfa zemini |
| `--surface` | `#fbfbf8` | `#15181d` | Kart ve panel |
| `--ink` | `#16181c` | `#e9e6dd` | Ana metin |
| `--muted` | `#63676f` | `#918e85` | İkincil metin |
| `--line` | `#d6d4ca` | `#2a2d34` | Ayırıcılar |
| `--cobalt` | `#2145d8` | `#7e93ff` | Vurgu ve bağlantı |
| `--red` | `#c2432e` | `#ff8066` | Tehlike ve silme |
| `--ok` | `#2e7458` | `#7bd3ae` | Başarı |

Tipografi:

- **Bricolage Grotesque** — arayüz, başlıklar ve düğmeler.
- **Newsreader** — uzun yanıtlar ve okunabilir gövde metni.
- **IBM Plex Mono** — kod, etiketler ve sayısal veriler.

Ölçü ve hareket:

- Okuma genişliği `820px`, kenar çubuğu `280px`.
- Yarıçap ölçeği `4–20px`.
- Geçiş süreleri `150 / 200 / 320ms`, eğri `cubic-bezier(0.22, 1, 0.36, 1)`.
- `prefers-reduced-motion: reduce` etkinse tüm animasyonlar neredeyse sıfırlanır.
- Odak halkası `2px` kobalt, `2px` boşluklu.

---

## Proje yapısı

```text
niko-with-gemini/
├── api/
│   ├── index.py                 # Vercel ASGI köprüsü
│   └── tts_service.py           # Edge TTS + opsiyonel RVC
├── static/
│   ├── index.html               # Sohbet arayüzü
│   ├── login.html               # Giriş
│   ├── signup.html              # Kayıt
│   ├── verify.html              # E-posta doğrulama
│   ├── admin.html               # Yönetici paneli
│   ├── tokens.css               # Tasarım tokenları
│   ├── style.css                # Sohbet stilleri
│   ├── auth.css                 # Kimlik ekranları
│   ├── admin-panel.css          # Yönetim stilleri
│   ├── script.js                # Sohbet mantığı
│   └── sw.js                    # Service worker
├── Niko Mobile App/
│   ├── MainActivity.java        # Android istemci
│   ├── ApkProvider.java         # APK paylaşım sağlayıcısı
│   ├── res/                     # Düzen ve kaynaklar
│   └── icons/                   # Uygulama ikonları
├── docs/
│   ├── media/                   # Tanıtım filmi, GIF, ekran görüntüleri
│   ├── API.md                   # Eski API notları
│   ├── ARCHITECTURE.md          # Eski mimari notları
│   └── FAQ.md                   # Sık sorulan sorular
├── Applio/                      # Opsiyonel RVC ses dönüşümü
├── main.py                      # FastAPI uygulaması
├── database.py                  # Supabase veri katmanı
├── email_verification.py        # E-posta doğrulama servisi
├── prompts.py                   # Niko kişiliği ve istemler
├── manage_users.py              # Komut satırı kullanıcı yönetimi
├── setup_supabase.sql           # Tablolar, indeksler, CASCADE
├── test_validation.py           # Doğrulama testleri
├── requirements.txt
├── vercel.json
├── runtime.txt
└── sistemi_baslat.bat
```

> `docs/` altındaki `API.md`, `ARCHITECTURE.md` ve `FAQ.md` eski sürümden kalmadır. Güncel kaynak bu README ve doğrudan kod tabanıdır.

---

## Android uygulaması

`Niko Mobile App/MainActivity.java` aynı backend'e bağlanan native bir Android istemcisidir.

- **STT.** `SpeechRecognizer` ile Türkçe sesli komut.
- **TTS.** `TextToSpeech` ile yanıtları seslendirme; sıralı kuyruk desteği.
- **Yerel komutlar.** Arama, WhatsApp mesajı, alarm/hatırlatıcı, medya kontrolü, ses ve parlaklık, fener, kamera, ayarlar.
- **Web araması.** Sesli komutla açma/kapatma.
- **Güncelleme.** GitHub Releases üzerinden sürüm kontrolü ve APK indirme.
- **Yapılandırılabilir API adresi.** Varsayılan olarak canlı Vercel adresini kullanır.

---

## Katkı

Katkılar memnuniyetle karşılanır. Başlamadan önce [`CONTRIBUTING.md`](CONTRIBUTING.md) ve [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md) dosyalarına göz atın. Güvenlik açıkları için lütfen [`SECURITY.md`](SECURITY.md) içindeki yolu izleyin.

```bash
git checkout -b ozellik/kisa-aciklama
# değişikliklerinizi yapın
python -m pytest
git commit -m "feat: kısa açıklama"
git push origin ozellik/kisa-aciklama
```

---

## Lisans

Bu proje [MIT Lisansı](LICENSE) altında lisanslanmıştır.

---

<p align="center">
  <strong>Niko AI</strong> · Mürekkep & Kâğıt<br>
  <sub>Türkiye'de tasarlandı ve geliştirildi.</sub><br><br>
  <a href="#niko-ai">Başa dön</a>
</p>
