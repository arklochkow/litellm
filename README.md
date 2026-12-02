<h1 align="center">🚅 LiteLLM</h1>

<p align="center">
  <strong>LiteLLM AI Gateway</strong><br>
  Открытый AI-шлюз для 100+ LLM. Разворачивается на своей инфраструктуре. Любая модель вызывается в формате OpenAI.
</p>

<p align="center">
  <a href="https://pypi.org/project/litellm/"><img src="https://img.shields.io/pypi/v/litellm.svg" alt="PyPI Version"></a>
</p>

---

## Это форк

Этот репозиторий является форком [BerriAI/litellm](https://github.com/BerriAI/litellm), его ведёт [arklochkow](https://github.com/arklochkow/litellm). Оригинальный проект развивает команда BerriAI, там же находятся основная разработка и документация.

### Отличия от оригинального проекта

- Русская локализация интерфейса дашборда. Язык `ru` подключён к i18n, переведены все 15 495 строк английского каталога, для строк с числительными добавлены четыре формы множественного числа. Изменения собраны в [PR #1](https://github.com/arklochkow/litellm/pull/1).
- Этот README переведён на русский и сокращён. Оставлены описание, установка, использование и сравнение AI Gateway с Python SDK. Разделы про поддержку, участников и enterprise-предложение удалены.
- Остальной код синхронизирован с upstream. На момент оформления форка ветка `main` совпадала с `BerriAI/litellm:main` на коммите `d128bf5d`, поведение библиотеки и прокси не менялось.

## Что такое LiteLLM

LiteLLM даёт единый интерфейс к 100+ провайдерам LLM, среди них OpenAI, Anthropic, Gemini, Bedrock и Azure. Один и тот же запрос в формате OpenAI работает с любой подключённой моделью.

Проект можно использовать двумя способами. Как **Python SDK**, если нужна библиотека прямо в коде. Как **AI Gateway (Proxy Server)**, если нужен общий сервис для команды или организации.

- [Документация по Proxy Server](https://docs.litellm.ai/docs/simple_proxy)
- [Список поддерживаемых провайдеров](https://docs.litellm.ai/docs/providers)

## Зачем нужен LiteLLM

Работа с несколькими провайдерами быстро обрастает сложностями. У каждого свой SDK, способ авторизации, формат запроса и набор ошибок. LiteLLM убирает эту разницу.

- Единый API для 100+ моделей, без отдельного SDK на каждого провайдера.
- Совместимость с OpenAI, провайдера меняют без переписывания кода.
- Готовый к продакшену шлюз с виртуальными ключами, учётом расходов, гардрейлами, балансировкой и админ-панелью.

## Возможности

- Вызов 100+ LLM через Python SDK и AI Gateway.
- Эндпоинты `/chat/completions`, `/responses`, `/messages`, `/embeddings`, `/images`, `/audio`, `/batches`, `/rerank`, `/a2a` и другие.
- Роутер с повторами и резервными вариантами между несколькими деплоями одной модели.
- Кэширование, лимиты запросов, бюджеты и учёт расходов по ключам, командам и пользователям.
- Наблюдаемость через колбэки в Langfuse, MLflow, Lunary и другие системы.
- Поддержка MCP, агентов и A2A-протокола.

## Установка

### Python SDK

```shell
uv add litellm
```

Если `uv` не используется, подойдёт обычный pip.

```shell
pip install litellm
```

### AI Gateway (Proxy Server)

```shell
uv tool install 'litellm[proxy]'
litellm --model gpt-6.1-sol
```

Прокси запустится на `http://0.0.0.0:4000` и будет проксировать запросы к указанной модели.

### Docker

Готовый образ публикует upstream, форк собственный образ не собирает.

```shell
docker run \
  -v $(pwd)/litellm_config.yaml:/app/config.yaml \
  -e LITELLM_MASTER_KEY=sk-1234 \
  -p 4000:4000 \
  ghcr.io/berriai/litellm:main-stable \
  --config /app/config.yaml
```

Минимальный `litellm_config.yaml`.

```yaml
model_list:
  - model_name: gpt-6.1-sol
    litellm_params:
      model: openai/gpt-6.1-sol
      api_key: os.environ/OPENAI_API_KEY
```

Для продакшена используйте образы с тегом `-stable`. Они проходят 12-часовые нагрузочные тесты перед публикацией.

### Режим разработчика

1. Создайте файл `.env` в корне репозитория.
2. Поднимите зависимости `docker compose -f litellm/deploy/compose/docker-compose.yml up db prometheus`.
3. Выполните `make bootstrap`.
4. Запустите бэкенд командой `uv run python litellm/proxy/proxy_cli.py`.
5. Перейдите в `litellm/ui/litellm-dashboard` и запустите дашборд командой `npm run dev`.

## Использование

### Python SDK

```python
from litellm import completion
import os

os.environ["OPENAI_API_KEY"] = "your-openai-key"
os.environ["ANTHROPIC_API_KEY"] = "your-anthropic-key"

# OpenAI
response = completion(model="openai/gpt-6.1-sol", messages=[{"role": "user", "content": "Hello!"}])

# Anthropic
response = completion(model="anthropic/claude-sonnet-4-20250514", messages=[{"role": "user", "content": "Hello!"}])
```

### AI Gateway

```python
import openai

client = openai.OpenAI(api_key="anything", base_url="http://0.0.0.0:4000")
response = client.chat.completions.create(
    model="gpt-6.1-sol",
    messages=[{"role": "user", "content": "Hello!"}]
)
```

## Сравнение AI Gateway и Python SDK

| | LiteLLM AI Gateway | LiteLLM Python SDK |
|---|---|---|
| Сценарий | Общий сервис (LLM Gateway) для доступа к нескольким моделям | Библиотека прямо в Python-коде |
| Кто использует | Платформенные и ML-команды | Разработчики LLM-приложений |
| Ключевые возможности | Шлюз с авторизацией, мультитенантный учёт расходов по проектам и пользователям, настройки на проект (логирование, гардрейлы, кэширование), виртуальные ключи, админ-панель | Интеграция в кодовую базу, роутер с повторами и резервными вариантами (например, Azure и OpenAI), балансировка и учёт расходов на уровне приложения, ошибки в формате OpenAI, колбэки наблюдаемости |

## Поддерживаемые провайдеры

Проект поддерживает более 100 провайдеров. В таблице ниже несколько самых распространённых, полный список с разбивкой по эндпоинтам есть в [документации](https://docs.litellm.ai/docs/providers).

| Провайдер | Префикс | `/chat/completions` | `/responses` | `/embeddings` |
|---|---|---|---|---|
| OpenAI | `openai` | ✅ | ✅ | ✅ |
| Anthropic | `anthropic` | ✅ | ✅ | |
| Google Gemini | `gemini` | ✅ | ✅ | |
| Google Vertex AI | `vertex_ai` | ✅ | ✅ | ✅ |
| AWS Bedrock | `bedrock` | ✅ | ✅ | ✅ |
| Azure OpenAI | `azure` | ✅ | ✅ | ✅ |
| Mistral | `mistral` | ✅ | ✅ | ✅ |
| Cohere | `cohere` | ✅ | ✅ | ✅ |

## Документация

- [Общая документация](https://docs.litellm.ai/docs/)
- [Быстрый старт с прокси](https://docs.litellm.ai/docs/simple_proxy)
- [Провайдеры и модели](https://docs.litellm.ai/docs/providers)
- [Проблемы и предложения](https://github.com/BerriAI/litellm/issues)
