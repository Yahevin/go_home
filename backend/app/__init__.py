# отключаем телеметрию crewai (opentelemetry): шумит в логи и таймаутится
# важно сделать ДО импорта crewai, поэтому здесь, в пакете приложения
import os

os.environ.setdefault('OTEL_SDK_DISABLED', 'true')
