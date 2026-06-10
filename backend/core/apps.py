from django.apps import AppConfig


class CoreConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'core'

    def ready(self):
        """Starts the background data generator when Django boots."""
        from apscheduler.schedulers.background import BackgroundScheduler
        from .services.grid_generator import generate_grid_reading
        from .services.anomaly_detector import detect_anomaly
        from .views import add_reading_to_store
        import logging

        logger = logging.getLogger(__name__)

        def generate_and_store():
            reading = generate_grid_reading()
            alerts = detect_anomaly(reading)
            add_reading_to_store(reading, alerts)

            # Log every reading
            logger.info(
                f"[GRID] freq={reading['frequency_hz']}Hz | "
                f"gen={reading['generation_mw']}MW | "
                f"demand={reading['demand_mw']}MW"
            )

            # Log alerts if any
            if alerts:
                for alert in alerts:
                    logger.warning(
                        f"[ALERT] [{alert['severity']}] {alert['message']}"
                    )

        scheduler = BackgroundScheduler()
        scheduler.add_job(generate_and_store, 'interval', seconds=2)
        scheduler.start()
        logger.info("[SCHEDULER] Grid data generator started.")