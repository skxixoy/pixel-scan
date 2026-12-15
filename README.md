# PIXEL SCAN

Браузерный фоторедактор с полупрозрачным пиксельным эффектом. Учебный проект по курсу «Нейросети» Центрального университета.

Загрузите портрет или выберите снимок из галереи «Эксперименты». Отметьте волосы, глаза, одежду или фон, настройте цвет, размер пикселя и непрозрачность. Кнопка с глазом показывает оригинал. Результат можно скачать в PNG.

Фотографии обрабатываются в браузере. Максимальная длина стороны при обработке составляет 2560 пикселей. Демонстрационные портреты созданы с помощью ИИ.

## Локальный запуск

Из корня проекта запустите `python3 -m http.server 8000` и откройте [локальную страницу](http://localhost:8000/). Сборка не требуется.

## Публикация

Для GitHub Pages выберите ветку `main` и каталог `/ (root)`.

## Компоненты

Для распознавания областей используются [MediaPipe Tasks Vision](https://github.com/google-ai-edge/mediapipe), [Selfie Multiclass](https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite) и [Face Landmarker](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task).
