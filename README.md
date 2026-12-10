# TierMe — Telegram Mini App для тир-листов и рейтингов

Минимальный и адаптивный **Telegram Mini App** для создания **тир-листов (S / A / B / C / D)** и **рейтингов (#1, #2, #3...)** игр, аниме, сериалов, фильмов, еды, музыки и любых других тем.

- **Mobile-first** (удобно одной рукой на смартфоне: выбор тира в 1 касание + drag-and-drop), плюс **гибкий десктоп-интерфейс** (Telegram Desktop / Telegram Web).
- **RU / EN** переключатель языка (по умолчанию русский).
- **Облачное хранение** списков и сжатых обложек карточек в **Supabase**.
- **Публичные ссылки** `/share/<slug>` (открываются в любом браузере и в Telegram через `?startapp=<slug>`) и **экспорт в PNG**.
- **Безопасная авторизация** через проверку подписи Telegram `initData` (HMAC-SHA256) на сервере.

---

## Стек и бесплатный хостинг

| Компонент | Сервис / Технология | Бесплатный лимит |
|---|---|---|
| Хостинг + Backend API | **Vercel (Hobby)** — Next.js App Router | 100 ГБ трафика/мес, авто-HTTPS, автодеплой из GitHub, карта не нужна |
| База данных | **Supabase (Free)** — PostgreSQL | 500 МБ БД, удобная панель, карта не нужна |
| Картинки карточек | **Supabase Storage** | 1 ГБ (с автосжатием в WebP ≈ 25 000+ карточек) |
| Автопробуждение БД | **GitHub Actions** (`supabase-keepalive.yml`) | Пинг `/api/health` раз в 5 дней (Supabase Free не засыпает) |

---

## Пошаговое подключение и деплой

### 1. Создайте базу данных в Supabase
1. Зарегистрируйтесь на [supabase.com](https://supabase.com) через GitHub и создайте проект **New Project** (выберите ближайший регион, например `Frankfurt`).
2. Откройте **SQL Editor → New Query**, вставьте содержимое файла [`supabase/schema.sql`](./supabase/schema.sql) и нажмите **Run**.
3. Откройте **Storage → New bucket**, создайте публичный бакет с именем **`item-images`** (включите **Public bucket**).
4. Откройте **Project Settings → API** и скопируйте:
   - `Project URL` → `SUPABASE_URL`
   - `service_role` secret key → `SUPABASE_SERVICE_ROLE_KEY`

### 2. Создайте бота в Telegram через `@BotFather`
1. Откройте [@BotFather](https://t.me/BotFather) и выполните `/newbot`.
2. Сохраните выданный токен (`TELEGRAM_BOT_TOKEN`) и username бота без `@` (`NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`).

### 3. Задеплойте проект на Vercel
1. Зайдите на [vercel.com](https://vercel.com) через GitHub → **Add New → Project** → импортируйте репозиторий **`ToadOtto/tierme`**.
2. В разделе **Environment Variables** добавьте:
   - `SUPABASE_URL`
   - `SUPABASE_SERVICE_ROLE_KEY`
   - `TELEGRAM_BOT_TOKEN`
   - `NEXT_PUBLIC_TELEGRAM_BOT_USERNAME`
3. Нажмите **Deploy** и скопируйте полученный HTTPS-адрес (например, `https://tierme.vercel.app`).

### 4. Привяжите Mini App к боту
1. В `@BotFather` отправьте `/newapp` → выберите вашего бота → укажите название, описание, иконку и **Web App URL** от Vercel (`https://tierme.vercel.app`).
2. (Опционально) Отправьте `/setmenubutton`, чтобы добавить кнопку запуска прямо в меню чата с ботом.

### 5. Включите авто-пинг Supabase (чтобы БД не засыпала)
1. В репозитории GitHub откройте **Settings → Secrets and variables → Actions → Variables**.
2. Создайте переменную `APP_URL` со значением вашего домена Vercel (например, `https://tierme.vercel.app`).
3. Добавьте файл workflow `.github/workflows/supabase-keepalive.yml` из готового шаблона [`supabase/github-actions-keepalive.yml`](./supabase/github-actions-keepalive.yml) (через веб-интерфейс GitHub или локально после `gh auth refresh -s workflow`). Он будет каждые 5 дней обращаться к `/api/health` и поддерживать проект Supabase активным.

---

## Локальный запуск

```bash
npm install
cp .env.example .env.local
# Заполните SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY и TELEGRAM_BOT_TOKEN в .env.local
# Для тестирования в обычном браузере локально можно выставить NEXT_PUBLIC_DEV_AUTH_BYPASS=true
npm run dev
```

Проверка тестов и сборки:

```bash
npm test
npm run typecheck
npm run build
```
